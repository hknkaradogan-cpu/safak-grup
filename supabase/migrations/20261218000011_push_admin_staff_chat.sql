-- Uygulama kapalıyken de bildirim (Expo push, send-notifications fonksiyonu gönderir):
--   ödemesi yapılan yeni randevu → bütün yöneticiler, personel ataması → o personel, sohbet mesajı → karşı taraf
create or replace function public.enqueue_push(p_user uuid, p_template text, p_payload jsonb, p_booking uuid default null)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications_outbox (channel, recipient, template, payload, booking_id)
  select 'push', t.token, p_template, p_payload, p_booking from public.push_tokens t where t.user_id = p_user
$$;
revoke execute on function public.enqueue_push(uuid, text, jsonb, uuid) from public, anon, authenticated;

create or replace function public.notify_new_paid_booking() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.payment_state = 'kapora_odendi' and old.payment_state is distinct from 'kapora_odendi' then
    perform public.enqueue_push(p.id, 'yeni_randevu', jsonb_build_object('code', new.code, 'day', new.day), new.id)
      from public.profiles p where p.role = 'yonetici';
  end if;
  return new;
end $$;
drop trigger if exists bookings_notify_admin on public.bookings;
create trigger bookings_notify_admin after update on public.bookings for each row execute function public.notify_new_paid_booking();

create or replace function public.notify_assignment() returns trigger
language plpgsql security definer set search_path = public as $$
declare b public.bookings;
begin
  select * into b from public.bookings where id = new.booking_id;
  perform public.enqueue_push(new.staff_id, 'yeni_is', jsonb_build_object('code', b.code, 'day', b.day, 'district', b.district), b.id);
  return new;
end $$;
drop trigger if exists assignments_notify on public.booking_assignments;
create trigger assignments_notify after insert on public.booking_assignments for each row execute function public.notify_assignment();

create or replace function public.notify_chat() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.sender_id = new.staff_id then
    perform public.enqueue_push(p.id, 'yeni_mesaj', jsonb_build_object('from', 'personel'), null) from public.profiles p where p.role = 'yonetici';
  else
    perform public.enqueue_push(new.staff_id, 'yeni_mesaj', jsonb_build_object('from', 'yonetici'), null);
  end if;
  return new;
end $$;
drop trigger if exists chat_notify on public.chat_messages;
create trigger chat_notify after insert on public.chat_messages for each row execute function public.notify_chat();
