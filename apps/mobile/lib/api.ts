// Web sunucusundaki ortak API (fiyat, müsaitlik, rezervasyon, personel talebi)
import type { PriceTable } from "@safak/pricing";
import { API_URL, supabase } from "./supabase";

export class ApiError extends Error {
  constructor(message: string, public status: number, public issues?: Record<string, string>) { super(message); }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_URL) throw new ApiError("Uygulama yapılandırılmadı (EXPO_PUBLIC_API_URL).", 0);
  const { data } = await supabase.auth.getSession();
  const headers: Record<string, string> = { "content-type": "application/json", ...(init.headers as Record<string, string>) };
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
  company: { name: string; phone: string; whatsapp: string; email: string; address: string };
  paymentsEnabled: boolean;
  error?: string;
}
export const fetchConfig = () => api<AppConfig>("/api/config");
