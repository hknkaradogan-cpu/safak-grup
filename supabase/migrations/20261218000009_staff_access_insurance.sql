-- Mağazadan indiren personel: şifresiz hesap talebi. Yönetici hesabı açar, e-posta + şifreyi gönderir.
create table if not exists public.staff_access_requests (
  id bigint generated always as identity primary key,
  full_name text not null check (char_length(full_name) between 3 and 120),
  phone text not null,
  city text, district text,
  note text check (note is null or char_length(note) <= 500),
  kvkk_consent boolean not null default false check (kvkk_consent),
  status text not null default 'yeni' check (status in ('yeni', 'hesap_acildi', 'reddedildi')),
  staff_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.staff_access_requests enable row level security;
-- Talep web API'den (service_role) eklenir; yalnızca yönetici okur ve günceller.
create policy access_admin on public.staff_access_requests for all using (public.is_admin()) with check (public.is_admin());

-- Sigorta (SGK işe giriş) bilgileri. Kişisel veri: yalnız personelin kendisi ve yönetici görür (ekip şefi göremez).
create table if not exists public.staff_insurance (
  staff_id uuid primary key references public.profiles (id) on delete cascade,
  tc_no text not null check (tc_no ~ '^[1-9][0-9]{10}$'),
  birth_date date not null,
  birth_place text not null,
  father_name text not null,
  mother_name text not null,
  address text not null,
  education text,
  iban text check (iban is null or iban ~ '^TR[0-9]{24}$'),
  emergency_name text not null,
  emergency_phone text not null,
  consent_at timestamptz not null,
  submitted_at timestamptz not null default now(),
  sgk_status text not null default 'gonderildi' check (sgk_status in ('gonderildi', 'giris_yapildi')),
  sgk_entry_date date,
  sgk_done_by uuid references public.profiles (id),
  updated_at timestamptz not null default now()
);
alter table public.staff_insurance enable row level security;
create policy ins_read on public.staff_insurance for select using (staff_id = auth.uid() or public.is_admin());
create policy ins_insert on public.staff_insurance for insert with check (staff_id = auth.uid());
create policy ins_update on public.staff_insurance for update using (staff_id = auth.uid() or public.is_admin()) with check (staff_id = auth.uid() or public.is_admin());

-- Personel SGK durumunu kendisi değiştiremez; yönetici kişisel bilgileri değiştirmez, yalnızca SGK durumunu işaretler.
create or replace function public.guard_staff_insurance() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    if tg_op = 'INSERT' then
      new.sgk_status := 'gonderildi'; new.sgk_entry_date := null; new.sgk_done_by := null;
    else
      new.sgk_status := old.sgk_status; new.sgk_entry_date := old.sgk_entry_date; new.sgk_done_by := old.sgk_done_by;
    end if;
  elsif tg_op = 'UPDATE' and old.staff_id <> auth.uid() then
    new.tc_no := old.tc_no; new.birth_date := old.birth_date; new.birth_place := old.birth_place;
    new.father_name := old.father_name; new.mother_name := old.mother_name; new.address := old.address;
    new.education := old.education; new.iban := old.iban; new.emergency_name := old.emergency_name;
    new.emergency_phone := old.emergency_phone; new.consent_at := old.consent_at;
    if new.sgk_status = 'giris_yapildi' then new.sgk_done_by := auth.uid(); end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists staff_insurance_guard on public.staff_insurance;
create trigger staff_insurance_guard before insert or update on public.staff_insurance
  for each row execute function public.guard_staff_insurance();
