import { normalizePhone, quoteStaffHire, validateStaffRequest, type StaffRequestInput } from "@safak/pricing";
import { loadPricing } from "@/lib/pricing-server";
import { body, clean, fail, json, rateLimited } from "@/lib/api";
import { getRequestUser, supabaseAdmin } from "@/lib/supabase/server";

export async function POST(req: Request) {
  if (rateLimited(req, 5)) return fail("Çok fazla deneme. Lütfen biraz sonra tekrar deneyin.", 429);
  const r = await body<StaffRequestInput>(req);
  if (!r) return fail("Geçersiz istek");
  const issues = validateStaffRequest(r);
  if (issues.length) return fail("Eksik bilgiler var.", 422, { issues: Object.fromEntries(issues.map((i) => [i.field, i.message])) });
  const user = await getRequestUser(req);
  // Tam gün = 8 saat; elle girilen saatte 8'i aşan kısım ek mesai. Tutar sunucuda güncel fiyatlarla hesaplanır.
  const shift = r.shift === "manuel" ? "manuel" : "tam_gun";
  const dailyHours = shift === "tam_gun" ? 8 : r.dailyHours;
  const materials = (Array.isArray(r.materials) ? r.materials : []).map((m) => clean(String(m), 60)).filter(Boolean).slice(0, 30);
  const { prices } = await loadPricing();
  const est = quoteStaffHire({ positions: r.positions, durationValue: r.durationValue, durationUnit: r.durationUnit, dailyHours }, prices);
  const admin = supabaseAdmin();
  const { data, error } = await admin
    .from("staff_requests")
    .insert({
      customer_id: user?.id ?? null,
      company_name: clean(r.companyName, 160),
      contact_name: clean(r.contactName, 120),
      phone: normalizePhone(r.phone),
      email: clean(r.email, 160) || null,
      positions: r.positions.filter((p) => p.count > 0).map((p) => ({ position: p.position, count: Math.min(500, Math.floor(p.count)) })),
      city: clean(r.city, 80),
      district: clean(r.district, 80),
      start_date: r.startDate,
      duration_value: Math.floor(r.durationValue),
      duration_unit: r.durationUnit === "ay" ? "ay" : "gun",
      daily_hours: dailyHours,
      shift,
      overtime_hours: est.overtimeHours,
      materials,
      materials_note: clean(r.materialsNote, 1000) || null,
      estimate: est.missing.length ? null : est.total,
      accommodation: Boolean(r.accommodation),
      meals: Boolean(r.meals),
      note: clean(r.note, 2000) || null,
    })
    .select("id")
    .single();
  if (error) return fail("Talep kaydedilemedi.", 500);
  await admin.from("notifications_outbox").insert({ channel: "sms", recipient: normalizePhone(r.phone), template: "personel_talebi_alindi", payload: { company: r.companyName } });
  return json({ id: data.id }, 201);
}
