// Rezervasyon oluşturma (web + mobil). Fiyat istemciden ALINMAZ; sunucuda yeniden hesaplanır.
import { calculateQuote, isValidTrPhone, jobAreas, normalizePhone, type QuoteInput } from "@safak/pricing";
import { body, clean, fail, json, rateLimited } from "@/lib/api";
import { loadPricing } from "@/lib/pricing-server";
import { getRequestUser, supabaseAdmin } from "@/lib/supabase/server";

interface BookingBody {
  quote: QuoteInput;
  day: string;
  slotId: number;
  city: string;
  district: string;
  address: string;
  phone: string;
  note?: string;
  kvkkConsent: boolean;
}

const ERRORS: Record<string, string> = {
  SLOT_DOLU: "Seçtiğiniz saat az önce doldu. Lütfen başka bir saat seçin.",
  GECMIS_TARIH: "Bugün ve geçmiş tarihler için randevu alınamaz.",
  KAPALI_GUN: "Seçtiğiniz gün hizmet verilmiyor.",
  SLOT_YOK: "Seçilen saat aralığı bulunamadı.",
};

export async function POST(req: Request) {
  if (rateLimited(req, 10)) return fail("Çok fazla deneme. Lütfen biraz sonra tekrar deneyin.", 429);
  const user = await getRequestUser(req);
  if (!user) return fail("Randevu için giriş yapmalısınız.", 401);
  const b = await body<BookingBody>(req);
  if (!b?.quote) return fail("Geçersiz istek");

  const issues: Record<string, string> = {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.day ?? "")) issues.day = "Tarih seçin.";
  if (!Number.isInteger(b.slotId)) issues.slotId = "Saat aralığı seçin.";
  if (!clean(b.city)) issues.city = "Şehir girin.";
  if (!clean(b.district)) issues.district = "İlçe girin.";
  if (clean(b.address, 1000).length < 10) issues.address = "Açık adresinizi girin.";
  if (!isValidTrPhone(b.phone ?? "")) issues.phone = "Geçerli bir cep telefonu girin.";
  if (!b.kvkkConsent) issues.kvkk = "KVKK aydınlatma metnini onaylamalısınız.";
  if (Object.keys(issues).length) return fail("Eksik bilgiler var.", 422, { issues });

  const { prices, published, error } = await loadPricing();
  if (error) return fail(error, 503);
  const quote = calculateQuote(b.quote, prices, published);
  if (quote.issues.length) return fail("Hizmet bilgileri eksik.", 422, { issues: Object.fromEntries(quote.issues.map((i) => [i.field, i.message])) });

  const admin = supabaseAdmin();
  // Ödemesi 30 dk içinde yapılmayan kayıtlar düşer, saat başkalarına açılır
  await admin.rpc("expire_unpaid_bookings");
  const { data, error: e } = await admin.rpc("create_booking", {
    p_customer: user.id,
    p_category: b.quote.category,
    p_input: b.quote,
    p_lines: quote.lines,
    p_total: quote.total,
    p_published: published,
    p_day: b.day,
    p_slot: b.slotId,
    p_city: clean(b.city, 80),
    p_district: clean(b.district, 80),
    p_address: clean(b.address, 1000),
    p_phone: normalizePhone(b.phone),
    p_note: clean(b.note, 1000) || null,
  });
  if (e) {
    const code = Object.keys(ERRORS).find((k) => e.message.includes(k));
    return fail(code ? ERRORS[code] : "Rezervasyon oluşturulamadı.", code ? 409 : 500);
  }
  // Alan alan fotoğraf listesi (personel her alan için öncesi/sonrası yükler)
  await admin.from("bookings").update({ areas: jobAreas(b.quote) }).eq("id", data.id);
  return json({ booking: { id: data.id, code: data.code, total: data.total, deposit: Number(data.deposit_amount ?? 0), published }, paymentsEnabled: Boolean(process.env.PAYMENT_PROVIDER) }, 201);
}
