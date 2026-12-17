-- Site fotoğrafları (ana sayfa, hizmet sayfaları, galeri): herkese açık depolama alanı.
-- Yükleme yalnızca web API'si üzerinden (yönetici yetkisi kontrol edilerek, service_role ile) yapılır.
insert into storage.buckets (id, name, public)
values ('site-gorselleri', 'site-gorselleri', true)
on conflict (id) do nothing;

insert into public.settings (key, value, is_public) values ('images', '[]', true)
on conflict (key) do nothing;

-- Şirket bilgisi: birden fazla telefon ve e-posta
update public.settings
   set value = jsonb_build_object(
     'name', coalesce(value->>'name', 'ŞAFAK GRUP'),
     'slogan', coalesce(value->>'slogan', 'Temiz Bir Yaşam, Daha Mutlu Yarınlar.'),
     'phones', case when coalesce(value->>'phone', '') <> '' then jsonb_build_array(value->>'phone') else coalesce(value->'phones', '[]'::jsonb) end,
     'emails', case when coalesce(value->>'email', '') <> '' then jsonb_build_array(value->>'email') else coalesce(value->'emails', '[]'::jsonb) end,
     'whatsapp', coalesce(value->>'whatsapp', ''),
     'address', coalesce(value->>'address', ''),
     'city', coalesce(value->>'city', ''))
 where key = 'company';
