"use client";
// Yönetici API çağrıları (web paneli çerezle, mobil uygulama Bearer token ile kimlik doğrular)
export async function adminFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, { ...init, headers: init.body instanceof FormData ? init.headers : { "content-type": "application/json", ...init.headers } });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error ?? "İşlem başarısız.");
  return d as T;
}
