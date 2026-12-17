// ÖNİZLEME SÜRÜMÜ: sunucu olmadan bütün uygulamayı denemek için cihaz içi veri.
// Veriler yalnızca bu telefonda (AsyncStorage) tutulur. Gerçek sürümde web API ve Supabase kullanılır.
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  CATALOG, calculateQuote, isValidTrPhone, normalizePhone, validateStaffRequest,
  type PriceLine, type QuoteInput, type StaffRequestInput,
} from "@safak/pricing";

export const DEMO_STAFF = { id: "demo-personel", full_name: "Ayşe K. (örnek personel)" };
export type Role = "musteri" | "personel" | "ekip_sefi" | "yonetici";

export interface DemoBooking {
  id: string; code: string; category: string; input: QuoteInput; price_lines: PriceLine[]; total: number; price_published: boolean;
  day: string; slot_id: number; slot_label: string; city: string; district: string; address: string; phone: string; note: string | null;
  status: string; created_at: string; events: { status: string; created_at: string }[]; photos: { kind: string; uri: string }[]; assigned: string[];
}
interface State {
  v: 1;
  prices: { key: string; grp: string; label: string; unit: string; amount: number; sort: number }[];
  published: boolean;
  company: { name: string; slogan: string; phones: string[]; emails: string[]; whatsapp: string; address: string; city: string };
  images: { id: string; slot: string; url: string }[];
  bookings: DemoBooking[];
  staffRequests: (StaffRequestInput & { id: string; created_at: string; status: string })[];
  leaves: { id: string; start_date: string; end_date: string; reason: string | null; status: string }[];
  user: { role: Role; full_name: string; phone: string } | null;
}

const KEY = "safak.onizleme.v1";
const SLOTS = [{ id: 1, label: "08:00 – 12:00", capacity: 2 }, { id: 2, label: "12:00 – 16:00", capacity: 2 }, { id: 3, label: "16:00 – 20:00", capacity: 1 }];

function fresh(): State {
  return {
    v: 1,
    prices: CATALOG.map((c, i) => ({ key: c.key, grp: c.group, label: c.label, unit: c.unit, amount: c.sample, sort: i })),
    published: false,
    company: { name: "ŞAFAK GRUP", slogan: "Temiz Bir Yaşam, Daha Mutlu Yarınlar.", phones: [], emails: [], whatsapp: "", address: "", city: "" },
    images: [],
    bookings: [],
    staffRequests: [],
    leaves: [],
    user: null,
  };
}

let state: State | null = null;
async function st(): Promise<State> {
  if (state) return state;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    state = raw ? { ...fresh(), ...JSON.parse(raw) } : fresh();
  } catch {
    state = fresh();
  }
  return state!;
}
async function save() {
  try { await AsyncStorage.setItem(KEY, JSON.stringify(state)); } catch { /* depolama dolu olabilir */ }
}
export async function resetDemo() { state = fresh(); await save(); }

const id = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const now = () => new Date().toISOString();
const todayStr = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });
class DemoError extends Error { constructor(m: string, public status = 400, public issues?: Record<string, string>) { super(m); } }
export { DemoError };

function priceTable(s: State) { return Object.fromEntries(s.prices.map((p) => [p.key, p.amount])); }

/** Tarayıcıda geçici blob: adresini kalıcı veri adresine çevirir (sayfa yenilenince kaybolmasın) */
export async function persistUri(uri: string): Promise<string> {
  if (!uri.startsWith("blob:")) return uri;
  const blob = await (await fetch(uri)).blob();
  return await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(blob); });
}

// ------------------------------------------------------------- kullanıcı
export async function demoUser() { return (await st()).user; }
export async function demoSignIn(role: Role) {
  const s = await st();
  s.user = { role, full_name: role === "yonetici" ? "Yönetici (önizleme)" : role === "personel" ? DEMO_STAFF.full_name : "Müşteri (önizleme)", phone: role === "musteri" ? "05320000000" : "" };
  await save();
  return s.user;
}
export async function demoSignOut() { const s = await st(); s.user = null; await save(); }

// ------------------------------------------------------------- API taklidi (web API ile aynı yollar)
export async function demoApi(path: string, init: RequestInit = {}): Promise<unknown> {
  const s = await st();
  const method = (init.method ?? "GET").toUpperCase();
  const url = new URL(path, "http://onizleme");
  const body = typeof init.body === "string" ? JSON.parse(init.body) : init.body;
  await new Promise((r) => setTimeout(r, 180)); // gerçekçi küçük gecikme

  switch (`${method} ${url.pathname}`) {
    case "GET /api/config": {
      const zones = s.prices.filter((p) => p.key.startsWith("transport.zone.")).map((p) => ({ code: p.key.slice(15), label: p.label }));
      return { prices: priceTable(s), published: s.published, zones, company: s.company, images: s.images, demo: true, paymentsEnabled: false };
    }
    case "GET /api/availability": {
      const day = url.searchParams.get("gun") ?? "";
      const dow = new Date(`${day}T12:00:00`).getDay(); // 0 = pazar
      return {
        day,
        slots: SLOTS.map((sl) => {
          const booked = s.bookings.filter((b) => b.day === day && b.slot_id === sl.id && b.status !== "iptal").length;
          return { slot_id: sl.id, label: sl.label, capacity: sl.capacity, booked, available: day > todayStr() && dow !== 0 && booked < sl.capacity };
        }),
      };
    }
    case "POST /api/bookings": {
      if (!s.user) throw new DemoError("Randevu için giriş yapmalısınız.", 401);
      const b = body as { quote: QuoteInput; day: string; slotId: number; city: string; district: string; address: string; phone: string; note?: string; kvkkConsent: boolean };
      const issues: Record<string, string> = {};
      if (!isValidTrPhone(b.phone ?? "")) issues.phone = "Geçerli bir cep telefonu girin.";
      if (Object.keys(issues).length) throw new DemoError("Eksik bilgiler var.", 422, issues);
      const slot = SLOTS.find((x) => x.id === b.slotId);
      const taken = s.bookings.filter((x) => x.day === b.day && x.slot_id === b.slotId && x.status !== "iptal").length;
      if (!slot || taken >= slot.capacity) throw new DemoError("Seçtiğiniz saat az önce doldu. Lütfen başka bir saat seçin.", 409);
      const q = calculateQuote(b.quote, priceTable(s), s.published);
      const booking: DemoBooking = {
        id: id(), code: Math.random().toString(36).slice(2, 10).toUpperCase(), category: b.quote.category, input: b.quote, price_lines: q.lines, total: q.total, price_published: s.published,
        day: b.day, slot_id: b.slotId, slot_label: slot.label, city: b.city, district: b.district, address: b.address, phone: normalizePhone(b.phone), note: b.note || null,
        status: "beklemede", created_at: now(), events: [{ status: "beklemede", created_at: now() }], photos: [], assigned: [],
      };
      s.bookings.unshift(booking); await save();
      return { booking: { id: booking.id, code: booking.code, total: booking.total, published: s.published }, paymentsEnabled: false };
    }
    case "POST /api/staff-requests": {
      const r = body as StaffRequestInput;
      const issues = validateStaffRequest(r);
      if (issues.length) throw new DemoError("Eksik bilgiler var.", 422, Object.fromEntries(issues.map((i) => [i.field, i.message])));
      s.staffRequests.unshift({ ...r, id: id(), created_at: now(), status: "yeni" }); await save();
      return { id: s.staffRequests[0].id };
    }
    case "GET /api/admin/prices": return { rows: s.prices, published: s.published };
    case "PUT /api/admin/prices": {
      const changes = (body as { changes: { key: string; amount: number }[] }).changes;
      let n = 0;
      for (const c of changes) { const p = s.prices.find((x) => x.key === c.key); if (p && c.amount >= 0) { p.amount = c.amount; n++; } }
      await save(); return { updated: n, rows: s.prices, published: s.published };
    }
    case "POST /api/admin/publish": s.published = Boolean((body as { published: boolean }).published); await save(); return { published: s.published };
    case "GET /api/admin/company": return s.company;
    case "PUT /api/admin/company": {
      const c = body as State["company"];
      s.company = { ...s.company, ...c, phones: (c.phones ?? []).filter(Boolean), emails: (c.emails ?? []).filter(Boolean) }; await save(); return s.company;
    }
    case "GET /api/admin/images": return { slots: IMAGE_SLOTS, images: s.images };
    case "POST /api/admin/images": {
      const fd = init.body as FormData;
      const slot = String(fd.get("slot"));
      const uri = await persistUri(String(fd.get("uri") ?? ""));
      if (!uri) throw new DemoError("Fotoğraf seçin.", 422);
      if (slot !== "galeri") s.images = s.images.filter((i) => i.slot !== slot);
      s.images.push({ id: id(), slot, url: uri }); await save();
      return { images: s.images };
    }
    case "DELETE /api/admin/images": s.images = s.images.filter((i) => i.id !== url.searchParams.get("id")); await save(); return { images: s.images };
  }
  throw new DemoError(`Önizlemede desteklenmiyor: ${method} ${url.pathname}`, 404);
}

export const IMAGE_SLOTS = [
  { slot: "hero", label: "Ana sayfa büyük görsel" }, { slot: "ev-daire-temizligi", label: "Ev ve Daire Temizliği" },
  { slot: "otel-temizligi", label: "Otel Temizliği" }, { slot: "insaat-sonrasi-temizlik", label: "İnşaat Sonrası Temizlik" },
  { slot: "rezidans-site-temizligi", label: "Rezidans ve Site" }, { slot: "ofis-kurumsal-temizlik", label: "Ofis ve Kurumsal" },
  { slot: "ozel-temizlik-hizmetleri", label: "Özel Temizlik" }, { slot: "personel", label: "Personel Kiralama" }, { slot: "galeri", label: "Galeri / Referans fotoğrafları" },
];

// ------------------------------------------------------------- rezervasyon işlemleri (Supabase yerine)
export async function demoBookings() { return (await st()).bookings; }
export async function demoStaffRequests() { return (await st()).staffRequests; }
export async function demoLeaves() { return (await st()).leaves; }

async function setStatus(bid: string, status: string) {
  const s = await st();
  const b = s.bookings.find((x) => x.id === bid);
  if (!b) throw new DemoError("Kayıt bulunamadı", 404);
  b.status = status; b.events.push({ status, created_at: now() }); await save();
}
export async function demoCancel(bid: string) {
  const b = (await st()).bookings.find((x) => x.id === bid);
  if (!b || !["beklemede", "onaylandi"].includes(b.status)) throw new DemoError("İptal edilemez");
  await setStatus(bid, "iptal");
}
export async function demoApprove(bid: string) {
  const s = await st(); const b = s.bookings.find((x) => x.id === bid)!;
  if (!b.assigned.length) b.assigned.push(DEMO_STAFF.id);
  await setStatus(bid, "onaylandi");
}
export async function demoSetTotal(bid: string, total: number) {
  const s = await st(); const b = s.bookings.find((x) => x.id === bid)!; b.total = total; b.price_published = true; await save();
}
export async function demoStaffStatus(bid: string, status: "basladi" | "tamamlandi") {
  const b = (await st()).bookings.find((x) => x.id === bid)!;
  if (status === "basladi" && b.status !== "onaylandi") throw new DemoError("İş önce onaylanmalı");
  if (status === "tamamlandi" && b.status !== "basladi") throw new DemoError("İş başlamadan tamamlanamaz");
  await setStatus(bid, status);
}
export async function demoAddPhoto(bid: string, kind: "once" | "sonra", uri: string) {
  const s = await st(); s.bookings.find((x) => x.id === bid)!.photos.push({ kind, uri: await persistUri(uri) }); await save();
}
export async function demoLeave(start: string, end: string, reason: string | null) {
  const s = await st(); s.leaves.unshift({ id: id(), start_date: start, end_date: end, reason, status: "beklemede" }); await save();
}
export async function demoSetRequestStatus(rid: string, status: string) {
  const s = await st(); const r = s.staffRequests.find((x) => x.id === rid); if (r) r.status = status; await save();
}
