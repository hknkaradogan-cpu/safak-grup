import { body, clean, fail, json, rateLimited } from "@/lib/api";
import { supabaseAdmin } from "@/lib/supabase/server";

export async function POST(req: Request) {
  if (rateLimited(req, 5)) return fail("Çok fazla deneme.", 429);
  const b = await body<{ name: string; phone?: string; email?: string; message: string; kvkkConsent: boolean }>(req);
  if (!b || !clean(b.name) || clean(b.message, 3000).length < 5) return fail("Ad ve mesaj zorunludur.", 422);
  if (!b.kvkkConsent) return fail("KVKK aydınlatma metnini onaylamalısınız.", 422);
  if (!clean(b.phone) && !clean(b.email)) return fail("Telefon veya e-posta girin.", 422);
  const { error } = await supabaseAdmin().from("contact_messages").insert({ name: clean(b.name, 120), phone: clean(b.phone, 30) || null, email: clean(b.email, 160) || null, message: clean(b.message, 3000) });
  if (error) return fail("Mesaj gönderilemedi.", 500);
  return json({ ok: true }, 201);
}
