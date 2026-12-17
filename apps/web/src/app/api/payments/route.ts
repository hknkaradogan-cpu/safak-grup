// Ödeme başlatma ucu. Sağlayıcı (iyzico / PayTR) anahtarları tanımlanmadıkça ÖDEME ALINMAZ
// ve sahte "ödeme başarılı" yanıtı DÖNDÜRÜLMEZ. Entegrasyon adımları: docs/API-ANAHTARLARI.md
import { fail } from "@/lib/api";

export async function POST() {
  const provider = process.env.PAYMENT_PROVIDER;
  if (!provider) return fail("Online ödeme henüz etkin değil. Ödeme, hizmet sonrası veya onay aşamasında alınır.", 501);
  // TODO(ödeme): Seçilen sağlayıcının resmi SDK'sı ile ödeme formu oluşturulacak.
  // 1) Rezervasyonu ve tutarı veritabanından oku (istemciden tutar alma)
  // 2) Sağlayıcıda ödeme oturumu oluştur, dönüş/callback URL'sini ver
  // 3) /api/payments/callback içinde imzayı doğrula, bookings.payment_status = 'odendi' yap
  return fail(`${provider} entegrasyonu henüz tamamlanmadı.`, 501);
}
