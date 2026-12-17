# MAY ŞAFAK GRUP – Temizlik Hizmetleri ve Personel Platformu

> **Temiz Bir Yaşam, Daha Mutlu Yarınlar.**

Tek veritabanı ve tek yönetim paneliyle çalışan üç platform:

| Platform | Klasör | Teknoloji |
|---|---|---|
| Web sitesi + API + Yönetici paneli | `apps/web` | Next.js 16 (Google SEO uyumlu, sunucu tarafı oluşturma) |
| Android + iOS uygulaması | `apps/mobile` | Expo / React Native (tek kod → iki mağaza) |
| Ortak fiyat motoru | `packages/pricing` | TypeScript (web ve mobil **aynı** kodu kullanır) |
| Veritabanı, üyelik, dosyalar | `supabase/` | Supabase (PostgreSQL + RLS yetkileri) |

Yönetici panelinde 3+1 fiyatını 2.500 TL'den 2.800 TL'ye çıkardığınızda web sitesi ve mobil uygulama yeni fiyatı **hemen** kullanır; çünkü hepsi aynı `price_items` tablosundan okur.

---

## Neler çalışıyor?

- **Müşteri evini kendisi tanımlar:** konut tipi, oda tipi, m², salon/yatak/diğer oda, cam, banyo, tuvalet, balkon, mutfak, kat, asansör, eşyalı/boş, mevcut durum, temizlik seviyesi. Sayı alanlarında **+ / −** butonları, eksik bilgide uyarı.
- **Otomatik fiyat motoru:** Temel fiyat + metrekare farkı + ilave alanlar + ek hizmetler + ulaşım. Kalem kalem döküm. Her kalemin tutarı yönetici panelinden değişir.
- **11 ek hizmet** (koltuk, halı, yatak, perde, fırın, buzdolabı, cam, balkon, mutfak dolabı, inşaat kalıntısı, zemin cilalama).
- **Her kategoriye özel form:** ev, otel, inşaat sonrası, rezidans/site, ofis, özel alanlar (keşif ile teklif).
- **Online rezervasyon:** takvim, saat aralığı, **dolu saatler seçilemez** (veritabanı kilitli kontrol eder), adres, telefon, not, KVKK onayı. Fiyat sunucuda yeniden hesaplanır; tarayıcıdan gelen tutara güvenilmez.
- **İş takibi:** Talep alındı → Onaylandı → Başladı → Tamamlandı zaman çizelgesi, canlı güncellenir; öncesi/sonrası fotoğraflar.
- **Personel kiralama:** 8 pozisyon, kişi sayısı, şehir/ilçe, başlangıç, süre, günlük saat, konaklama/yemek. Yönetici teklif hazırlar ve personel atar.
- **Yönetici paneli** (`/yonetim`): özet sayılar, günlük/aylık gelir, rezervasyonlar, personel talepleri, fiyatlar (+ yayınlama), personel/rol/ücret, izinler, çalışma kayıtları, yorum onayı, mesajlar, iş başvuruları, raporlar (CSV), şirket bilgileri, saat aralıkları ve kapalı günler.
- **Mobil yönetim** (uygulamada Profil → Yönetim): fiyatları telefondan yazıp kaydetme, tarifeyi yayınlama, **fotoğraf yükleme** (ana sayfa, her hizmet, galeri), **site adı / telefonlar / e-postalar / adres** düzenleme. Bilgiler sitenin en alt kısmında ve uygulamada hemen görünür.
- **Personel paneli** (web `/personel-paneli` ve mobil "Görevlerim"): günlük görevler, adres + harita, müşteriyi ara, **İşe başladım / İş tamamlandı**, fotoğraf yükleme, görev geçmişi, izin talebi.
- **Roller:** müşteri, personel, ekip şefi, yönetici. Her kullanıcı yalnızca yetkili olduğu kaydı görür (veritabanında RLS ile; testleri `supabase/tests`).
- **SEO:** sayfa bazlı başlık/açıklama ve özgün içerik, `sitemap.xml`, `robots.txt`, LocalBusiness + Service + FAQ yapılandırılmış verisi, Search Console doğrulama alanı.

### Bilerek yapılmayanlar (dürüstlük notu)
- **Örnek fiyatlar yayında değil.** Veritabanına "taslak" yüklenir; yönetici "Tarifeyi yayınla" diyene kadar müşteri "tahmini tutar – kesin değildir" uyarısını görür.
- **Sahte ödeme ekranı yok.** Ödeme sağlayıcısı anahtarı girilmeden ödeme alınmaz; rezervasyon "ödeme yok" olarak kaydedilir. → `docs/API-ANAHTARLARI.md`
- **Bildirimler** kuyruğa yazılır; SMS anahtarları girilince gönderilir. Anahtar yoksa gönderilmiş gibi gösterilmez.
- **Sahte referans/yorum yok.** Referanslar sayfası yalnızca gerçek müşterilerin onaylanmış yorumlarını gösterir.
- Görseller: Telif sorunu olmaması için hazır fotoğraf kullanılmadı. Kendi çektiğiniz veya lisanslı fotoğrafları `apps/web/public/images/` klasörüne ekleyebilirsiniz.

---

## Kurulum (telefondan yapılabilir)

Bilgisayar gerekmez; aşağıdaki adımların hepsi tarayıcıdan yapılır.

### 1. Veritabanı – Supabase (ücretsiz başlar)
1. supabase.com → **New project** (bölge: Frankfurt `eu-central-1`, Türkiye'ye en yakın).
2. **SQL Editor** → sırayla şu dosyaların içeriğini yapıştırıp **Run**:
   1. `supabase/migrations/20261217000001_init.sql`
   2. `supabase/migrations/20261217000002_storage.sql`
   3. `supabase/migrations/20261217000003_notifications_realtime.sql`
   4. `supabase/migrations/20261217000004_site_images.sql`
   5. `supabase/seed.sql` (örnek fiyatlar – taslak)
3. **Project Settings → API**: `Project URL`, `anon public` ve `service_role` anahtarlarını not edin.
4. **Authentication → URL Configuration**: Site URL'ye web adresinizi yazın.

### 2. Web sitesi – Vercel (ücretsiz başlar)
1. vercel.com → GitHub ile giriş → **Add New Project** → `safak-grup` deposu.
2. **Root Directory:** `apps/web`
3. **Environment Variables** (`apps/web/.env.example` dosyasındakiler):
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` → şimdilik Vercel adresi, alan adı alınca onunla değiştirin
4. **Deploy.** Her GitHub değişikliğinde site otomatik güncellenir.

### 3. İlk yönetici
Siteden üye olun → Supabase SQL Editor'da `supabase/ilk-yonetici.sql` dosyasındaki e-postayı kendi e-postanızla değiştirip çalıştırın → siteye tekrar girin → **Hesabım → Yönetim paneli**.

### 4. Gerçek tarifenizi girin
**Yönetim → Fiyatlar**: maliyetlerinize göre tutarları girin, sağdaki önizlemeyle kontrol edin → **Tarifeyi yayınla**.

### 5. Mobil uygulama
→ `docs/YAYINLAMA.md` (Expo hesabı, EAS Build ile bulutta APK/AAB ve iOS derleme, mağaza yükleme).

---

## Kendi alan adınızı bağlamak
→ `docs/YAYINLAMA.md` → "Alan adı". Kısaca: Vercel → Settings → Domains → alan adınızı ekleyin, alan adı firmasında gösterilen DNS kayıtlarını girin, `NEXT_PUBLIC_SITE_URL` değerini güncelleyin. Kod değişmez.

## Geliştirici komutları
```bash
npm install              # kök klasörde (web + fiyat motoru)
npm test                 # fiyat motoru + veritabanı testleri
npm run dev:web          # http://localhost:3000 (Supabase yoksa ÖRNEK fiyatlarla önizleme)
cd apps/mobile && npm install && npx expo start   # Expo Go ile telefonda dene
node scripts/gen-seed.mjs   # katalog değişince seed.sql'i yeniden üret
```

Belgeler: [Mimari](docs/MIMARI.md) · [API anahtarları](docs/API-ANAHTARLARI.md) · [Yayınlama](docs/YAYINLAMA.md)
