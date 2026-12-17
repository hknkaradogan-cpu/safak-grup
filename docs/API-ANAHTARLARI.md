# Gerekli API anahtarları ve hesaplar

Aşağıdakiler olmadan ilgili özellik **çalışmaz ve çalışıyormuş gibi gösterilmez.**

| Özellik | Gerekli | Nereye girilir | Durum |
|---|---|---|---|
| Veritabanı, üyelik, fotoğraf | Supabase: `URL`, `anon key`, `service_role key` | Vercel ortam değişkenleri + `apps/mobile/.env` (yalnızca URL ve anon) | **Zorunlu** |
| Web sitesi yayını | Vercel hesabı (GitHub ile) | – | **Zorunlu** |
| SMS bildirimi | Netgsm (veya başka bir SMS firması): kullanıcı kodu, şifre, **onaylı başlık** | `supabase secrets set NETGSM_USERCODE=... NETGSM_PASSWORD=... NETGSM_HEADER=...` | İsteğe bağlı |
| Mobil push | Expo hesabı (EAS), iOS için Apple Push anahtarı (EAS otomatik oluşturur) | `EXPO_ACCESS_TOKEN` (isteğe bağlı) | İsteğe bağlı |
| Online ödeme | iyzico **veya** PayTR üye iş yeri hesabı | Vercel: `PAYMENT_PROVIDER`, `IYZICO_API_KEY`, `IYZICO_SECRET_KEY` (veya `PAYTR_*`) | Entegrasyon anahtar alınınca yazılacak |
| Google Search Console | Doğrulama kodu (HTML etiketi yöntemi) | Vercel: `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Önerilir |
| Google Play | Google Play Console geliştirici hesabı (tek seferlik ücret) | EAS Submit | Mağaza için zorunlu |
| App Store | Apple Developer Program (yıllık ücret) | EAS Submit | Mağaza için zorunlu |

## Güvenlik kuralları
- `service_role` anahtarı **yalnızca** Vercel'de durur. GitHub'a, mobil uygulamaya veya herhangi bir sohbete yazmayın.
- `.env` dosyaları `.gitignore` içindedir; GitHub'a gitmez.
- Mobil uygulamadaki `EXPO_PUBLIC_*` değerleri herkese açıktır; güvenliği RLS sağlar.

## SMS bildirimini açmak
1. Netgsm'de hesap açın ve SMS başlığınızı (ör. `SAFAKGRUP`) onaylatın.
2. Supabase → Edge Functions → `send-notifications` fonksiyonunu yükleyin (`supabase/functions/send-notifications/index.ts`).
3. Secrets: `NETGSM_USERCODE`, `NETGSM_PASSWORD`, `NETGSM_HEADER`.
4. Fonksiyona dakikalık zamanlama ekleyin (Supabase → Integrations → Cron).
5. `notifications_outbox` tablosunda `status = sent` olduğunu görün. Hata varsa `error` sütununda yazar.
> Netgsm API adresini ve gövde biçimini kendi hesabınızdaki güncel dokümana göre kontrol edin; farklı firma kullanırsanız yalnızca `sendSms` fonksiyonu değişir.

## Ödeme entegrasyonu
`apps/web/src/app/api/payments/route.ts` şu an `501 – Online ödeme henüz etkin değil` döner. Sağlayıcı seçildikten sonra:
1. Rezervasyon tutarı veritabanından okunur (istemciden alınmaz).
2. Sağlayıcıda ödeme oturumu açılır.
3. Geri dönüşte (callback) imza doğrulanır ve `bookings.payment_status = 'odendi'` yapılır.
Kart bilgisi hiçbir zaman sizin sunucunuzdan geçmez; sağlayıcının güvenli ödeme sayfası kullanılır.
