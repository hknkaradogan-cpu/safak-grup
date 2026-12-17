// Personel hesap talebi (şifresiz). Yönetici, Personeller ekranında görür ve hesabı açar.
import { isValidTrPhone, normalizePhone } from "@safak/pricing";
import { body, fail, json } from "@/lib/api";
import { supabaseAdmin } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const f = await body<{ full_name: string; phone: string; city?: string; district?: string; note?: string; kvkk: boolean }>(req);
  const issues: Record<string, string> = {};
  if (!f || String(f.full_name ?? "").trim().length < 3) issues.full_name = "Ad soyad girin.";
  if (!isValidTrPhone(String(f?.phone ?? ""))) issues.phone = "Geçerli bir cep telefonu girin.";
  if (!f?.kvkk) issues.kvkk = "KVKK aydınlatma metnini onaylayın.";
  if (Object.keys(issues).length) return json({ error: "Bilgileri kontrol edin.", issues }, 422);
  const sb = supabaseAdmin();
  const phone = normalizePhone(f!.phone);
  const { count } = await sb.from("staff_access_requests").select("id", { count: "exact", head: true }).eq("phone", phone).eq("status", "yeni");
  if ((count ?? 0) > 0) return fail("Bu telefonla bekleyen bir talebiniz var. Yönetici en kısa sürede dönecek.", 409);
  const { error } = await sb.from("staff_access_requests").insert({
    full_name: f!.full_name.trim().slice(0, 120), phone, city: f!.city?.trim().slice(0, 60) || null,
    district: f!.district?.trim().slice(0, 60) || null, note: f!.note?.trim().slice(0, 500) || null, kvkk_consent: true,
  });
  if (error) return fail("Talep kaydedilemedi.", 500);
  return json({ ok: true }, 201);
}
