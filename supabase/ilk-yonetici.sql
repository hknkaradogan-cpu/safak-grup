-- İLK YÖNETİCİYİ ATAMA
-- 1) Web sitesinden kendi e-postanızla üye olun.
-- 2) Supabase → SQL Editor'da aşağıdaki satırda e-postanızı yazıp çalıştırın.
update public.profiles set role = 'yonetici'
where id = (select id from auth.users where email = 'SIZIN-EPOSTANIZ@ornek.com');
-- Sonraki personel ve ekip şefi rollerini web panelinden (Yönetim → Personel) verebilirsiniz.
