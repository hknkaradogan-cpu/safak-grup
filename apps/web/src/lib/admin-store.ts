import "server-only";
// Yönetici verisi (fiyatlar, şirket bilgileri, site fotoğrafları) için tek erişim noktası.
// Web paneli ve mobil uygulamadaki yönetici ekranı aynı API'yi (/api/admin/*) kullanır.
//
// ÖNİZLEME MODU: Supabase bağlı değilken ve yalnızca geliştirme ortamında (npm run dev) veriler
// bellekte tutulur. Üretimde (Vercel) bu mod ÇALIŞMAZ; gerçek veritabanı zorunludur.
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { CATALOG } from "@safak/pricing";
import { getRequestUser, isConfigured, supabaseAdmin } from "./supabase/server";

export const DEMO = !isConfigured && process.env.NODE_ENV !== "production";

export interface PriceRow { key: string; grp: string; label: string; unit: string; amount: number; sort: number }
export interface Company {
  name: string; slogan: string; phones: string[]; phoneNames: string[]; emails: string[]; whatsapp: string; address: string; city: string;
  /** Mağaza bağlantıları: boşsa sitede "Yakında" görünür */
  playStoreUrl: string; appStoreUrl: string; shareUrl: string; staffEmailDomain: string;
  /** Bu sürümden eski uygulamalar açılışta güncelleme ister (zorunlu güncelleme) */
  minAppVersion: string; latestAppVersion: string;
}
export interface SiteImage { id: string; slot: string; url: string; caption?: string; path?: string }
/** Belgelerimiz: ruhsat, iş yeri açma belgesi, sigorta, sertifika (herkese açık) */
export interface SiteDocument { id: string; title: string; url: string; kind: "image" | "pdf"; path?: string; created_at: string }

export const IMAGE_SLOTS: { slot: string; label: string }[] = [
  { slot: "arka-plan", label: "Arka plan (ana sayfa üst bölüm)" },
  { slot: "hero", label: "Ana sayfa büyük görsel" },
  { slot: "ev-daire-temizligi", label: "Ev ve Daire Temizliği" },
  { slot: "otel-temizligi", label: "Otel Temizliği" },
  { slot: "insaat-sonrasi-temizlik", label: "İnşaat Sonrası Temizlik" },
  { slot: "rezidans-site-temizligi", label: "Rezidans ve Site" },
  { slot: "ofis-kurumsal-temizlik", label: "Ofis ve Kurumsal" },
  { slot: "ozel-temizlik-hizmetleri", label: "Özel Temizlik" },
  { slot: "kampanya", label: "Kampanya / duyuru bannerları (ana sayfada kayar)" },
  { slot: "yardimci", label: "Saatlik – Günlük Yardımcı" },
  { slot: "detayli-temizlik", label: "Detaylı Temizlik" },
  { slot: "zemin-cilalama", label: "Zemin Cilalama" },
  { slot: "hali-yikama", label: "Halı Yıkama" },
  { slot: "koltuk-yikama", label: "Koltuk Yıkama" },
  { slot: "perde-yikama", label: "Perde Yıkama" },
  { slot: "personel", label: "Personel Kiralama" },
  { slot: "galeri", label: "Galeri / Referans fotoğrafları" },
];

export const EMPTY_COMPANY: Company = { name: "MAY ŞAFAK GRUP", slogan: "Temizlikte Güven, Hizmette Kalite", phones: [], phoneNames: [], emails: [], whatsapp: "", address: "", city: "", playStoreUrl: "", appStoreUrl: "", shareUrl: "", staffEmailDomain: "maysafak.com", minAppVersion: "1.0.0", latestAppVersion: "1.0.0" };

const ver = (v: unknown, d: string) => (typeof v === "string" && /^\d+\.\d+\.\d+$/.test(v.trim()) ? v.trim() : d);
/** Yalnızca resmi mağaza adreslerine izin ver */
function safeUrl(v: unknown, hosts: string[]): string {
  if (typeof v !== "string" || !v.trim()) return "";
  try { const u = new URL(v.trim()); return u.protocol === "https:" && hosts.includes(u.hostname) ? u.toString() : ""; } catch { return ""; }
}

/** Eski biçimi ({phone, email}) yeni biçime ({phones[], emails[]}) çevirir */
export function normalizeCompany(v: Record<string, unknown> | null | undefined): Company {
  const o = (v ?? {}) as Record<string, unknown>;
  const list = (a: unknown, single: unknown) =>
    (Array.isArray(a) ? a : typeof single === "string" && single ? [single] : []).map(String).map((x) => x.trim()).filter(Boolean).slice(0, 6);
  return {
    name: String(o.name ?? EMPTY_COMPANY.name),
    slogan: String(o.slogan ?? EMPTY_COMPANY.slogan),
    phones: list(o.phones, o.phone),
    phoneNames: list(o.phones, o.phone).map((_, i) => String((Array.isArray(o.phoneNames) ? o.phoneNames[i] : "") ?? "").trim().slice(0, 60)),
    emails: list(o.emails, o.email),
    whatsapp: String(o.whatsapp ?? ""),
    address: String(o.address ?? ""),
    city: String(o.city ?? ""),
    playStoreUrl: safeUrl(o.playStoreUrl, ["play.google.com"]),
    appStoreUrl: safeUrl(o.appStoreUrl, ["apps.apple.com"]),
    staffEmailDomain: (() => { const d = String(o.staffEmailDomain ?? "").trim().toLowerCase().replace(/^@/, ""); return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) ? d : "maysafak.com"; })(),
    shareUrl: (() => { try { const u = new URL(String(o.shareUrl ?? "").trim()); return u.protocol === "https:" ? u.toString() : ""; } catch { return ""; } })(),
    minAppVersion: ver(o.minAppVersion, "1.0.0"),
    latestAppVersion: ver(o.latestAppVersion, "1.0.0"),
  };
}

// ------------------------------------------------------------------ Önizleme (bellek)
const g = globalThis as unknown as { __safakDemo?: { prices: PriceRow[]; published: boolean; company: Company; images: SiteImage[] } };
function demo() {
  g.__safakDemo ??= {
    prices: CATALOG.map((c, i) => ({ key: c.key, grp: c.group, label: c.label, unit: c.unit, amount: c.sample, sort: i })),
    published: false,
    company: { ...EMPTY_COMPANY },
    images: [],
  };
  return g.__safakDemo;
}

// ------------------------------------------------------------------ Okuma (herkese açık)
export async function readPrices(): Promise<{ rows: PriceRow[]; published: boolean }> {
  if (DEMO) return { rows: demo().prices, published: demo().published };
  const sb = supabaseAdmin();
  const [{ data, error }, { data: s }] = await Promise.all([
    sb.from("price_items").select("key, grp, label, unit, amount, sort").order("sort"),
    sb.from("settings").select("value").eq("key", "pricing_published").maybeSingle(),
  ]);
  if (error) throw new Error(error.message);
  return { rows: (data ?? []).map((r) => ({ ...r, amount: Number(r.amount) })), published: s?.value === true };
}

export async function readCompany(): Promise<Company> {
  if (DEMO) return demo().company;
  if (!isConfigured) return EMPTY_COMPANY;
  const { data } = await supabaseAdmin().from("settings").select("value").eq("key", "company").maybeSingle();
  return normalizeCompany(data?.value);
}

export async function readImages(): Promise<SiteImage[]> {
  if (DEMO) return demo().images;
  if (!isConfigured) return [];
  const { data } = await supabaseAdmin().from("settings").select("value").eq("key", "images").maybeSingle();
  return Array.isArray(data?.value) ? (data!.value as SiteImage[]) : [];
}

// ------------------------------------------------------------------ Yetki
/** İsteği yapan yönetici mi? Önizleme modunda her zaman evet (yalnızca yerel geliştirme). */
export async function requireAdmin(req: Request): Promise<{ ok: true; userId: string | null } | { ok: false; status: number; error: string }> {
  if (DEMO) return { ok: true, userId: null };
  if (!isConfigured) return { ok: false, status: 503, error: "Veritabanı yapılandırılmadı." };
  const user = await getRequestUser(req);
  if (!user) return { ok: false, status: 401, error: "Giriş yapmalısınız." };
  const { data } = await supabaseAdmin().from("profiles").select("role").eq("id", user.id).single();
  if (data?.role !== "yonetici") return { ok: false, status: 403, error: "Bu işlem için yönetici yetkisi gerekir." };
  return { ok: true, userId: user.id };
}

// ------------------------------------------------------------------ Yazma (yalnızca yönetici)
export async function updatePrices(changes: { key: string; amount: number }[], userId: string | null) {
  const valid = changes.filter((c) => typeof c.key === "string" && Number.isFinite(c.amount) && c.amount >= 0 && c.amount < 10_000_000);
  if (DEMO) {
    for (const c of valid) { const r = demo().prices.find((p) => p.key === c.key); if (r) r.amount = c.amount; }
    return valid.length;
  }
  const sb = supabaseAdmin();
  for (const c of valid) {
    const { data: old } = await sb.from("price_items").select("amount").eq("key", c.key).single();
    const { error } = await sb.from("price_items").update({ amount: c.amount, updated_by: userId }).eq("key", c.key);
    if (error) throw new Error(`${c.key}: ${error.message}`);
    // service_role ile auth.uid() boş olduğundan geçmişi burada da yazarız
    await sb.from("price_history").insert({ key: c.key, old_amount: old?.amount ?? null, new_amount: c.amount, changed_by: userId });
  }
  return valid.length;
}

export async function addPriceItem(row: { key: string; grp: string; label: string; unit: string; amount: number }) {
  if (!/^[a-z0-9_.+]+$/.test(row.key)) throw new Error("Geçersiz anahtar");
  if (DEMO) { demo().prices.push({ ...row, sort: 500 }); return; }
  const { error } = await supabaseAdmin().from("price_items").insert({ ...row, sort: 500 });
  if (error) throw new Error(error.message);
}

export async function setPublished(v: boolean) {
  if (DEMO) { demo().published = v; return; }
  const { error } = await supabaseAdmin().from("settings").upsert({ key: "pricing_published", value: v, is_public: true });
  if (error) throw new Error(error.message);
}

export async function saveCompany(c: Company) {
  const clean = normalizeCompany(c as unknown as Record<string, unknown>);
  if (DEMO) { demo().company = clean; return clean; }
  const { error } = await supabaseAdmin().from("settings").upsert({ key: "company", value: clean, is_public: true });
  if (error) throw new Error(error.message);
  return clean;
}

const ALLOWED = new Map([["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"]]);
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export async function uploadImage(slot: string, file: File, caption?: string): Promise<SiteImage> {
  if (!IMAGE_SLOTS.some((s) => s.slot === slot)) throw new Error("Geçersiz görsel alanı");
  const ext = ALLOWED.get(file.type);
  if (!ext) throw new Error("Yalnızca JPG, PNG veya WEBP yükleyebilirsiniz.");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("Dosya en fazla 8 MB olabilir.");
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const name = `${slot}/${id}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  let img: SiteImage;
  if (DEMO) {
    const dir = path.join(process.cwd(), "public", "demo-uploads", slot);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, `${id}.${ext}`), bytes);
    img = { id, slot, url: `/demo-uploads/${name}`, caption, path: name };
  } else {
    const sb = supabaseAdmin();
    const up = await sb.storage.from("site-gorselleri").upload(name, bytes, { contentType: file.type, upsert: false });
    if (up.error) throw new Error(up.error.message);
    img = { id, slot, url: sb.storage.from("site-gorselleri").getPublicUrl(name).data.publicUrl, caption, path: name };
  }
  // Galeri dışındaki alanlarda tek fotoğraf tutulur (yenisi eskisinin yerine geçer)
  const list = await readImages();
  const replaced = slot === "galeri" ? [] : list.filter((i) => i.slot === slot);
  const next = [...list.filter((i) => !replaced.includes(i)), img];
  await writeImages(next);
  for (const r of replaced) await removeFile(r);
  return img;
}

export async function deleteImage(id: string) {
  const list = await readImages();
  const img = list.find((i) => i.id === id);
  if (!img) return;
  await writeImages(list.filter((i) => i.id !== id));
  await removeFile(img);
}

async function writeImages(list: SiteImage[]) {
  if (DEMO) { demo().images = list; return; }
  const { error } = await supabaseAdmin().from("settings").upsert({ key: "images", value: list, is_public: true });
  if (error) throw new Error(error.message);
}

async function removeFile(img: SiteImage) {
  if (!img.path) return;
  if (DEMO) { await unlink(path.join(process.cwd(), "public", "demo-uploads", img.path)).catch(() => {}); return; }
  await supabaseAdmin().storage.from("site-gorselleri").remove([img.path]);
}

// ------------------------------------------------------------------ Belgelerimiz
const DOC_TYPES = new Map([["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"], ["application/pdf", "pdf"]]);
const gd = globalThis as unknown as { __safakDocs?: SiteDocument[] };

export async function readDocuments(): Promise<SiteDocument[]> {
  if (DEMO) return (gd.__safakDocs ??= []);
  if (!isConfigured) return [];
  const { data } = await supabaseAdmin().from("settings").select("value").eq("key", "documents").maybeSingle();
  return Array.isArray(data?.value) ? (data!.value as SiteDocument[]) : [];
}
async function writeDocuments(list: SiteDocument[]) {
  if (DEMO) { gd.__safakDocs = list; return; }
  const { error } = await supabaseAdmin().from("settings").upsert({ key: "documents", value: list, is_public: true });
  if (error) throw new Error(error.message);
}
export async function uploadDocument(title: string, file: File): Promise<SiteDocument> {
  const ext = DOC_TYPES.get(file.type);
  if (!ext) throw new Error("JPG, PNG, WEBP veya PDF yükleyebilirsiniz.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Belge en fazla 10 MB olabilir.");
  const t = title.trim().slice(0, 120);
  if (t.length < 3) throw new Error("Belgeye bir başlık verin (ör. İş Yeri Açma ve Çalışma Ruhsatı).");
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const name = `belgeler/${id}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  let url: string;
  if (DEMO) {
    const dir = path.join(process.cwd(), "public", "demo-uploads", "belgeler");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, `${id}.${ext}`), bytes);
    url = `/demo-uploads/${name}`;
  } else {
    const sb = supabaseAdmin();
    const up = await sb.storage.from("site-gorselleri").upload(name, bytes, { contentType: file.type });
    if (up.error) throw new Error(up.error.message);
    url = sb.storage.from("site-gorselleri").getPublicUrl(name).data.publicUrl;
  }
  const doc: SiteDocument = { id, title: t, url, kind: ext === "pdf" ? "pdf" : "image", path: name, created_at: new Date().toISOString() };
  await writeDocuments([...(await readDocuments()), doc]);
  return doc;
}
export async function deleteDocument(id: string) {
  const list = await readDocuments();
  const d = list.find((x) => x.id === id);
  if (!d) return;
  await writeDocuments(list.filter((x) => x.id !== id));
  if (d.path) {
    if (DEMO) await unlink(path.join(process.cwd(), "public", "demo-uploads", d.path)).catch(() => {});
    else await supabaseAdmin().storage.from("site-gorselleri").remove([d.path]);
  }
}
