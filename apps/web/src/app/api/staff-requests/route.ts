import { normalizePhone, validateStaffRequest, type StaffRequestInput } from "@safak/pricing";
import { body, clean, fail, json, rateLimited } from "@/lib/api";
import { getRequestUser, supabaseAdmin } from "@/lib/supabase/server";

export async function POST(req: Request) {
  if (rateLimited(req, 5)) return fail("Çok fazla deneme. Lütfen biraz sonra tekrar deneyin.", 429);
  const r = await body<StaffRequestInput>(req);
  if (!r) return fail("Geçersiz istek");
  const issues = validateStaffRequest(r);
  if (issues.length) return fail("Eksik bilgiler var.", 422, { issues: Object.fromEntries(issues.map((i) => [i.field, i.message])) });
  const user = await getRequestUser(req);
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
      daily_hours: r.dailyHours,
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
