-- Alan alan fotoğraf: her alan (salon, mutfak, banyo 1...) için ayrı öncesi/sonrası.
-- İş, her alanın "sonrası" fotoğrafı yüklenmeden tamamlanamaz.
alter table public.bookings add column if not exists areas jsonb not null default '["Genel alan"]';
alter table public.booking_photos add column if not exists area text not null default 'Genel alan';

create or replace function public.staff_set_status(p_booking uuid, p_status public.booking_status)
returns void language plpgsql security definer set search_path = public as $$
declare v_current public.booking_status; v_missing text;
begin
  if not exists (select 1 from public.booking_assignments where booking_id = p_booking and staff_id = auth.uid())
     and not public.is_manager() then
    raise exception 'Bu işe atanmadınız';
  end if;
  select status into v_current from public.bookings where id = p_booking for update;
  if p_status = 'basladi' and v_current <> 'onaylandi' then raise exception 'İş önce onaylanmalı'; end if;
  if p_status = 'tamamlandi' and v_current <> 'basladi' then raise exception 'İş başlamadan tamamlanamaz'; end if;
  if p_status = 'tamamlandi' then
    select string_agg(a, ', ') into v_missing
      from public.bookings b, jsonb_array_elements_text(b.areas) a
     where b.id = p_booking
       and not exists (select 1 from public.booking_photos p where p.booking_id = p_booking and p.kind = 'sonra' and p.area = a);
    if v_missing is not null then raise exception 'Sonrası fotoğrafı eksik alanlar: %', v_missing; end if;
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

-- Belgelerimiz / referanslar: çalışma ruhsatı, iş yeri açma belgesi, sigorta poliçesi, sertifikalar.
-- Herkese açık gösterilir; yalnızca yönetici yükler (web API, service_role). Kişisel veri içeren belgeleri yüklemeyin.
insert into public.settings (key, value, is_public) values ('documents', '[]', true)
on conflict (key) do nothing;

-- Ödemenin TAMAMI önce alınır (yönetici Ödemeler ekranından değiştirebilir).
-- Para ödeme kuruluşunun güvenli havuzunda bekler; müşteri "işi ve ödemeyi onaylıyorum" deyince firmaya aktarılır.
update public.settings set value = '100' where key = 'deposit_percent' and value::text = '50';
insert into public.settings (key, value, is_public) values ('deposit_percent', '100', true) on conflict (key) do nothing;

-- Ödemesi yapılmamış kayıt "randevu" sayılmaz: saati en fazla 30 dakika tutar, sonra düşer.
create or replace function public.holds_slot(b public.bookings) returns boolean
language sql stable as $$
  select b.status <> 'iptal' and not (b.payment_state = 'kapora_bekliyor' and b.created_at < now() - interval '30 minutes')
$$;

create or replace function public.slot_availability(p_day date)
returns table (slot_id int, label text, capacity int, booked int, available boolean)
language sql stable security definer set search_path = public as $$
  select s.id, s.label, s.capacity,
         (select count(*)::int from public.bookings b where b.day = p_day and b.slot_id = s.id and public.holds_slot(b)) as booked,
         (p_day > (now() at time zone 'Europe/Istanbul')::date
          and not exists (select 1 from public.blocked_dates d where d.day = p_day)
          and extract(isodow from p_day)::int = any (s.weekdays)
          and (select count(*) from public.bookings b where b.day = p_day and b.slot_id = s.id and public.holds_slot(b)) < s.capacity
         ) as available
  from public.time_slots s
  where s.active
  order by s.start_time
$$;

-- Süresi dolan ödenmemiş kayıtları iptal et (pg_cron veya web API her istekte çağırabilir)
create or replace function public.expire_unpaid_bookings() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.bookings set status = 'iptal'
   where status = 'beklemede' and payment_state = 'kapora_bekliyor' and created_at < now() - interval '30 minutes';
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.expire_unpaid_bookings() from public, anon, authenticated;

-- Dolu saat kontrolü de süresi dolmuş ödenmemiş kayıtları saymaz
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
  select count(*) into v_count from public.bookings b where b.day = p_day and b.slot_id = p_slot and public.holds_slot(b);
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
