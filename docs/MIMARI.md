# Mimari

```
                ┌────────────────────────┐
  Android ───┐  │  apps/web (Next.js)    │
  iOS ───────┼─▶│  • SEO web sitesi      │──┐
  Tarayıcı ──┘  │  • /api/* (ortak API)  │  │   ┌──────────────────────────┐
                │  • /yonetim, personel  │  ├──▶│ Supabase                 │
                └────────────────────────┘  │   │ • PostgreSQL + RLS       │
  Mobil uygulama ayrıca giriş, okuma ve ────┘   │ • Auth (üyelik)          │
  fotoğraf yükleme için doğrudan Supabase'e     │ • Storage (iş fotoğrafı) │
  bağlanır (RLS yetkileriyle sınırlı).          │ • Realtime (canlı takip) │
                                                │ • Edge Function (SMS)    │
       packages/pricing ← web + mobil ortak     └──────────────────────────┘
```

## Neden bu seçimler?
- **Tek veritabanı, tek kural seti:** Yetkiler uygulamada değil, veritabanında (Row Level Security). Bir müşteri mobil uygulamayı kurcalasa bile başkasının adresini göremez.
- **Fiyat güvenliği:** Müşteri ekranda canlı fiyat görür (ortak motor), ama rezervasyon oluşturulurken tutar **sunucuda** yeniden hesaplanır ve `create_booking()` yalnızca sunucu anahtarıyla çağrılabilir.
- **Çift rezervasyon engeli:** `create_booking()` saat aralığını kilitler (`for update`) ve kapasiteyi sayar; aynı anda iki kişi son yeri alamaz.
- **Taşınabilirlik:** Web sitesi Vercel dışında herhangi bir Node.js sunucusunda (`npm run build && npm start`) çalışır. Supabase açık kaynaklıdır; kendi sunucunuza taşınabilir.
- **Mobil:** Expo ile tek kod; EAS Build bulutta derler, Mac gerekmez.

## Klasör yapısı
```
apps/web/src/app/            sayfalar (her klasör bir adres: /fiyat-hesapla, /yonetim/fiyatlar ...)
apps/web/src/app/api/        quote, availability, bookings, staff-requests, contact, job-applications, payments, config
apps/web/src/components/     Calculator, BookingForm, StaffRequestForm, StaffPanel ...
apps/web/src/lib/            supabase istemcileri, site içerikleri (SEO metinleri), etiketler
apps/mobile/app/             Expo Router ekranları: (tabs)/index, fiyat, islerim, profil; rezervasyon, personel-talebi, personel/
packages/pricing/src/        types, catalog (fiyat kalemleri), engine (hesaplama), staff (personel talebi)
supabase/migrations/         şema, RLS, fonksiyonlar, depolama, bildirim tetikleyicileri
supabase/functions/          send-notifications (SMS / push gönderici)
supabase/tests/              gerçek PostgreSQL (PGlite) üzerinde yetki ve rezervasyon testleri
```

## Roller
| Rol | Görebildikleri |
|---|---|
| Müşteri | Kendi rezervasyonları, iş takibi, kendi işinin fotoğrafları, yorum yazma |
| Personel | Atandığı işler, kendi çalışma kayıtları, kendi maaş kaydı, izin talebi |
| Ekip şefi | Tüm rezervasyonlar ve talepler, personel atama, izin onayı (fiyat ve maaş hariç) |
| Yönetici | Her şey: fiyatlar, maaşlar, roller, raporlar, ayarlar |

## Fiyat formülü (ev)
```
temel(oda tipi) + konut tipi % farkı
+ (m² − dahil m²) × m² fiyatı
+ dahil adedi aşan salon / yatak odası / diğer oda / cam / banyo / tuvalet / balkon / mutfak
+ asansörsüz 2. kat üzeri her kat
+ eşyalı ev farkı
+ ev durumu % (orta / kirli / çok kirli – şu ana kadarki tutar üzerinden)
+ temizlik seviyesi (detaylı / boş ev)
+ ek hizmetler (adet veya m²)
+ ulaşım bölgesi
```
Tüm katsayılar `price_items` tablosundadır ve yönetici panelinden değişir.

## Sonraki adımlar (öneri)
- Maaş bordrosu ekranı (`payroll` tablosu hazır)
- E-posta bildirimi (Resend vb.)
- Ödeme sağlayıcısı entegrasyonu (iyzico/PayTR) – anahtar alındıktan sonra
- Mobilde push bildirim kaydı (`push_tokens` tablosu hazır)
