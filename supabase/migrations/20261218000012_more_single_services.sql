-- 16 hizmet: cam, zemin temizliği, parke cilalama, detaylı mutfak, banyo-tuvalet, merdiven, mermer-granit (birim fiyatlı)
insert into public.price_items (key, grp, label, unit, amount, sort) values
  ('single.cam', 'Tek hizmetler', 'Cam Silme ve Cam Temizliği (pencere)', 'TL/adet', 60, 42),
  ('single.zemin', 'Tek hizmetler', 'Zemin Temizliği (m²)', 'TL/m²', 20, 43),
  ('single.parke', 'Tek hizmetler', 'Parke Cilalama ve Parlatma (m²)', 'TL/m²', 55, 44),
  ('single.mutfak', 'Tek hizmetler', 'Detaylı Mutfak Temizliği (mutfak)', 'TL/adet', 900, 45),
  ('single.banyo', 'Tek hizmetler', 'Banyo ve Tuvalet Temizliği (adet)', 'TL/adet', 450, 46),
  ('single.merdiven', 'Tek hizmetler', 'Merdiven Temizliği (kat)', 'TL/kat', 150, 47),
  ('single.mermer', 'Tek hizmetler', 'Mermer ve Granit Cilalama (m²)', 'TL/m²', 90, 48)
on conflict (key) do nothing;
