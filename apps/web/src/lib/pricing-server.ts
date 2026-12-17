import "server-only";
import type { PriceTable } from "@safak/pricing";
import { isConfigured, supabaseServer } from "./supabase/server";
import { DEMO, readCompany, readImages, readPrices, type Company, type SiteImage } from "./admin-store";

export interface PricingState {
  prices: PriceTable;
  published: boolean;
  zones: { code: string; label: string }[];
  /** Veritabanına bağlanılamadıysa veya önizleme modundaysa açıklama */
  error?: string;
}

function toState(rows: { key: string; label: string; amount: number }[], published: boolean): PricingState {
  const prices: PriceTable = {};
  const zones: { code: string; label: string }[] = [];
  for (const it of rows) {
    prices[it.key] = Number(it.amount);
    if (it.key.startsWith("transport.zone.")) zones.push({ code: it.key.slice(15), label: it.label });
  }
  return { prices, published, zones };
}

/** Güncel tarifeyi okur. Yönetici fiyatı değiştirince web ve mobil aynı anda güncellenir. */
export async function loadPricing(): Promise<PricingState> {
  if (DEMO) {
    const { rows, published } = await readPrices();
    return { ...toState(rows, published), error: "Önizleme modu: veritabanı bağlı değil, ÖRNEK fiyatlar gösteriliyor." };
  }
  if (!isConfigured) return { prices: {}, published: false, zones: [], error: "Veritabanı bağlantısı yapılandırılmadı (.env)." };
  const sb = await supabaseServer();
  const [{ data: items, error }, { data: setting }] = await Promise.all([
    sb.from("price_items").select("key, label, amount"),
    sb.from("settings").select("value").eq("key", "pricing_published").maybeSingle(),
  ]);
  if (error) return { prices: {}, published: false, zones: [], error: error.message };
  return toState((items ?? []).map((i) => ({ ...i, amount: Number(i.amount) })), setting?.value === true);
}

export async function loadCompany(): Promise<Company> {
  try {
    return await readCompany();
  } catch {
    return { name: "ŞAFAK GRUP", slogan: "Temiz Bir Yaşam, Daha Mutlu Yarınlar.", phones: [], emails: [], whatsapp: "", address: "", city: "" };
  }
}

export async function loadImages(): Promise<SiteImage[]> {
  try {
    return await readImages();
  } catch {
    return [];
  }
}

const DEFAULTS: Record<string, string> = {
  hero: "/images/hero.jpg", "ev-daire-temizligi": "/images/ev.jpg", "otel-temizligi": "/images/otel.jpg", "insaat-sonrasi-temizlik": "/images/insaat.jpg",
  "rezidans-site-temizligi": "/images/rezidans.jpg", "ofis-kurumsal-temizlik": "/images/ofis.jpg", "ozel-temizlik-hizmetleri": "/images/ozel.jpg", personel: "/images/personel.jpg",
};
/** Yüklenen fotoğraf; yoksa hazır illüstrasyon */
export const imageFor = (images: SiteImage[], slot: string) => images.filter((i) => i.slot === slot).at(-1)?.url ?? DEFAULTS[slot];
