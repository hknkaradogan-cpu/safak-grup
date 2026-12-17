-- Durum değişikliğinde müşteriye bildirim kuyruğu + canlı takip (realtime)

create or replace function public.enqueue_status_notification()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and new.status in ('onaylandi', 'basladi', 'tamamlandi', 'iptal') then
    insert into public.notifications_outbox (channel, recipient, template, payload, booking_id)
    values ('sms', new.phone, 'durum_' || new.status::text,
            jsonb_build_object('code', new.code, 'day', new.day, 'total', new.total), new.id);
    insert into public.notifications_outbox (channel, recipient, template, payload, booking_id)
    select 'push', t.token, 'durum_' || new.status::text, jsonb_build_object('code', new.code), new.id
      from public.push_tokens t where t.user_id = new.customer_id;
  end if;
  return new;
end $$;

create trigger bookings_notify after update on public.bookings
  for each row execute function public.enqueue_status_notification();

-- Supabase Realtime: müşteri ve yönetici ekranları durum değişince anında güncellenir
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.bookings;
  end if;
end $$;
