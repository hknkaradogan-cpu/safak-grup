import { fail, json } from "@/lib/api";
import { isConfigured, supabaseServer } from "@/lib/supabase/server";

export async function GET(req: Request) {
  const day = new URL(req.url).searchParams.get("gun") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return fail("Tarih biçimi YYYY-AA-GG olmalı");
  if (!isConfigured) return fail("Veritabanı yapılandırılmadı", 503);
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("slot_availability", { p_day: day });
  if (error) return fail(error.message, 500);
  return json({ day, slots: data });
}
