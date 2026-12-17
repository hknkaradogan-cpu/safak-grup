// Web sunucusundaki ortak API (fiyat, müsaitlik, rezervasyon, personel talebi)
import type { PriceTable } from "@safak/pricing";
import type { ImageSourcePropType } from "react-native";
import { DemoError, demoApi } from "./demo";
import { DEFAULT_IMAGES } from "./images";
import { API_URL, DEMO, supabase } from "./supabase";

export class ApiError extends Error {
  constructor(message: string, public status: number, public issues?: Record<string, string>) { super(message); }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (DEMO) {
    try {
      return (await demoApi(path, init)) as T;
    } catch (e) {
      if (e instanceof DemoError) throw new ApiError(e.message, e.status, e.issues);
      throw e;
    }
  }
  if (!API_URL) throw new ApiError("Uygulama yapılandırılmadı (EXPO_PUBLIC_API_URL).", 0);
  const { data } = await supabase.auth.getSession();
  const isForm = typeof FormData !== "undefined" && init.body instanceof FormData;
  const headers: Record<string, string> = { ...(isForm ? {} : { "content-type": "application/json" }), ...(init.headers as Record<string, string>) };
  if (data.session) headers.authorization = `Bearer ${data.session.access_token}`;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers });
  } catch {
    throw new ApiError("İnternet bağlantınızı kontrol edin.", 0);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error ?? "Bir hata oluştu.", res.status, body.issues);
  return body as T;
}

export interface AppConfig {
  prices: PriceTable;
  published: boolean;
  zones: { code: string; label: string }[];
  company: Company;
  images: SiteImage[];
  demo?: boolean;
  paymentsEnabled: boolean;
  depositPercent?: number;
  error?: string;
}
export interface Company { name: string; slogan: string; phones: string[]; /** phones ile aynı sırada: numaranın kime ait olduğu */ phoneNames?: string[]; emails: string[]; whatsapp: string; address: string; city: string; playStoreUrl?: string; appStoreUrl?: string; shareUrl?: string; staffEmailDomain?: string; minAppVersion?: string; latestAppVersion?: string }
export interface SiteImage { id: string; slot: string; url: string; caption?: string }
/** Göreli adresleri (önizleme modu) tam adrese çevirir */
export const absUrl = (u: string) => (/^(https?|file|content|blob|data|ph):/.test(u) ? u : `${API_URL}${u}`);
/** Yüklenen fotoğraf, yoksa varsayılan illüstrasyon */
export const imageFor = (c: AppConfig | null, slot: string): ImageSourcePropType | undefined => {
  const u = c?.images?.filter((i) => i.slot === slot).at(-1)?.url;
  return u ? { uri: absUrl(u) } : DEFAULT_IMAGES[slot];
};
/** Yalnızca yönetici fotoğraf yüklediyse (varsayılanı yok) */
export const uploadedImage = (c: AppConfig | null, slot: string): ImageSourcePropType | undefined => {
  const u = c?.images?.filter((i) => i.slot === slot).at(-1)?.url;
  return u ? { uri: absUrl(u) } : undefined;
};
/** "1.2.0" < "1.10.0" karşılaştırması */
export function versionLess(a: string, b: string) {
  const pa = a.split(".").map(Number), pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) { if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) < (pb[i] ?? 0); }
  return false;
}

export const fetchConfig = () => api<AppConfig>("/api/config");

/** "Hakan Bey · 0546 779 10 41" (isim girilmişse) */
export const phoneLabel = (c: Company | null | undefined, i: number) => { const n = c?.phoneNames?.[i]?.trim(); const p = c?.phones?.[i] ?? ""; return n ? `${n} · ${p}` : p; };
