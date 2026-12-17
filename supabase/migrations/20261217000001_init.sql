-- =====================================================================
-- ŞAFAK GRUP – Ana veritabanı şeması (Supabase / PostgreSQL)
-- Web, Android ve iOS aynı veritabanını kullanır.
-- Erişim kuralları Row Level Security (RLS) ile veritabanında uygulanır.
-- =====================================================================

-- gen_random_uuid() PostgreSQL 13+ içinde yerleşiktir

-- ---------------------------------------------------------------- Tipler
create type public.user_role as enum ('musteri', 'personel', 'ekip_sefi', 'yonetici');
create type public.booking_status as enum ('beklemede', 'onaylandi', 'basladi', 'tamamlandi', 'iptal');
create type public.payment_status as enum ('odeme_yok', 'odeme_bekleniyor', 'odendi', 'iade');
create type public.staff_request_status as enum ('yeni', 'teklif_verildi', 'onaylandi', 'reddedildi', 'tamamlandi');
create type public.leave_status as enum ('beklemede', 'onaylandi', 'reddedildi');

-- ---------------------------------------------------------------- Profiller
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'musteri',
  full_name text,
  phone text,
  kvkk_consent_at timestamptz,
  marketing_consent boolean not null default false,
  created_at timestamptz not null default now()
);

-- Yeni kullanıcı kaydolunca otomatik profil (rol her zaman 'musteri' başlar)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone, kvkk_consent_at)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'phone',
    case when (new.raw_user_meta_data ->> 'kvkk_consent') = 'true' then now() end
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Oturumdaki kullanıcının rolü
create or replace function public.my_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'yonetici' from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_manager()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('yonetici', 'ekip_sefi') from public.profiles where id = auth.uid()), false)
$$;

-- Kullanıcı kendi rolünü değiştiremez; rolü yalnızca yönetici değiştirir
-- Not: security invoker (definer değil) – current_user çağıran rol olmalı
create or replace function public.protect_role()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.role is distinct from old.role
     and not public.is_admin()
     and coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
     and current_user not in ('postgres', 'service_role', 'supabase_admin') then
    raise exception 'Rol değiştirme yetkiniz yok';
  end if;
  return new;
end $$;

create trigger profiles_protect_role before update on public.profiles
  for each row execute function public.protect_role();

-- ---------------------------------------------------------------- Ayarlar ve fiyatlar
create table public.settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.price_items (
  key text primary key,
  grp text not null,
  label text not null,
  unit text not null,
  amount numeric(12, 2) not null check (amount >= 0),
  sort int not null default 0,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id)
);

create table public.price_history (
  id bigint generated always as identity primary key,
  key text not null,
  old_amount numeric(12, 2),
  new_amount numeric(12, 2),
  changed_by uuid,
  changed_at timestamptz not null default now()
);

create or replace function public.log_price_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.amount is distinct from old.amount then
    insert into public.price_history (key, old_amount, new_amount, changed_by)
    values (new.key, old.amount, new.amount, auth.uid());
    new.updated_at := now();
    new.updated_by := auth.uid();
  end if;
  return new;
end $$;

create trigger price_items_history before update on public.price_items
  for each row execute function public.log_price_change();

-- ---------------------------------------------------------------- Takvim
create table public.time_slots (
  id serial primary key,
  label text not null,               -- ör. 09:00 – 12:00
  start_time time not null,
  end_time time not null,
  capacity int not null default 2 check (capacity >= 0),  -- aynı anda kaç ekip çıkabilir
  weekdays int[] not null default '{1,2,3,4,5,6}',          -- 1=Pzt ... 7=Paz
  active boolean not null default true,
  check (end_time > start_time)
);

create table public.blocked_dates (
  day date primary key,
  reason text
);

-- ---------------------------------------------------------------- Rezervasyonlar
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  code text unique not null default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  customer_id uuid not null references public.profiles (id),
  category text not null check (category in ('ev', 'otel', 'insaat', 'rezidans', 'ofis', 'ozel')),
  input jsonb not null,
  price_lines jsonb not null default '[]',
  total numeric(12, 2) not null default 0,
  price_published boolean not null,       -- false ise fiyat "tahmini" idi; yönetici teyit eder
  day date not null,
  slot_id int not null references public.time_slots (id),
  city text not null,
  district text not null,
  address text not null,
  phone text not null,
  note text,
  status public.booking_status not null default 'beklemede',
  payment_status public.payment_status not null default 'odeme_yok',
  payment_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index bookings_day_slot on public.bookings (day, slot_id) where status <> 'iptal';
create index bookings_customer on public.bookings (customer_id);

create table public.booking_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  status public.booking_status not null,
  note text,
  created_by uuid,
  created_at timestamptz not null default now()
);

create table public.booking_assignments (
  booking_id uuid not null references public.bookings (id) on delete cascade,
  staff_id uuid not null references public.profiles (id),
  is_lead boolean not null default false,
  primary key (booking_id, staff_id)
);

create table public.booking_photos (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  staff_id uuid not null references public.profiles (id),
  kind text not null check (kind in ('once', 'sonra')),
  storage_path text not null,
  created_at timestamptz not null default now()
);

-- Her durum değişikliği zaman çizelgesine yazılır (İş Takip ekranı)
create or replace function public.log_booking_status()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.booking_events (booking_id, status, created_by) values (new.id, new.status, auth.uid());
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger bookings_status_log_ins after insert on public.bookings
  for each row execute function public.log_booking_status();
create trigger bookings_status_log_upd before update on public.bookings
  for each row execute function public.log_booking_status();

-- Müsaitlik: bir gün için slotlar ve kalan kapasite (kişisel veri döndürmez)
create or replace function public.slot_availability(p_day date)
returns table (slot_id int, label text, capacity int, booked int, available boolean)
language sql stable security definer set search_path = public as $$
  select s.id, s.label, s.capacity,
         (select count(*)::int from public.bookings b where b.day = p_day and b.slot_id = s.id and b.status <> 'iptal') as booked,
         (p_day > (now() at time zone 'Europe/Istanbul')::date
          and not exists (select 1 from public.blocked_dates d where d.day = p_day)
          and extract(isodow from p_day)::int = any (s.weekdays)
          and (select count(*) from public.bookings b where b.day = p_day and b.slot_id = s.id and b.status <> 'iptal') < s.capacity
         ) as available
  from public.time_slots s
  where s.active
  order by s.start_time
$$;

-- Rezervasyon oluşturma: fiyat SUNUCUDA hesaplanır (web API), bu fonksiyon yalnızca
-- service_role tarafından çağrılır ve dolu saatleri kilitleyerek engeller.
create or replace function public.create_booking(
  p_customer uuid, p_category text, p_input jsonb, p_lines jsonb, p_total numeric, p_published boolean,
  p_day date, p_slot int, p_city text, p_district text, p_address text, p_phone text, p_note text
) returns public.bookings
language plpgsql security definer set search_path = public as $$
declare
  v_slot public.time_slots;
  v_count int;
  v_row public.bookings;
begin
  select * into v_slot from public.time_slots where id = p_slot and active for update;
  if not found then raise exception 'SLOT_YOK'; end if;
  if p_day <= (now() at time zone 'Europe/Istanbul')::date then raise exception 'GECMIS_TARIH'; end if;
  if exists (select 1 from public.blocked_dates where day = p_day) then raise exception 'KAPALI_GUN'; end if;
  if not (extract(isodow from p_day)::int = any (v_slot.weekdays)) then raise exception 'KAPALI_GUN'; end if;
  select count(*) into v_count from public.bookings where day = p_day and slot_id = p_slot and status <> 'iptal';
  if v_count >= v_slot.capacity then raise exception 'SLOT_DOLU'; end if;

  insert into public.bookings (customer_id, category, input, price_lines, total, price_published,
                               day, slot_id, city, district, address, phone, note)
  values (p_customer, p_category, p_input, p_lines, p_total, p_published,
          p_day, p_slot, p_city, p_district, p_address, p_phone, p_note)
  returning * into v_row;

  insert into public.notifications_outbox (channel, recipient, template, payload, booking_id)
  values ('sms', p_phone, 'rezervasyon_alindi',
          jsonb_build_object('code', v_row.code, 'day', p_day, 'slot', v_slot.label, 'total', p_total, 'published', p_published),
          v_row.id);
  return v_row;
end $$;

-- Personel: atandığı işte "başladım" / "tamamlandı"
create or replace function public.staff_set_status(p_booking uuid, p_status public.booking_status)
returns void language plpgsql security definer set search_path = public as $$
declare v_current public.booking_status;
begin
  if not exists (select 1 from public.booking_assignments where booking_id = p_booking and staff_id = auth.uid())
     and not public.is_manager() then
    raise exception 'Bu işe atanmadınız';
  end if;
  select status into v_current from public.bookings where id = p_booking for update;
  if p_status = 'basladi' and v_current <> 'onaylandi' then raise exception 'İş önce onaylanmalı'; end if;
  if p_status = 'tamamlandi' and v_current <> 'basladi' then raise exception 'İş başlamadan tamamlanamaz'; end if;
  if p_status not in ('basladi', 'tamamlandi') then raise exception 'Geçersiz durum'; end if;

  update public.bookings set status = p_status where id = p_booking;
  if p_status = 'basladi' then
    insert into public.work_logs (staff_id, booking_id, started_at) values (auth.uid(), p_booking, now());
  else
    update public.work_logs set finished_at = now()
     where booking_id = p_booking and staff_id = auth.uid() and finished_at is null;
  end if;
end $$;

-- ---------------------------------------------------------------- Personel kiralama
create table public.staff_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.profiles (id),
  company_name text not null,
  contact_name text not null,
  phone text not null,
  email text,
  positions jsonb not null,             -- [{position, count}]
  city text not null,
  district text not null,
  start_date date not null,
  duration_value int not null check (duration_value > 0),
  duration_unit text not null check (duration_unit in ('gun', 'ay')),
  daily_hours numeric(4, 1) not null,
  accommodation boolean not null default false,
  meals boolean not null default false,
  note text,
  status public.staff_request_status not null default 'yeni',
  quote_amount numeric(12, 2),
  quote_note text,
  kvkk_consent_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.staff_request_assignments (
  request_id uuid not null references public.staff_requests (id) on delete cascade,
  staff_id uuid not null references public.profiles (id),
  primary key (request_id, staff_id)
);

-- ---------------------------------------------------------------- Personel kayıtları
create table public.staff_members (
  id uuid primary key references public.profiles (id) on delete cascade,
  position text not null,
  team_lead_id uuid references public.profiles (id),
  daily_wage numeric(12, 2),
  monthly_salary numeric(12, 2),
  hired_at date,
  active boolean not null default true
);

create table public.work_logs (
  id bigint generated always as identity primary key,
  staff_id uuid not null references public.profiles (id),
  booking_id uuid references public.bookings (id) on delete set null,
  started_at timestamptz not null,
  finished_at timestamptz
);

create table public.payroll (
  id bigint generated always as identity primary key,
  staff_id uuid not null references public.profiles (id),
  period text not null,                 -- ör. 2026-12
  amount numeric(12, 2) not null,
  paid boolean not null default false,
  note text,
  unique (staff_id, period)
);

create table public.leave_requests (
  id bigint generated always as identity primary key,
  staff_id uuid not null references public.profiles (id) default auth.uid(),
  start_date date not null,
  end_date date not null,
  reason text,
  status public.leave_status not null default 'beklemede',
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

-- ---------------------------------------------------------------- Yorumlar, iletişim, İK
create table public.reviews (
  id bigint generated always as identity primary key,
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  customer_id uuid not null references public.profiles (id) default auth.uid(),
  rating int not null check (rating between 1 and 5),
  comment text,
  display_name text,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.contact_messages (
  id bigint generated always as identity primary key,
  name text not null,
  phone text,
  email text,
  message text not null,
  kvkk_consent_at timestamptz not null default now(),
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.job_applications (
  id bigint generated always as identity primary key,
  full_name text not null,
  phone text not null,
  city text,
  position text,
  experience text,
  kvkk_consent_at timestamptz not null default now(),
  status text not null default 'yeni',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- Bildirim kuyruğu
-- Rezervasyon ve durum değişikliklerinde kayıt oluşur; supabase/functions/send-notifications
-- SMS / e-posta / push sağlayıcısına gönderir. API anahtarı yoksa kayıt 'pending' kalır.
create table public.notifications_outbox (
  id bigint generated always as identity primary key,
  channel text not null check (channel in ('sms', 'email', 'push')),
  recipient text not null,
  template text not null,
  payload jsonb not null default '{}',
  booking_id uuid references public.bookings (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  error text,
  attempts int not null default 0,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create table public.push_tokens (
  token text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  platform text not null check (platform in ('android', 'ios', 'web')),
  created_at timestamptz not null default now()
);

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.price_items enable row level security;
alter table public.price_history enable row level security;
alter table public.time_slots enable row level security;
alter table public.blocked_dates enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_events enable row level security;
alter table public.booking_assignments enable row level security;
alter table public.booking_photos enable row level security;
alter table public.staff_requests enable row level security;
alter table public.staff_request_assignments enable row level security;
alter table public.staff_members enable row level security;
alter table public.work_logs enable row level security;
alter table public.payroll enable row level security;
alter table public.leave_requests enable row level security;
alter table public.reviews enable row level security;
alter table public.contact_messages enable row level security;
alter table public.job_applications enable row level security;
alter table public.notifications_outbox enable row level security;
alter table public.push_tokens enable row level security;

-- Profiller
create policy profiles_self_read on public.profiles for select using (id = auth.uid() or public.is_manager());
create policy profiles_self_update on public.profiles for update using (id = auth.uid() or public.is_admin());

-- Ayarlar: herkese açık olanlar okunur, yalnızca yönetici yazar
create policy settings_read on public.settings for select using (is_public or public.is_admin());
create policy settings_admin on public.settings for all using (public.is_admin()) with check (public.is_admin());

-- Fiyatlar: herkes okur (hesaplama için), yalnızca yönetici değiştirir
create policy prices_read on public.price_items for select using (true);
create policy prices_admin on public.price_items for all using (public.is_admin()) with check (public.is_admin());
create policy price_history_admin on public.price_history for select using (public.is_admin());

-- Takvim
create policy slots_read on public.time_slots for select using (true);
create policy slots_admin on public.time_slots for all using (public.is_admin()) with check (public.is_admin());
create policy blocked_read on public.blocked_dates for select using (true);
create policy blocked_admin on public.blocked_dates for all using (public.is_admin()) with check (public.is_admin());

-- Rezervasyonlar: müşteri kendisininkini, personel atandığını, yönetici/ekip şefi hepsini görür.
-- Ekleme yalnızca create_booking() ile (service_role). Müşteri yalnızca beklemedeki işini iptal edebilir.
create policy bookings_read on public.bookings for select using (
  customer_id = auth.uid()
  or public.is_manager()
  or exists (select 1 from public.booking_assignments a where a.booking_id = bookings.id and a.staff_id = auth.uid())
);
create policy bookings_manager_update on public.bookings for update using (public.is_manager()) with check (public.is_manager());

create or replace function public.customer_cancel_booking(p_booking uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.bookings set status = 'iptal'
   where id = p_booking and customer_id = auth.uid() and status in ('beklemede', 'onaylandi');
  if not found then raise exception 'İptal edilemez'; end if;
end $$;

create policy events_read on public.booking_events for select using (
  exists (select 1 from public.bookings b where b.id = booking_id)  -- bookings RLS'i uygulanır
);
create policy assignments_read on public.booking_assignments for select using (staff_id = auth.uid() or public.is_manager());
create policy assignments_manage on public.booking_assignments for all using (public.is_manager()) with check (public.is_manager());

create policy photos_read on public.booking_photos for select using (
  exists (select 1 from public.bookings b where b.id = booking_id)
);
create policy photos_insert on public.booking_photos for insert with check (
  staff_id = auth.uid()
  and exists (select 1 from public.booking_assignments a where a.booking_id = booking_photos.booking_id and a.staff_id = auth.uid())
);

-- Personel talepleri: talep eden görür; yönetici/ekip şefi yönetir. Ekleme web API üzerinden.
create policy staffreq_read on public.staff_requests for select using (customer_id = auth.uid() or public.is_manager());
create policy staffreq_manage on public.staff_requests for update using (public.is_manager()) with check (public.is_manager());
create policy staffreq_assign_read on public.staff_request_assignments for select using (staff_id = auth.uid() or public.is_manager());
create policy staffreq_assign_manage on public.staff_request_assignments for all using (public.is_manager()) with check (public.is_manager());

-- Personel kayıtları ve maaş: personel kendi kaydını, yönetici hepsini görür. Maaş yalnızca yönetici yazar.
create policy staffm_read on public.staff_members for select using (id = auth.uid() or public.is_manager());
create policy staffm_admin on public.staff_members for all using (public.is_admin()) with check (public.is_admin());
create policy worklogs_read on public.work_logs for select using (staff_id = auth.uid() or public.is_manager());
create policy payroll_read on public.payroll for select using (staff_id = auth.uid() or public.is_admin());
create policy payroll_admin on public.payroll for all using (public.is_admin()) with check (public.is_admin());

create policy leave_read on public.leave_requests for select using (staff_id = auth.uid() or public.is_manager());
create policy leave_insert on public.leave_requests for insert with check (
  staff_id = auth.uid() and public.my_role() in ('personel', 'ekip_sefi')
);
create policy leave_manage on public.leave_requests for update using (public.is_manager()) with check (public.is_manager());

-- Yorumlar: onaylılar herkese açık; müşteri yalnızca tamamlanmış kendi işine yorum yazar
create policy reviews_public on public.reviews for select using (approved or customer_id = auth.uid() or public.is_admin());
create policy reviews_insert on public.reviews for insert with check (
  customer_id = auth.uid()
  and exists (select 1 from public.bookings b where b.id = booking_id and b.customer_id = auth.uid() and b.status = 'tamamlandi')
);
create policy reviews_admin on public.reviews for update using (public.is_admin()) with check (public.is_admin());

-- İletişim ve iş başvuruları: yalnızca yönetici okur (ekleme web API üzerinden)
create policy contact_admin on public.contact_messages for all using (public.is_admin()) with check (public.is_admin());
create policy jobs_admin on public.job_applications for all using (public.is_admin()) with check (public.is_admin());

create policy outbox_admin on public.notifications_outbox for select using (public.is_admin());
create policy push_own on public.push_tokens for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------- Fonksiyon yetkileri
revoke execute on function public.create_booking from public, anon, authenticated;
grant execute on function public.create_booking to service_role;
grant execute on function public.slot_availability to anon, authenticated;
grant execute on function public.staff_set_status to authenticated;
grant execute on function public.customer_cancel_booking to authenticated;

-- ---------------------------------------------------------------- Raporlar (yönetici paneli)
create or replace function public.admin_dashboard()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.is_admin() then raise exception 'Yetkisiz'; end if;
  select jsonb_build_object(
    'customers', (select count(*) from profiles where role = 'musteri'),
    'staff', (select count(*) from profiles where role in ('personel', 'ekip_sefi')),
    'pending', (select count(*) from bookings where status = 'beklemede'),
    'approved', (select count(*) from bookings where status in ('onaylandi', 'basladi')),
    'completed', (select count(*) from bookings where status = 'tamamlandi'),
    'cancelled', (select count(*) from bookings where status = 'iptal'),
    'revenue_today', (select coalesce(sum(total), 0) from bookings where status = 'tamamlandi'
                        and (updated_at at time zone 'Europe/Istanbul')::date = (now() at time zone 'Europe/Istanbul')::date),
    'revenue_month', (select coalesce(sum(total), 0) from bookings where status = 'tamamlandi'
                        and date_trunc('month', updated_at at time zone 'Europe/Istanbul') = date_trunc('month', now() at time zone 'Europe/Istanbul')),
    'staff_requests_new', (select count(*) from staff_requests where status = 'yeni'),
    'leave_pending', (select count(*) from leave_requests where status = 'beklemede'),
    'reviews_pending', (select count(*) from reviews where not approved),
    'messages_new', (select count(*) from contact_messages where not handled)
  ) into v;
  return v;
end $$;
grant execute on function public.admin_dashboard to authenticated;
