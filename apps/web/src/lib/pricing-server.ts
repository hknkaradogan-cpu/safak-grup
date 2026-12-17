import "server-only";
import { samplePriceTable, CATALOG, type PriceTable } from "@safak/pricing";
import { isConfigured, supabaseServer } from "./supabase/server";

export interface PricingState {
  prices: PriceTable;
  published: boolean;
  zones: { code: string; label: string }[];
  /** Veritabanına bağlanılamadıysa açıklama */
  error?: string;
}

/** Güncel tarifeyi veritabanından okur. Yönetici fiyatı değiştirince web ve mobil aynı anda güncellenir. */
export async function loadPricing(): Promise<PricingState> {
  if (!isConfigured) {
    // Yalnızca geliştirme ortamında: örnek fiyatlarla önizleme (her zaman "tahmini" etiketli)
    if (process.env.NODE_ENV !== "production") {
      const zones = CATALOG.filter((c) => c.key.startsWith("transport.zone.")).map((c) => ({ code: c.key.slice(15), label: c.label }));
      return { prices: samplePriceTable(), published: false, zones, error: "Geliştirme modu: veritabanı bağlı değil, ÖRNEK fiyatlar gösteriliyor." };
    }
    return { prices: {}, published: false, zones: [], error: "Veritabanı bağlantısı yapılandırılmadı (.env)." };
  }
  const sb = await supabaseServer();
  const [{ data: items, error }, { data: setting }] = await Promise.all([
    sb.from("price_items").select("key, label, amount"),
    sb.from("settings").select("value").eq("key", "pricing_published").maybeSingle(),
  ]);
  if (error) return { prices: {}, published: false, zones: [], error: error.message };
  const prices: PriceTable = {};
  const zones: { code: string; label: string }[] = [];
  for (const it of items ?? []) {
    prices[it.key] = Number(it.amount);
    if (it.key.startsWith("transport.zone.")) zones.push({ code: it.key.slice(15), label: it.label });
  }
  return { prices, published: setting?.value === true, zones };
}

export async function loadCompany() {
  const empty = { name: "ŞAFAK GRUP", slogan: "Temiz Bir Yaşam, Daha Mutlu Yarınlar.", phone: "", whatsapp: "", email: "", address: "", city: "" };
  if (!isConfigured) return empty;
  try {
    const sb = await supabaseServer();
    const { data } = await sb.from("settings").select("value").eq("key", "company").maybeSingle();
    return { ...empty, ...(data?.value ?? {}) } as typeof empty;
  } catch {
    return empty;
  }
}
