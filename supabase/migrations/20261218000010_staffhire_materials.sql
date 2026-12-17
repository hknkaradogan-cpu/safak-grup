-- Personel kiralama fiyatları (8 saatlik gün + saatlik ek mesai) ve evde malzeme yoksa malzeme ücreti.
-- Mevcut veritabanında yoksa eklenir; yöneticinin yazdığı fiyatlar korunur.
insert into public.price_items (key, grp, label, unit, amount, sort) values
  ('home.materials', 'Ev – Ek alanlar', 'Temizlik malzemesi ekip getirirse', 'TL', 250, 33),
  ('staffhire.day.kat_gorevlisi', 'Personel kiralama', 'Kat görevlisi (kişi / 8 saatlik gün)', 'TL/gün', 1400, 41),
  ('staffhire.day.meydanci', 'Personel kiralama', 'Meydancı (kişi / 8 saatlik gün)', 'TL/gün', 1300, 42),
  ('staffhire.day.temizlik_personeli', 'Personel kiralama', 'Temizlik personeli (kişi / 8 saatlik gün)', 'TL/gün', 1300, 43),
  ('staffhire.day.cam_temizleme', 'Personel kiralama', 'Cam temizleme personeli (kişi / 8 saatlik gün)', 'TL/gün', 1600, 44),
  ('staffhire.day.ofis_temizlik', 'Personel kiralama', 'Ofis temizlik personeli (kişi / 8 saatlik gün)', 'TL/gün', 1300, 45),
  ('staffhire.day.ekip_sefi', 'Personel kiralama', 'Ekip şefi (kişi / 8 saatlik gün)', 'TL/gün', 1900, 46),
  ('staffhire.day.temizlik_muduru', 'Personel kiralama', 'Temizlik müdürü (kişi / 8 saatlik gün)', 'TL/gün', 2600, 47),
  ('staffhire.day.endustriyel', 'Personel kiralama', 'Endüstriyel temizlik personeli (kişi / 8 saatlik gün)', 'TL/gün', 1700, 48),
  ('staffhire.overtime', 'Personel kiralama', 'Ek mesai (8 saati aşan her saat, kişi başı)', 'TL/saat', 200, 49),
  ('staffhire.month_days', 'Personel kiralama', 'Bir ayda çalışılan gün', 'gün', 26, 50)
on conflict (key) do nothing;

-- Personel talebi: tam gün / elle saat, istenen malzemeler, tahmini tutar
alter table public.staff_requests add column if not exists shift text not null default 'tam_gun' check (shift in ('tam_gun', 'manuel'));
alter table public.staff_requests add column if not exists materials jsonb not null default '[]';
alter table public.staff_requests add column if not exists materials_note text check (materials_note is null or char_length(materials_note) <= 1000);
alter table public.staff_requests add column if not exists overtime_hours numeric(4, 1) not null default 0;
alter table public.staff_requests add column if not exists estimate numeric(12, 2);

-- Saatlik – günlük yardımcı (saat ücreti)
insert into public.price_items (key, grp, label, unit, amount, sort)
values ('single.yardimci', 'Saatlik – günlük yardımcı', 'Yardımcı (saat başı; 8 saat = 1 gün)', 'TL/saat', 250, 41)
on conflict (key) do nothing;
