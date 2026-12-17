// Yönetici personel hesabı açar: e-posta + geçici şifre. Personel kayıt olmadan bu bilgilerle giriş yapar.
import { isValidTrPhone, normalizePhone } from "@safak/pricing";
import { body, fail, json } from "@/lib/api";
import { requireAdmin } from "@/lib/admin-store";
import { supabaseAdmin } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const a = await requireAdmin(req);
  if (!a.ok) return fail(a.error, a.status);
  const f = await body<{ full_name: string; phone: string; email: string; password: string }>(req);
  const email = String(f?.email ?? "").trim().toLowerCase();
  if (!f || String(f.full_name ?? "").trim().length < 3) return fail("Ad soyad girin.", 422);
  if (!isValidTrPhone(String(f.phone ?? ""))) return fail("Geçerli bir cep telefonu girin.", 422);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Geçerli bir e-posta girin.", 422);
  if (String(f.password ?? "").length < 8) return fail("Geçici şifre en az 8 karakter olmalı.", 422);
  const sb = supabaseAdmin();
  const { data, error } = await sb.auth.admin.createUser({
    email, password: f.password, email_confirm: true,
    user_metadata: { full_name: f.full_name.trim(), phone: normalizePhone(f.phone), must_change_password: true },
  });
  if (error || !data.user) return fail(error?.message?.includes("already") ? "Bu e-posta kullanılıyor." : (error?.message ?? "Hesap açılamadı."), 422);
  const { error: e2 } = await sb.from("profiles").update({ role: "personel", full_name: f.full_name.trim(), phone: normalizePhone(f.phone) }).eq("id", data.user.id);
  if (e2) return fail(e2.message, 500);
  return json({ id: data.user.id }, 201);
}
