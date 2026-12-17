import { isValidTrPhone, normalizePhone } from "@safak/pricing";
import { body, clean, fail, json, rateLimited } from "@/lib/api";
import { supabaseAdmin } from "@/lib/supabase/server";

export async function POST(req: Request) {
  if (rateLimited(req, 5)) return fail("Çok fazla deneme.", 429);
  const b = await body<{ fullName: string; phone: string; city?: string; position?: string; experience?: string; kvkkConsent: boolean }>(req);
  if (!b || !clean(b.fullName)) return fail("Ad soyad zorunludur.", 422);
  if (!isValidTrPhone(b.phone ?? "")) return fail("Geçerli bir cep telefonu girin.", 422);
  if (!b.kvkkConsent) return fail("KVKK aydınlatma metnini onaylamalısınız.", 422);
  const { error } = await supabaseAdmin().from("job_applications").insert({
    full_name: clean(b.fullName, 120), phone: normalizePhone(b.phone), city: clean(b.city, 80) || null, position: clean(b.position, 80) || null, experience: clean(b.experience, 2000) || null,
  });
  if (error) return fail("Başvuru kaydedilemedi.", 500);
  return json({ ok: true }, 201);
}
