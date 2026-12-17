-- Rol ayrımı, adresli müşteri profili, kapora + güvence (emanet) ödeme akışı
-- Akış: kapora_bekliyor → kapora_odendi → (iş tamamlandı + müşteri fotoğraf onayı) → kalan_bekliyor → aktarildi
-- Para, müşteri işi onaylayıp kalan ödeme alınana kadar "güvencede" sayılır; ardından hizmet verenin hesabına aktarılır.

alter type public.user_role add value if not exists 'personel_aday';

alter table public.profiles
  add column if not exists city text,
  add column if not exists district text,
  add column if not exists address text;

-- Kayıt: adres ve personel başvurusu bilgisini de al
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone, city, district, address, kvkk_consent_at, role)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'phone',
    new.raw_user_meta_data ->> 'city',
    new.raw_user_meta_data ->> 'district',
    new.raw_user_meta_data ->> 'address',
    case when (new.raw_user_meta_data ->> 'kvkk_consent') = 'true' then now() end,
    case when (new.raw_user_meta_data ->> 'staff_application') = 'true' then 'personel_aday'::public.user_role else 'musteri'::public.user_role end
  );
  return new;
end $$;

insert into public.settings (key, value, is_public) values ('deposit_percent', '50', true)
on conflict (key) do nothing;

alter table public.bookings
  add column if not exists deposit_percent numeric(5, 2) not null default 0,
  add column if not exists deposit_amount numeric(12, 2) not null default 0,
  add column if not exists paid_amount numeric(12, 2) not null default 0,
  add column if not exists payment_state text not null default 'kapora_bekliyor'
    check (payment_state in ('kapora_bekliyor', 'kapora_odendi', 'kalan_bekliyor', 'aktarildi', 'iade')),
  add column if not exists customer_approved_at timestamptz,
  add column if not exists released_at timestamptz;

create table if not exists public.payments (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  kind text not null check (kind in ('kapora', 'kalan', 'aktarim', 'iade')),
  amount numeric(12, 2) not null check (amount >= 0),
  provider text,
  provider_ref text,
  status text not null default 'basarili' check (status in ('bekliyor', 'basarili', 'hatali')),
  created_at timestamptz not null default now()
);
alter table public.payments enable row level security;
create policy payments_read on public.payments for select using (
  public.is_admin() or exists (select 1 from public.bookings b where b.id = booking_id and b.customer_id = auth.uid())
);
-- Ödeme kayıtlarını yalnızca sunucu (ödeme sağlayıcısının doğrulanmış geri bildirimi) yazar: istemci politikası yok.

-- Yeni randevuda kapora tutarı ayardan hesaplanır
create or replace function public.set_deposit()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_pct numeric;
begin
  select coalesce((value #>> '{}')::numeric, 50) into v_pct from public.settings where key = 'deposit_percent';
  new.deposit_percent := coalesce(v_pct, 50);
  new.deposit_amount := round(new.total * new.deposit_percent / 100);
  if new.deposit_amount = 0 then new.payment_state := 'kapora_odendi'; end if;
  return new;
end $$;
drop trigger if exists bookings_set_deposit on public.bookings;
create trigger bookings_set_deposit before insert on public.bookings
  for each row execute function public.set_deposit();

-- Kapora ödenmeden randevu onaylanamaz
create or replace function public.guard_booking_approval()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.status = 'onaylandi' and old.status = 'beklemede' and new.payment_state = 'kapora_bekliyor' then
    raise exception 'Kapora ödenmeden randevu onaylanamaz';
  end if;
  -- Kesin fiyat girilirse, henüz ödeme yoksa kapora yeniden hesaplanır
  if new.total is distinct from old.total and old.paid_amount = 0 then
    new.deposit_amount := round(new.total * new.deposit_percent / 100);
  end if;
  return new;
end $$;
drop trigger if exists bookings_guard_approval on public.bookings;
create trigger bookings_guard_approval before update on public.bookings
  for each row execute function public.guard_booking_approval();

-- Personel işi tamamlarken en az bir "sonra" fotoğrafı zorunlu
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
  if p_status = 'tamamlandi' and not exists (select 1 from public.booking_photos where booking_id = p_booking and kind = 'sonra') then
    raise exception 'İşi tamamlamak için en az bir Sonrası fotoğrafı yükleyin';
  end if;
  if p_status not in ('basladi', 'tamamlandi') then raise exception 'Geçersiz durum'; end if;

  update public.bookings set status = p_status where id = p_booking;
  if p_status = 'basladi' then
    insert into public.work_logs (staff_id, booking_id, started_at) values (auth.uid(), p_booking, now());
  else
    update public.work_logs set finished_at = now()
     where booking_id = p_booking and staff_id = auth.uid() and finished_at is null;
  end if;
end $$;

-- Müşteri fotoğrafları görüp işi onaylar. Ödemenin tamamı alınmışsa tutar hizmet verene aktarılır.
create or replace function public.customer_approve_completion(p_booking uuid)
returns void language plpgsql security definer set search_path = public as $$
declare b public.bookings;
begin
  select * into b from public.bookings where id = p_booking and customer_id = auth.uid() for update;
  if not found then raise exception 'Randevu bulunamadı'; end if;
  if b.status <> 'tamamlandi' then raise exception 'İş henüz tamamlanmadı'; end if;
  if b.customer_approved_at is not null then return; end if;
  update public.bookings
     set customer_approved_at = now(),
         payment_state = case when b.paid_amount >= b.total then 'aktarildi' else 'kalan_bekliyor' end,
         released_at = case when b.paid_amount >= b.total then now() end
   where id = p_booking;
  insert into public.booking_events (booking_id, status, note, created_by) values (p_booking, 'tamamlandi', 'musteri_onayi', auth.uid());
  if b.paid_amount >= b.total then
    insert into public.payments (booking_id, kind, amount) values (p_booking, 'aktarim', b.paid_amount);
    insert into public.booking_events (booking_id, status, note) values (p_booking, 'tamamlandi', 'aktarildi');
  end if;
end $$;
grant execute on function public.customer_approve_completion to authenticated;

-- Ödeme sağlayıcısının doğrulanmış geri bildirimi (yalnızca sunucu / service_role)
create or replace function public.record_payment(p_booking uuid, p_kind text, p_amount numeric, p_provider text, p_ref text)
returns void language plpgsql security definer set search_path = public as $$
declare b public.bookings;
begin
  select * into b from public.bookings where id = p_booking for update;
  if not found then raise exception 'Randevu bulunamadı'; end if;
  insert into public.payments (booking_id, kind, amount, provider, provider_ref) values (p_booking, p_kind, p_amount, p_provider, p_ref);
  if p_kind = 'kapora' then
    update public.bookings set paid_amount = paid_amount + p_amount, payment_state = 'kapora_odendi' where id = p_booking;
    insert into public.booking_events (booking_id, status, note) values (p_booking, b.status, 'kapora_odendi');
  elsif p_kind = 'kalan' then
    if b.customer_approved_at is null then raise exception 'Müşteri onayı olmadan kalan ödeme alınamaz'; end if;
    update public.bookings set paid_amount = paid_amount + p_amount, payment_state = 'aktarildi', released_at = now() where id = p_booking;
    insert into public.payments (booking_id, kind, amount) values (p_booking, 'aktarim', b.paid_amount + p_amount);
    insert into public.booking_events (booking_id, status, note) values (p_booking, b.status, 'aktarildi');
  end if;
end $$;
revoke execute on function public.record_payment from public, anon, authenticated;
grant execute on function public.record_payment to service_role;

create or replace function public.admin_payment_summary()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz'; end if;
  return jsonb_build_object(
    'escrow', (select coalesce(sum(paid_amount), 0) from bookings where status <> 'iptal' and payment_state <> 'aktarildi'),
    'released', (select coalesce(sum(paid_amount), 0) from bookings where payment_state = 'aktarildi'),
    'waitingDeposit', (select coalesce(sum(deposit_amount), 0) from bookings where status <> 'iptal' and payment_state = 'kapora_bekliyor'),
    'waitingRest', (select coalesce(sum(total - paid_amount), 0) from bookings where status <> 'iptal' and payment_state <> 'aktarildi'),
    'refunds', (select coalesce(sum(paid_amount), 0) from bookings where payment_state = 'iade')
  );
end $$;
grant execute on function public.admin_payment_summary to authenticated;

-- İptalde ödenen tutar iade listesine düşer
create or replace function public.mark_refund()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.status = 'iptal' and old.status <> 'iptal' and old.paid_amount > 0 then
    new.payment_state := 'iade';
  end if;
  return new;
end $$;
drop trigger if exists bookings_mark_refund on public.bookings;
create trigger bookings_mark_refund before update on public.bookings
  for each row execute function public.mark_refund();
