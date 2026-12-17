-- İş öncesi / sonrası fotoğrafları: özel (public olmayan) depolama alanı
-- Dosya yolu biçimi: <booking_id>/<once|sonra>/<dosya>.jpg

insert into storage.buckets (id, name, public)
values ('is-fotograflari', 'is-fotograflari', false)
on conflict (id) do nothing;

create policy "personel atandigi ise foto yukler" on storage.objects for insert to authenticated
with check (
  bucket_id = 'is-fotograflari'
  and exists (
    select 1 from public.booking_assignments a
    where a.booking_id::text = (storage.foldername(name))[1] and a.staff_id = auth.uid()
  )
);

create policy "is fotograflarini yetkililer gorur" on storage.objects for select to authenticated
using (
  bucket_id = 'is-fotograflari'
  and (
    public.is_manager()
    or exists (select 1 from public.booking_assignments a
               where a.booking_id::text = (storage.foldername(name))[1] and a.staff_id = auth.uid())
    or exists (select 1 from public.bookings b
               where b.id::text = (storage.foldername(name))[1] and b.customer_id = auth.uid())
  )
);
