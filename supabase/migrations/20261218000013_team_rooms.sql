-- Ekip mesajlaşması: grup sohbeti ('ekip') ve personel ↔ personel özel mesaj ('dm:<id1>:<id2>', id1 < id2).
-- Yönetici ↔ personel ve canlı yardım konuşmaları chat_messages tablosunda kalır.

-- Ekip üyesi mi? (personel, ekip şefi, yönetici)
create or replace function public.is_team(p uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('personel', 'ekip_sefi', 'yonetici') from public.profiles where id = p), false)
$$;

-- Oturumdaki kullanıcı bu odaya erişebilir mi?
create or replace function public.can_room(r text)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare a uuid; b uuid;
begin
  if not public.is_team() then return false; end if;
  if r = 'ekip' then return true; end if;
  if r !~ '^dm:[0-9a-f-]{36}:[0-9a-f-]{36}$' then return false; end if;
  a := split_part(r, ':', 2)::uuid; b := split_part(r, ':', 3)::uuid;
  return a < b and auth.uid() in (a, b) and public.is_team(a) and public.is_team(b);
end $$;

create table if not exists public.room_messages (
  id bigint generated always as identity primary key,
  room text not null check (char_length(room) between 1 and 80),
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  kind text not null default 'metin' check (kind in ('metin', 'gorusme')),
  created_at timestamptz not null default now()
);
create index if not exists room_messages_room_idx on public.room_messages (room, created_at);
alter table public.room_messages enable row level security;
create policy room_read on public.room_messages for select using (public.can_room(room));
create policy room_write on public.room_messages for insert with check (sender_id = auth.uid() and public.can_room(room));
revoke update, delete on public.room_messages from authenticated, anon;
grant select, insert on public.room_messages to authenticated;

-- Her kullanıcının her odada en son okuduğu an
create table if not exists public.room_reads (
  user_id uuid not null references public.profiles (id) on delete cascade,
  room text not null,
  read_at timestamptz not null default now(),
  primary key (user_id, room)
);
alter table public.room_reads enable row level security;
create policy room_reads_own on public.room_reads for all using (user_id = auth.uid()) with check (user_id = auth.uid() and public.can_room(room));
grant select, insert, update on public.room_reads to authenticated;

-- Ekip listesi (özel mesaj için isimler). Yalnız ekip üyeleri çağırabilir; telefon ve diğer kişisel bilgiler dönmez.
create or replace function public.team_members()
returns table (id uuid, full_name text, role public.user_role) language sql stable security definer set search_path = public as $$
  select p.id, p.full_name, p.role from public.profiles p
   where public.is_team() and p.role in ('personel', 'ekip_sefi', 'yonetici')
   order by p.full_name
$$;
revoke execute on function public.team_members() from public, anon;
grant execute on function public.team_members() to authenticated;

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.room_messages; exception when duplicate_object then null; end;
  end if;
end $$;

-- Uygulama kapalıyken bildirim: grup → gönderen dışındaki bütün ekip, özel → karşı taraf
create or replace function public.notify_room() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.room = 'ekip' then
    perform public.enqueue_push(p.id, 'yeni_mesaj', jsonb_build_object('from', 'grup'), null)
      from public.profiles p where p.role in ('personel', 'ekip_sefi', 'yonetici') and p.id <> new.sender_id;
  else
    perform public.enqueue_push(x.u, 'yeni_mesaj', jsonb_build_object('from', 'ozel'), null)
      from (select split_part(new.room, ':', 2)::uuid u union select split_part(new.room, ':', 3)::uuid) x where x.u <> new.sender_id;
  end if;
  return new;
end $$;
drop trigger if exists room_notify on public.room_messages;
create trigger room_notify after insert on public.room_messages for each row execute function public.notify_room();
