# Yayınlama: alan adı, Google Play, App Store

## Alan adı (ör. safakgrup.com.tr)
Web sitesi alan adından bağımsız yazıldı; tüm SEO adresleri `NEXT_PUBLIC_SITE_URL` değerinden üretilir.
1. Alan adını satın alın (`.com.tr` için şirket/marka belgesi istenebilir).
2. Vercel → Proje → **Settings → Domains** → `www.safakgrup.com.tr` ve `safakgrup.com.tr` ekleyin.
3. Vercel'in gösterdiği DNS kayıtlarını (A ve CNAME) alan adı firmasının panelinde girin.
4. Vercel → Environment Variables → `NEXT_PUBLIC_SITE_URL=https://www.safakgrup.com.tr` → **Redeploy**.
5. Supabase → Authentication → URL Configuration → Site URL'yi yeni adresle değiştirin.
6. Mobil uygulamada `EXPO_PUBLIC_API_URL` değerini yeni adresle güncelleyip yeni sürüm derleyin.

Başka bir barındırma firması kullanırsanız: Node.js 20+ destekleyen her sunucuda `npm install && npm run build:web && npm start -w apps/web` yeterlidir.

## Google'da bulunmak
1. search.google.com/search-console → **Alan adı ekle** → HTML etiketi yöntemi → kodu `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` olarak girin.
2. **Site haritaları** → `https://ALAN-ADINIZ/sitemap.xml` gönderin.
3. **Google İşletme Profili** açın (adres, telefon, çalışma saatleri). Yönetim → Ayarlar'daki şirket bilgileriyle aynı yazın; yerel aramada en büyük etki budur.
4. "May Şafak Grup Temizlik" aramasında çıkmak zaman alır (genelde birkaç hafta); gerçek müşteri yorumları ve doğru işletme bilgisi sıralamayı güçlendirir.

## Mobil uygulama (Expo EAS – Mac gerekmez)
Hazırlık (bir kez):
1. expo.dev hesabı açın.
2. GitHub deposunu Expo'ya bağlayın: expo.dev → **Projects → Create** → GitHub'dan `safak-grup` deposunu seçin, **base directory:** `apps/mobile`.
3. Expo projesinde **Environment variables**: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_API_URL`.
4. Oluşan Project ID'yi `apps/mobile/app.json` → `extra.eas.projectId` alanına yazın.

### Android → Google Play
1. expo.dev → Builds → **Android / production** (çıktı `.aab`). Önce denemek için **preview** profili `.apk` üretir; telefona doğrudan kurabilirsiniz.
2. play.google.com/console → Uygulama oluştur → paket adı `com.safakgrup.app`.
3. İlk `.aab` dosyasını **Dahili test** kanalına elle yükleyin; sonraki sürümler EAS Submit ile otomatik gider.
4. Mağaza için hazırlayın: uygulama açıklaması, ekran görüntüleri, **gizlilik politikası adresi** (`https://ALAN-ADINIZ/kvkk`), veri güvenliği formu (toplanan veriler: ad, telefon, e-posta, adres, fotoğraf).

### iOS → App Store
1. Apple Developer Program üyeliği (bireysel veya şirket; şirket için D-U-N-S numarası gerekir).
2. expo.dev → Builds → **iOS / production**. EAS sertifikaları sizin yerinize oluşturur.
3. Build bitince **Submit to App Store** → App Store Connect'te TestFlight ile deneyin.
4. Mağaza bilgileri: açıklama, ekran görüntüleri, gizlilik politikası adresi, "Uygulama Gizliliği" formu, inceleme için **deneme hesabı** (müşteri rolünde bir test kullanıcısı).

### Sürüm güncelleme
`apps/mobile/app.json` içindeki `version` değerini artırın (ör. 1.0.1) → yeni build → submit. `versionCode` ve `buildNumber` EAS tarafından otomatik artırılır.

## Yayın öncesi kontrol listesi
- [ ] Gerçek tarife girildi ve **yayınlandı**
- [ ] Şirket telefonu, adresi, e-postası girildi (Yönetim → Ayarlar)
- [ ] Saat aralıkları ve kapasiteler ayarlandı
- [ ] KVKK metni şirket unvanı ve adresiyle güncellendi, hukuk kontrolü yapıldı
- [ ] SMS anahtarları girildi ve test SMS'i geldi
- [ ] Bir test rezervasyonu baştan sona denendi (müşteri → yönetici onay → personel başladı/tamamlandı → yorum)
