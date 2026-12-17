import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON);

/** Oturumdaki kullanıcı adına çalışan istemci (RLS geçerli). */
export async function supabaseServer(): Promise<SupabaseClient> {
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server Component içinde çerez yazılamaz; proxy.ts oturumu yeniler.
        }
      },
    },
  });
}

/** Yalnızca sunucuda: RLS'i atlayan yönetici istemcisi. Sadece doğrulanmış işlemler için kullanın. */
export function supabaseAdmin(): SupabaseClient {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY tanımlı değil");
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/**
 * API isteğini yapan kullanıcıyı bulur.
 * Web: çerezdeki oturum. Mobil uygulama: "Authorization: Bearer <access_token>".
 */
export async function getRequestUser(req: Request): Promise<User | null> {
  if (!isConfigured) return null;
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) {
    const c = createClient(SUPABASE_URL, SUPABASE_ANON, { auth: { persistSession: false } });
    const { data } = await c.auth.getUser(auth.slice(7));
    return data.user ?? null;
  }
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  return data.user ?? null;
}

export async function getProfile() {
  if (!isConfigured) return null;
  const sb = await supabaseServer();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return null;
  const { data } = await sb.from("profiles").select("id, role, full_name, phone").eq("id", u.user.id).single();
  return data as { id: string; role: "musteri" | "personel" | "ekip_sefi" | "yonetici"; full_name: string | null; phone: string | null } | null;
}
