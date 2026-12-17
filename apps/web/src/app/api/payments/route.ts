// Ödeme başlatma: { bookingId, kind: "kapora" | "kalan", method: "kart" | "cuzdan" }
// "kapora" = randevudan önce alınan ön ödeme (varsayılan %100: tamamı). Ödenmeden randevu oluşmaz.
// Tutar istemciden ALINMAZ, veritabanından okunur. Ödeme sağlayıcısı (iyzico / PayTR) anahtarları
// tanımlanmadıkça ÖDEME ALINMAZ ve sahte "ödeme başarılı" yanıtı DÖNDÜRÜLMEZ.
// Başarılı ödeme yalnızca sağlayıcının imzalı geri bildirimi doğrulanınca record_payment() ile işlenir.
import { body, fail, json } from "@/lib/api";
import { getRequestUser, supabaseAdmin } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const user = await getRequestUser(req);
  if (!user) return fail("Giriş yapmalısınız.", 401);
  const b = await body<{ bookingId: string; kind: "kapora" | "kalan"; method?: "kart" | "cuzdan" }>(req);
  if (!b?.bookingId || !["kapora", "kalan"].includes(b.kind) || !["kart", "cuzdan", undefined].includes(b.method)) return fail("Geçersiz istek");
  const { data: bk } = await supabaseAdmin().from("bookings").select("id, status, created_at, customer_id, total, deposit_amount, paid_amount, payment_state, customer_approved_at").eq("id", b.bookingId).single();
  if (!bk || bk.customer_id !== user.id) return fail("Randevu bulunamadı.", 404);
  if (bk.status === "iptal") return fail("Bu kaydın ödeme süresi doldu veya iptal edildi. Lütfen yeniden randevu alın.", 409);
  if (b.kind === "kapora" && bk.payment_state !== "kapora_bekliyor") return fail("Ödeme zaten yapıldı.", 409);
  if (b.kind === "kalan" && !bk.customer_approved_at) return fail("Kalan ödeme için önce işi onaylayın.", 409);
  const amount = b.kind === "kapora" ? Number(bk.deposit_amount) : Number(bk.total) - Number(bk.paid_amount);

  const provider = process.env.PAYMENT_PROVIDER;
  if (!provider) return fail("Online ödeme henüz etkin değil. Ödeme sağlayıcısı (iyzico/PayTR) anahtarları girildiğinde açılacak.", 501, { amount });
  // TODO(ödeme): sağlayıcıda `amount` tutarında PAZARYERİ (alt üye işyeri) ödemesi aç; method "cuzdan" ise
  //   sağlayıcının cüzdan/bakiye ödemesini kullan. Para sağlayıcının havuzunda bekler; müşteri onayında
  //   (customer_approve_completion) sağlayıcıya "onay / para aktarımı" isteği gönderilir. Güvenli sayfa adresini döndür:
  //   return json({ redirectUrl });
  // Geri bildirimde imzayı doğrula ve: supabaseAdmin().rpc("record_payment", { p_booking, p_kind, p_amount, p_provider, p_ref })
  return fail(`${provider} entegrasyonu henüz tamamlanmadı.`, 501, { amount });
}
