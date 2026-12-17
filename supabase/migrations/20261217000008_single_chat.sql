-- Tek başına hizmetler (halı, koltuk, perde, cila) için yeni kategori
alter table public.bookings drop constraint if exists bookings_category_check;
alter table public.bookings add constraint bookings_category_check
  check (category in ('ev', 'otel', 'insaat', 'rezidans', 'ofis', 'ozel', 'tekil'));

-- Personel ↔ yönetici sohbeti. Her personelin yöneticilerle tek bir konuşması vardır (staff_id).
create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  staff_id uuid not null references public.profiles (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  kind text not null default 'metin' check (kind in ('metin', 'gorusme')),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_staff_idx on public.chat_messages (staff_id, created_at);
alter table public.chat_messages enable row level security;

-- Personel yalnız kendi konuşmasını görür; yönetici hepsini.
create policy chat_read on public.chat_messages for select
  using (staff_id = auth.uid() or public.is_manager());
-- Gönderen kendisi olmalı; personel sadece kendi konuşmasına yazar.
create policy chat_write on public.chat_messages for insert
  with check (sender_id = auth.uid() and (staff_id = auth.uid() or public.is_manager()));
-- Okundu işareti: konuşmanın karşı tarafı işaretler
create policy chat_mark_read on public.chat_messages for update
  using ((staff_id = auth.uid() and sender_id <> auth.uid()) or (public.is_manager() and sender_id = staff_id))
  with check (true);

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.chat_messages; exception when duplicate_object then null; end;
  end if;
end $$;
-- Güncellemede yalnız okundu bilgisi değişebilir
revoke update on public.chat_messages from authenticated, anon;
grant update (read_at) on public.chat_messages to authenticated;
grant select, insert on public.chat_messages to authenticated;
