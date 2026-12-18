// ÖNİZLEME SÜRÜMÜ: sunucu olmadan bütün uygulamayı denemek için cihaz içi veri.
// Veriler yalnızca bu telefonda (AsyncStorage) tutulur. Gerçek sürümde web API ve Supabase kullanılır.
// Ödemeler burada YALNIZCA SİMÜLE edilir: kart bilgisi istenmez, para hareketi olmaz.
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  CATALOG, calculateQuote, isValidTrPhone, jobAreas, quoteStaffHire, validateInsurance, type InsuranceInfo, normalizePhone, validateStaffRequest,
  type PriceLine, type QuoteInput, type StaffRequestInput,
} from "@safak/pricing";
import { sha256 } from "./sha256";

export type Role = "musteri" | "personel" | "ekip_sefi" | "yonetici";
export type PaymentState = "kapora_bekliyor" | "kapora_odendi" | "kalan_bekliyor" | "emanette" | "aktarildi" | "iade";

export interface Account {
  id: string; role: Role; full_name: string; phone: string; username?: string; pass: string; approved: boolean; created_at: string;
  /** Varsayılan şifreyle oluşturulan hesap: ilk girişte değiştirilmesi istenir */
  mustChange?: boolean;
  email?: string;
  city?: string; district?: string; address?: string;
  /** Uygulama içi bakiye (önizleme: simüle) */
  wallet?: number;
}
export type PayMethod = "kart" | "cuzdan";
export interface Payment { kind: "kapora" | "kalan" | "aktarim" | "iade" | "yukleme"; amount: number; at: string; method?: PayMethod }
export interface AccessRequest { id: string; full_name: string; phone: string; city: string; district: string; note: string; status: "yeni" | "hesap_acildi" | "reddedildi"; staff_id?: string; created_at: string }
export interface InsuranceRecord extends InsuranceInfo { consent_at: string; submitted_at: string; sgk_status: "gonderildi" | "giris_yapildi"; sgk_entry_date?: string }
export interface RoomMsg { id: string; room: string; sender_id: string; body: string; kind: "metin" | "gorusme"; created_at: string }
export interface ChatMsg { id: string; staff_id: string; sender_id: string; body: string; kind: "metin" | "gorusme"; created_at: string; read_at?: string }
export interface DemoDocument { id: string; title: string; url: string; kind: "image" | "pdf"; created_at: string }
export interface DemoBooking {
  id: string; code: string; customer_id: string; category: string; input: QuoteInput; price_lines: PriceLine[]; total: number; price_published: boolean;
  day: string; slot_id: number; slot_label: string; city: string; district: string; address: string; phone: string; note: string | null;
  status: string; created_at: string; events: { status: string; created_at: string }[]; photos: { kind: string; uri: string; area: string }[]; assigned: string[]; areas: string[];
  deposit_percent: number; deposit: number; paid: number; payment_state: PaymentState; payments: Payment[]; customer_approved_at: string | null;
}
interface State {
  v: 2;
  prices: { key: string; grp: string; label: string; unit: string; amount: number; sort: number }[];
  published: boolean;
  depositPercent: number;
  company: { name: string; slogan: string; phones: string[]; phoneNames?: string[]; emails: string[]; whatsapp: string; address: string; city: string; playStoreUrl: string; appStoreUrl: string; shareUrl?: string; staffEmailDomain?: string; minAppVersion: string; latestAppVersion: string };
  images: { id: string; slot: string; url: string }[];
  documents: DemoDocument[];
  chat: ChatMsg[];
  /** Ekip grubu ve personel arası özel mesajlar */
  rooms: RoomMsg[];
  roomReads: Record<string, string>;
  accessRequests: AccessRequest[];
  reviews: { id: string; booking_id: string; customer_id: string; rating: number; comment: string; approved: boolean; created_at: string }[];
  insurance: Record<string, InsuranceRecord>;
  /** cüzdan hareketleri */
  walletTx: { account: string; kind: string; amount: number; at: string; note: string }[];
  /** tam ön ödeme varsayılanına bir kez geçildi */
  fullPay?: boolean;
  bookings: DemoBooking[];
  staffRequests: (StaffRequestInput & { id: string; created_at: string; status: string; overtimeHours?: number; estimate?: number | null })[];
  leaves: { id: string; staff_id: string; start_date: string; end_date: string; reason: string | null; status: string }[];
  accounts: Account[];
  session: string | null;
}

const KEY = "safak.onizleme.v2";
/** Ödenmemiş kaydın saati tutma süresi */
export const HOLD_MS = 30 * 60 * 1000;
const SLOTS = [{ id: 1, label: "08:00 – 12:00", capacity: 2 }, { id: 2, label: "12:00 – 16:00", capacity: 2 }, { id: 3, label: "16:00 – 20:00", capacity: 1 }];
/** Önizleme için hazır hesaplar (ekranda gösterilir) */
export const DEMO_LOGINS = { yonetici: { username: "yonetici", password: "1234" }, personel: { phone: "05320000001", password: "1234" } };
const hash = (p: string) => sha256(`safak-onizleme:${p}`);

function fresh(): State {
  const now = new Date().toISOString();
  return {
    v: 2,
    prices: CATALOG.map((c, i) => ({ key: c.key, grp: c.group, label: c.label, unit: c.unit, amount: c.sample, sort: i })),
    published: false,
    depositPercent: 100,
    fullPay: true,
    documents: [],
    walletTx: [],
    chat: [],
    rooms: [],
    roomReads: {},
    accessRequests: [],
    reviews: [],
    insurance: {},
    company: { name: "MAY ŞAFAK GRUP", slogan: "Temizlikte Güven, Hizmette Kalite", phones: [], emails: [], whatsapp: "", address: "", city: "", playStoreUrl: "", appStoreUrl: "", shareUrl: "https://hknkaradogan-cpu.github.io/safak-grup/", minAppVersion: "1.0.0", latestAppVersion: "1.0.0" },
    images: [],
    bookings: [],
    staffRequests: [],
    leaves: [],
    accounts: [
      { id: "acc-yonetici", role: "yonetici", full_name: "Yönetici", phone: "", username: DEMO_LOGINS.yonetici.username, pass: hash(DEMO_LOGINS.yonetici.password), approved: true, created_at: now, mustChange: true },
      { id: "acc-personel-1", role: "personel", full_name: "Ayşe K. (örnek personel)", phone: DEMO_LOGINS.personel.phone, pass: hash(DEMO_LOGINS.personel.password), approved: true, created_at: now },
    ],
    session: null,
  };
}

let state: State | null = null;
/** fresh=true: depodan yeniden oku (başka pencerede / ekranda yapılan değişiklikleri al) */
async function st(fresh_ = false): Promise<State> {
  if (state && !fresh_) return state;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const f = fresh();
    state = raw ? { ...f, ...JSON.parse(raw) } : f;
    state!.company = { ...f.company, ...state!.company };
    // Eski kayıtları yeni yapıya taşı
    state!.chat ??= [];
    state!.rooms ??= [];
    state!.roomReads ??= {};
    // Marka: eski önizleme verisindeki isim ve slogan yenilenir
    if (state!.company.name === "ŞAFAK GRUP") state!.company.name = "MAY ŞAFAK GRUP";
    if (/Temiz Bir Yaşam/.test(state!.company.slogan)) state!.company.slogan = "Temizlikte Güven, Hizmette Kalite";
    state!.accessRequests ??= [];
    state!.reviews ??= [];
    state!.insurance ??= {};
    if (state!.company.shareUrl === undefined || /claude\.ai/.test(state!.company.shareUrl)) state!.company.shareUrl = "https://hknkaradogan-cpu.github.io/safak-grup/";
    if (!state!.fullPay) { state!.depositPercent = 100; state!.fullPay = true; }
    for (const b of state!.bookings) {
      b.areas ??= jobAreas(b.input);
      for (const p of b.photos) p.area ??= "Genel alan";
      // Ödemesi 30 dk içinde yapılmayan kayıt randevu olmaz, saat serbest kalır
      if (b.status === "beklemede" && b.payment_state === "kapora_bekliyor" && Date.now() - Date.parse(b.created_at) > HOLD_MS) {
        b.status = "iptal"; b.events.push({ status: "odeme_suresi_doldu", created_at: new Date().toISOString() });
      }
    }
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
export class DemoError extends Error { constructor(m: string, public status = 400, public issues?: Record<string, string>) { super(m); } }
function priceTable(s: State) { return Object.fromEntries(s.prices.map((p) => [p.key, p.amount])); }
const pub = (a: Account) => ({ id: a.id, role: a.role, full_name: a.full_name, phone: a.phone, email: a.email ?? "", city: a.city ?? "", district: a.district ?? "", address: a.address ?? "", username: a.username ?? "", mustChange: Boolean(a.mustChange) });
export type PublicAccount = ReturnType<typeof pub>;

/** Tarayıcıda geçici blob: adresini kalıcı veri adresine çevirir (sayfa yenilenince kaybolmasın) */
export async function persistUri(uri: string): Promise<string> {
  if (!uri.startsWith("blob:")) return uri;
  const blob = await (await fetch(uri)).blob();
  return await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(blob); });
}

// ------------------------------------------------------------- hesaplar ve giriş
export async function demoCurrent(): Promise<PublicAccount | null> {
  const s = await st();
  const a = s.accounts.find((x) => x.id === s.session);
  return a ? pub(a) : null;
}
async function me(): Promise<Account> {
  const s = await st();
  const a = s.accounts.find((x) => x.id === s.session);
  if (!a) throw new DemoError("Giriş yapmalısınız.", 401);
  return a;
}

export async function demoLogin(kind: "musteri" | "personel" | "yonetici", identifier: string, password: string): Promise<PublicAccount> {
  const s = await st();
  const idf = identifier.trim().toLocaleLowerCase("tr");
  const a = s.accounts.find((x) =>
    kind === "yonetici" ? x.role === "yonetici" && x.username === idf
      : kind === "personel" ? (x.role === "personel" || x.role === "ekip_sefi") && (idf.includes("@") ? x.email === idf : x.phone === normalizePhone(idf))
        : x.role === "musteri" && x.phone === normalizePhone(idf));
  if (!a || a.pass !== hash(password)) throw new DemoError(kind === "yonetici" ? "Kullanıcı adı veya şifre hatalı." : kind === "personel" ? "E-posta / telefon veya şifre hatalı." : "Telefon veya şifre hatalı.", 401);
  if (!a.approved) throw new DemoError("Personel kaydınız yönetici onayı bekliyor. Onaylandığında giriş yapabilirsiniz.", 403);
  s.session = a.id; await save();
  return pub(a);
}

export async function demoRegister(kind: "musteri" | "personel", f: { full_name: string; phone: string; password: string; city?: string; district?: string; address?: string }): Promise<PublicAccount | null> {
  const s = await st();
  const issues: Record<string, string> = {};
  if (f.full_name.trim().length < 3) issues.full_name = "Ad soyad girin.";
  if (!isValidTrPhone(f.phone)) issues.phone = "Geçerli bir cep telefonu girin.";
  if (f.password.length < 6) issues.password = "Şifre en az 6 karakter olmalı.";
  if (kind === "musteri") {
    if (!f.city?.trim()) issues.city = "Şehir girin.";
    if (!f.district?.trim()) issues.district = "İlçe girin.";
    if ((f.address ?? "").trim().length < 10) issues.address = "Açık adresinizi girin.";
  }
  const phone = normalizePhone(f.phone);
  if (s.accounts.some((a) => a.phone === phone && (kind === "musteri" ? a.role === "musteri" : a.role !== "musteri"))) issues.phone = "Bu telefonla kayıtlı bir hesap var. Giriş yapın.";
  if (Object.keys(issues).length) throw new DemoError("Eksik bilgiler var.", 422, issues);
  const a: Account = {
    id: `acc-${id()}`, role: kind === "musteri" ? "musteri" : "personel", full_name: f.full_name.trim(), phone, pass: hash(f.password),
    approved: kind === "musteri", created_at: now(), city: f.city?.trim(), district: f.district?.trim(), address: f.address?.trim(),
  };
  s.accounts.push(a);
  if (kind === "musteri") s.session = a.id;
  await save();
  return kind === "musteri" ? pub(a) : null;
}

export async function demoUpdateAddress(f: { city: string; district: string; address: string; phone?: string }) {
  const a = await me();
  a.city = f.city.trim(); a.district = f.district.trim(); a.address = f.address.trim();
  if (f.phone && isValidTrPhone(f.phone)) a.phone = normalizePhone(f.phone);
  await save(); return pub(a);
}
/** Hesap bilgilerini değiştir: mevcut şifre doğrulanır */
export async function demoChangeCredentials(current: string, f: { username?: string; password?: string }) {
  const a = await me(); const s = await st();
  if (a.pass !== hash(current)) throw new DemoError("Mevcut şifre hatalı.", 403);
  if (f.username !== undefined) {
    const u = f.username.trim().toLocaleLowerCase("tr");
    if (!/^[a-z0-9._-]{3,30}$/.test(u)) throw new DemoError("Kullanıcı adı 3–30 karakter olmalı; harf, rakam, nokta, tire kullanılabilir.");
    if (s.accounts.some((x) => x.id !== a.id && x.username === u)) throw new DemoError("Bu kullanıcı adı kullanılıyor.");
    a.username = u;
  }
  if (f.password !== undefined && f.password !== "") {
    if (f.password.length < 8) throw new DemoError("Yeni şifre en az 8 karakter olmalı.");
    a.pass = hash(f.password); a.mustChange = false;
  }
  await save(); return pub(a);
}
export async function demoLogout() { const s = await st(); s.session = null; await save(); }

export async function demoStaffAccounts() {
  return (await st()).accounts.filter((a) => a.role === "personel" || a.role === "ekip_sefi").map((a) => ({ ...pub(a), approved: a.approved, created_at: a.created_at }));
}
/** Yönetici personeli kendisi ekler: hesap onaylı açılır, geçici şifre ilk girişte değiştirilmeli */
export async function demoCreateStaff(f: { full_name: string; phone: string; email: string; password: string }) {
  const s = await st();
  const email = f.email.trim().toLocaleLowerCase("tr");
  if (f.full_name.trim().length < 3) throw new DemoError("Ad soyad girin.");
  if (!isValidTrPhone(f.phone)) throw new DemoError("Geçerli bir cep telefonu girin.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new DemoError("Geçerli bir e-posta girin.");
  if (f.password.length < 8) throw new DemoError("Geçici şifre en az 8 karakter olmalı.");
  const phone = normalizePhone(f.phone);
  if (s.accounts.some((a) => a.phone === phone && a.role !== "musteri")) throw new DemoError("Bu telefonla kayıtlı bir personel var.");
  // Aynı isimde personel varsa e-postaya sayı eklenir: mehmet.demir2@...
  let final = email;
  for (let k = 2; s.accounts.some((a) => a.email === final) && k < 100; k++) final = email.replace("@", `${k}@`);
  s.accounts.push({ id: id(), role: "personel", full_name: f.full_name.trim(), phone, email: final, pass: hash(f.password), approved: true, created_at: now(), mustChange: true });
  await save(); return { email: final };
}
export async function demoSetStaffApproved(accId: string, approved: boolean) {
  const s = await st(); const a = s.accounts.find((x) => x.id === accId); if (a) a.approved = approved; await save();
}

// ------------------------------------------------------------- API taklidi (web API ile aynı yollar)
export async function demoApi(path: string, init: RequestInit = {}): Promise<unknown> {
  const s = await st(true);
  const method = (init.method ?? "GET").toUpperCase();
  const url = new URL(path, "http://onizleme");
  const body = typeof init.body === "string" ? JSON.parse(init.body) : init.body;
  await new Promise((r) => setTimeout(r, 160));

  switch (`${method} ${url.pathname}`) {
    case "GET /api/config": {
      const zones = s.prices.filter((p) => p.key.startsWith("transport.zone.")).map((p) => ({ code: p.key.slice(15), label: p.label }));
      return { prices: priceTable(s), published: s.published, zones, company: s.company, images: s.images, demo: true, paymentsEnabled: true, depositPercent: s.depositPercent };
    }
    case "GET /api/availability": {
      const day = url.searchParams.get("gun") ?? "";
      const dow = new Date(`${day}T12:00:00`).getDay();
      return {
        day,
        slots: SLOTS.map((sl) => {
          const booked = s.bookings.filter((b) => b.day === day && b.slot_id === sl.id && holds(b)).length;
          return { slot_id: sl.id, label: sl.label, capacity: sl.capacity, booked, available: day > todayStr() && dow !== 0 && booked < sl.capacity };
        }),
      };
    }
    case "POST /api/bookings": {
      const u = await me();
      if (u.role !== "musteri") throw new DemoError("Randevu müşteri hesabıyla oluşturulur.", 403);
      const b = body as { quote: QuoteInput; day: string; slotId: number; city: string; district: string; address: string; phone: string; note?: string; kvkkConsent: boolean };
      if (!isValidTrPhone(b.phone ?? "")) throw new DemoError("Eksik bilgiler var.", 422, { phone: "Geçerli bir cep telefonu girin." });
      const slot = SLOTS.find((x) => x.id === b.slotId);
      const taken = s.bookings.filter((x) => x.day === b.day && x.slot_id === b.slotId && holds(x)).length;
      if (!slot || taken >= slot.capacity) throw new DemoError("Seçtiğiniz saat az önce doldu. Lütfen başka bir saat seçin.", 409);
      const q = calculateQuote(b.quote, priceTable(s), s.published);
      const deposit = Math.round((q.total * s.depositPercent) / 100);
      const booking: DemoBooking = {
        id: id(), code: Math.random().toString(36).slice(2, 10).toUpperCase(), customer_id: u.id, category: b.quote.category, input: b.quote, price_lines: q.lines, total: q.total, price_published: s.published,
        day: b.day, slot_id: b.slotId, slot_label: slot.label, city: b.city, district: b.district, address: b.address, phone: normalizePhone(b.phone), note: b.note || null,
        status: "beklemede", created_at: now(), events: [{ status: "odeme_bekleniyor", created_at: now() }], photos: [], assigned: [], areas: jobAreas(b.quote),
        deposit_percent: s.depositPercent, deposit, paid: 0, payment_state: deposit > 0 ? "kapora_bekliyor" : "kapora_odendi", payments: [], customer_approved_at: null,
      };
      s.bookings.unshift(booking); await save();
      return { booking: { id: booking.id, code: booking.code, total: booking.total, deposit, published: s.published }, paymentsEnabled: true };
    }
    case "POST /api/staff-requests": {
      const r = body as StaffRequestInput;
      const issues = validateStaffRequest(r);
      if (issues.length) throw new DemoError("Eksik bilgiler var.", 422, Object.fromEntries(issues.map((i) => [i.field, i.message])));
      const shift = r.shift === "manuel" ? "manuel" : "tam_gun";
      const dailyHours = shift === "tam_gun" ? 8 : r.dailyHours;
      const est = quoteStaffHire({ positions: r.positions, durationValue: r.durationValue, durationUnit: r.durationUnit, dailyHours }, priceTable(s));
      s.staffRequests.unshift({ ...r, shift, dailyHours, overtimeHours: est.overtimeHours, estimate: est.missing.length ? null : est.total, materials: (r.materials ?? []).slice(0, 30), id: id(), created_at: now(), status: "yeni" }); await save();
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
      const v = (x: unknown, d: string) => (typeof x === "string" && /^\d+\.\d+\.\d+$/.test(x.trim()) ? x.trim() : d);
      const domainOf = (x: unknown) => { const d = String(x ?? "").trim().toLowerCase().replace(/^@/, ""); return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) ? d : "maysafak.com"; };
      const anyHttps = (x: unknown) => { try { const u = new URL(String(x ?? "").trim()); return u.protocol === "https:" ? u.toString() : ""; } catch { return ""; } };
      const url = (x: unknown, host: string) => { try { const u = new URL(String(x ?? "").trim()); return u.protocol === "https:" && u.hostname === host ? u.toString() : ""; } catch { return ""; } };
      const ph = (c.phones ?? []).map((p, i) => ({ p: String(p ?? "").trim(), n: String(c.phoneNames?.[i] ?? "").trim().slice(0, 60) })).filter((x) => x.p).slice(0, 6);
      s.company = { ...s.company, ...c, phones: ph.map((x) => x.p), phoneNames: ph.map((x) => x.n), emails: (c.emails ?? []).filter(Boolean),
        playStoreUrl: url(c.playStoreUrl, "play.google.com"), appStoreUrl: url(c.appStoreUrl, "apps.apple.com"), shareUrl: anyHttps(c.shareUrl), staffEmailDomain: domainOf(c.staffEmailDomain),
        minAppVersion: v(c.minAppVersion, s.company.minAppVersion ?? "1.0.0"), latestAppVersion: v(c.latestAppVersion, s.company.latestAppVersion ?? "1.0.0") };
      await save(); return s.company;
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
    case "GET /api/documents": return { documents: s.documents };
    case "POST /api/admin/documents": {
      const fd = init.body as FormData;
      const title = String(fd.get("title") ?? "").trim().slice(0, 120);
      if (title.length < 3) throw new DemoError("Belgeye bir başlık verin (ör. İş Yeri Açma ve Çalışma Ruhsatı).", 422);
      const uri = await persistUri(String(fd.get("uri") ?? ""));
      if (!uri) throw new DemoError("Belge fotoğrafı seçin.", 422);
      s.documents.push({ id: id(), title, url: uri, kind: "image", created_at: now() }); await save();
      return { documents: s.documents };
    }
    case "DELETE /api/admin/documents": s.documents = s.documents.filter((d) => d.id !== url.searchParams.get("id")); await save(); return { documents: s.documents };
    case "DELETE /api/admin/images": s.images = s.images.filter((i) => i.id !== url.searchParams.get("id")); await save(); return { images: s.images };
  }
  throw new DemoError(`Önizlemede desteklenmiyor: ${method} ${url.pathname}`, 404);
}

export const IMAGE_SLOTS = [
  { slot: "arka-plan", label: "Arka plan (ana sayfa üst bölüm)" },
  { slot: "hero", label: "Ana sayfa büyük görsel" }, { slot: "ev-daire-temizligi", label: "Ev ve Daire Temizliği" },
  { slot: "otel-temizligi", label: "Otel Temizliği" }, { slot: "insaat-sonrasi-temizlik", label: "İnşaat Sonrası Temizlik" },
  { slot: "rezidans-site-temizligi", label: "Rezidans ve Site" }, { slot: "ofis-kurumsal-temizlik", label: "Ofis ve Kurumsal" },
  { slot: "kampanya", label: "Kampanya / duyuru bannerları (ana sayfada kayar)" }, { slot: "yardimci", label: "Saatlik – Günlük Yardımcı" }, { slot: "detayli-temizlik", label: "Detaylı Temizlik" },
  { slot: "zemin-cilalama", label: "Zemin Cilalama" }, { slot: "hali-yikama", label: "Halı Yıkama" },
  { slot: "koltuk-yikama", label: "Koltuk Yıkama" }, { slot: "perde-yikama", label: "Perde Yıkama" },
  { slot: "ozel-temizlik-hizmetleri", label: "Özel Temizlik" }, { slot: "personel", label: "Personel Kiralama" }, { slot: "galeri", label: "Galeri / Referans fotoğrafları" },
];

// ------------------------------------------------------------- rezervasyon ve ödeme işlemleri
/** Yönetici listesi: ödemesi yapılmamış kayıt henüz randevu değildir, görünmez */
export async function demoBookings() { const s = await st(); return s.bookings.filter((b) => b.payment_state !== "kapora_bekliyor").map((b) => ({ ...b, staff_names: b.assigned.map((a) => s.accounts.find((x) => x.id === a)?.full_name ?? "") })); }
export async function demoMyBookings() { const u = await me(); return (await st()).bookings.filter((b) => b.customer_id === u.id); }
export async function demoStaffRequests() { return (await st()).staffRequests; }
export async function demoMyLeaves() { const u = await me(); return (await st()).leaves.filter((l) => l.staff_id === u.id); }
export async function demoAllLeaves() { const s = await st(); return s.leaves.map((l) => ({ ...l, name: s.accounts.find((a) => a.id === l.staff_id)?.full_name ?? "" })); }
export async function demoSetLeave(lid: string, status: string) { const s = await st(); const l = s.leaves.find((x) => x.id === lid); if (l) l.status = status; await save(); }
export async function demoGetDeposit() { return (await st()).depositPercent; }
export async function demoSetDeposit(p: number) { const s = await st(); s.depositPercent = Math.max(0, Math.min(100, Math.round(p))); await save(); return s.depositPercent; }

/** Saati tutan kayıt: iptal değil ve (ödenmiş ya da 30 dk dolmamış) */
function holds(b: DemoBooking) { return b.status !== "iptal" && !(b.payment_state === "kapora_bekliyor" && Date.now() - Date.parse(b.created_at) > HOLD_MS); }
function find(s: State, bid: string) { const b = s.bookings.find((x) => x.id === bid); if (!b) throw new DemoError("Kayıt bulunamadı", 404); return b; }
function event(b: DemoBooking, status: string) { b.events.push({ status, created_at: now() }); }

async function setStatus(bid: string, status: string) {
  const s = await st(); const b = find(s, bid);
  b.status = status; event(b, status); await save();
}
export async function demoCancel(bid: string) {
  const s = await st(); const b = find(s, bid);
  if (!["beklemede", "onaylandi"].includes(b.status)) throw new DemoError("Bu aşamada iptal edilemez.");
  if (b.paid > 0) {
    // İade, ödemenin yapıldığı yere döner (kart → karta, cüzdan → cüzdana)
    b.payment_state = "iade";
    const viaWallet = b.payments.filter((p) => p.method === "cuzdan" && (p.kind === "kapora" || p.kind === "kalan")).reduce((t, p) => t + p.amount, 0);
    b.payments.push({ kind: "iade", amount: b.paid, at: now() });
    if (viaWallet > 0) {
      const a = s.accounts.find((x) => x.id === b.customer_id);
      if (a) { a.wallet = (a.wallet ?? 0) + viaWallet; s.walletTx.unshift({ account: a.id, kind: "iade", amount: viaWallet, at: now(), note: `#${b.code} iadesi` }); }
    }
  }
  await setStatus(bid, "iptal");
}
export async function demoApprove(bid: string, staffId?: string) {
  const s = await st(); const b = find(s, bid);
  if (b.payment_state === "kapora_bekliyor") throw new DemoError("Ödeme yapılmadan randevu onaylanamaz.");
  const staff = staffId ?? s.accounts.find((a) => a.role === "personel" && a.approved)?.id;
  if (!staff) throw new DemoError("Onaylı personel yok. Önce Personeller bölümünden personel onaylayın.");
  if (!b.assigned.includes(staff)) b.assigned.push(staff);
  await setStatus(bid, "onaylandi");
}
export async function demoAssign(bid: string, staffId: string) { const s = await st(); const b = find(s, bid); if (!b.assigned.includes(staffId)) b.assigned.push(staffId); await save(); }
export async function demoSetTotal(bid: string, total: number) {
  const s = await st(); const b = find(s, bid);
  b.total = total; b.price_published = true;
  if (b.paid === 0) b.deposit = Math.round((total * b.deposit_percent) / 100);
  await save();
}
export async function demoStaffTasks() { const u = await me(); return (await st()).bookings.filter((b) => b.assigned.includes(u.id)); }
export async function demoStaffStatus(bid: string, status: "basladi" | "tamamlandi") {
  const u = await me(); const s = await st(); const b = find(s, bid);
  if (!b.assigned.includes(u.id)) throw new DemoError("Bu işe atanmadınız.", 403);
  if (status === "basladi" && b.status !== "onaylandi") throw new DemoError("İş önce onaylanmalı.");
  if (status === "tamamlandi") {
    if (b.status !== "basladi") throw new DemoError("İş başlamadan tamamlanamaz.");
    const missing = b.areas.filter((a) => !b.photos.some((p) => p.kind === "sonra" && p.area === a));
    if (missing.length) throw new DemoError(`Her alanın "Sonrası" fotoğrafını yükleyin. Eksik: ${missing.join(", ")}`);
  }
  await setStatus(bid, status);
}
export async function demoAddPhoto(bid: string, area: string, kind: "once" | "sonra", uri: string) {
  const s = await st(); const b = find(s, bid);
  if (!b.areas.includes(area)) throw new DemoError("Bu alan bu işte yok.");
  b.photos.push({ kind, area, uri: await persistUri(uri) }); await save();
}
export async function demoLeave(start: string, end: string, reason: string | null) {
  const u = await me(); const s = await st(); s.leaves.unshift({ id: id(), staff_id: u.id, start_date: start, end_date: end, reason, status: "beklemede" }); await save();
}
export async function demoSetRequestStatus(rid: string, status: string) {
  const s = await st(); const r = s.staffRequests.find((x) => x.id === rid); if (r) r.status = status; await save();
}

/** Önizleme ödemesi: gerçek para hareketi YOK. Gerçek sürümde ödeme sağlayıcısının güvenli sayfası açılır. */
export async function demoPay(bid: string, kind: "kapora" | "kalan", method: PayMethod = "kart") {
  const u = await me(); const s = await st(); const b = find(s, bid);
  if (b.customer_id !== u.id) throw new DemoError("Bu randevu size ait değil.", 403);
  if (b.status === "iptal") throw new DemoError("Bu kaydın ödeme süresi doldu veya iptal edildi. Lütfen yeniden randevu alın.");
  const due = kind === "kapora" ? b.deposit : Math.max(0, b.total - b.paid);
  if (kind === "kalan" && !b.customer_approved_at) throw new DemoError("Önce işi ve fotoğrafları onaylayın.");
  if (method === "cuzdan") {
    if ((u.wallet ?? 0) < due) throw new DemoError(`Cüzdan bakiyeniz yetersiz. Gereken: ${due} TL, bakiye: ${u.wallet ?? 0} TL. Önce bakiye yükleyin veya kartla ödeyin.`);
    u.wallet = (u.wallet ?? 0) - due;
    s.walletTx.unshift({ account: u.id, kind: "odeme", amount: -due, at: now(), note: `#${b.code} ödemesi` });
  }
  if (kind === "kapora") {
    if (b.payment_state !== "kapora_bekliyor") throw new DemoError("Kapora zaten ödendi.");
    b.paid += b.deposit; b.payments.push({ kind: "kapora", amount: b.deposit, at: now(), method }); b.payment_state = "kapora_odendi";
    event(b, "kapora_odendi"); event(b, "beklemede");
  } else {
    if (!b.customer_approved_at) throw new DemoError("Önce işi ve fotoğrafları onaylayın.");
    const rest = Math.max(0, b.total - b.paid);
    b.paid += rest; b.payments.push({ kind: "kalan", amount: rest, at: now(), method }); event(b, "odeme_tamamlandi");
    // Her iki taraf tamamladı + fotoğraf onaylandı → para hizmet verene geçer
    b.payment_state = "aktarildi"; b.payments.push({ kind: "aktarim", amount: b.paid, at: now() }); event(b, "aktarildi");
  }
  await save();
}
/** Müşteri, personelin yüklediği fotoğrafları görüp işi onaylar */
export async function demoCustomerApprove(bid: string) {
  const u = await me(); const s = await st(); const b = find(s, bid);
  if (b.customer_id !== u.id) throw new DemoError("Bu randevu size ait değil.", 403);
  if (b.status !== "tamamlandi") throw new DemoError("İş henüz tamamlanmadı.");
  b.customer_approved_at = now(); b.payment_state = b.paid >= b.total ? "aktarildi" : "kalan_bekliyor"; event(b, "musteri_onayi");
  if (b.paid >= b.total) { b.payments.push({ kind: "aktarim", amount: b.paid, at: now() }); event(b, "aktarildi"); }
  await save();
}
export async function demoPaymentSummary() {
  const s = await st();
  const live = s.bookings.filter((b) => b.status !== "iptal");
  return {
    escrow: live.filter((b) => b.payment_state !== "aktarildi").reduce((t, b) => t + b.paid, 0),
    released: live.filter((b) => b.payment_state === "aktarildi").reduce((t, b) => t + b.paid, 0),
    waitingDeposit: live.filter((b) => b.payment_state === "kapora_bekliyor").reduce((t, b) => t + b.deposit, 0),
    waitingRest: live.filter((b) => b.payment_state !== "aktarildi").reduce((t, b) => t + (b.total - b.paid), 0),
    refunds: s.bookings.filter((b) => b.payment_state === "iade").reduce((t, b) => t + b.paid, 0),
  };
}

// ------------------------------------------------------------- uygulama içi cüzdan (önizleme)
/** Bakiye ve hareketler. Gerçek sürümde cüzdanı lisanslı ödeme kuruluşu tutar; firma müşteri parasını kendi hesabında tutmaz. */
export async function demoWallet() {
  const u = await me(); const s = await st();
  return { balance: u.wallet ?? 0, tx: s.walletTx.filter((t) => t.account === u.id).slice(0, 30) };
}
/** Önizleme: bakiye yükleme simülasyonu (kart bilgisi alınmaz, para hareketi yok) */
export async function demoTopUp(amount: number) {
  const u = await me(); const s = await st();
  const a = Math.round(amount);
  if (!(a >= 50 && a <= 50000)) throw new DemoError("50 TL ile 50.000 TL arasında bir tutar girin.");
  u.wallet = (u.wallet ?? 0) + a;
  s.walletTx.unshift({ account: u.id, kind: "yukleme", amount: a, at: now(), note: "Bakiye yükleme (önizleme)" });
  await save(); return u.wallet;
}

// ------------------------------------------------------------- personel ↔ yönetici sohbeti (önizleme)
const isMgr = (a: Account) => a.role === "yonetici" || a.role === "ekip_sefi";
/** Yönetici: her personel için son mesaj ve okunmamış sayısı */
export async function demoChatThreads() {
  const u = await me(); const s = await st(true);
  if (!isMgr(u)) throw new DemoError("Yetkisiz", 403);
  // Personel + canlı yardıma yazan müşteriler
  return s.accounts.filter((a) => ((a.role === "personel" || a.role === "ekip_sefi") && a.approved) || (a.role === "musteri" && s.chat.some((c) => c.staff_id === a.id))).map((a) => {
    const m = s.chat.filter((c) => c.staff_id === a.id);
    return { staff_id: a.id, full_name: a.full_name, phone: a.phone, customer: a.role === "musteri", last: m.at(-1) ?? null, unread: m.filter((c) => c.sender_id === a.id && !c.read_at).length };
  }).sort((x, y) => (y.last?.created_at ?? "").localeCompare(x.last?.created_at ?? ""));
}
export async function demoChatMessages(staffId: string) {
  const u = await me(); const s = await st(true);
  if (!isMgr(u) && u.id !== staffId) throw new DemoError("Bu konuşmayı göremezsiniz.", 403);
  let changed = false;
  for (const c of s.chat) if (c.staff_id === staffId && c.sender_id !== u.id && !c.read_at && (isMgr(u) ? c.sender_id === staffId : true)) { c.read_at = now(); changed = true; }
  if (changed) await save();
  return s.chat.filter((c) => c.staff_id === staffId).map((c) => ({ ...c, sender_name: s.accounts.find((a) => a.id === c.sender_id)?.full_name ?? "" }));
}
export async function demoChatSend(staffId: string, body: string, kind: "metin" | "gorusme" = "metin") {
  const u = await me(); const s = await st(true);
  if (!isMgr(u) && u.id !== staffId) throw new DemoError("Bu konuşmaya yazamazsınız.", 403);
  const t = body.trim().slice(0, 2000);
  if (!t) return;
  s.chat.push({ id: id(), staff_id: staffId, sender_id: u.id, body: t, kind, created_at: now() }); await save();
}
export async function demoChatUnread() {
  const u = await me(); const s = await st(true);
  return s.chat.filter((c) => c.sender_id !== u.id && !c.read_at && (isMgr(u) ? c.sender_id === c.staff_id : c.staff_id === u.id)).length;
}

// ------------------------------------------------------------- ekip grubu + özel mesaj (önizleme)
const isTeam = (a?: Account) => !!a && a.approved !== false && (a.role === "personel" || a.role === "ekip_sefi" || a.role === "yonetici");
function canRoom(s: State, u: Account, room: string) {
  if (!isTeam(u)) return false;
  if (room === "ekip") return true;
  const m = /^dm:([^:]+):([^:]+)$/.exec(room);
  if (!m || !(m[1] < m[2]) || (u.id !== m[1] && u.id !== m[2])) return false;
  return isTeam(s.accounts.find((a) => a.id === m[1])) && isTeam(s.accounts.find((a) => a.id === m[2]));
}
export async function demoTeamMembers() {
  const u = await me(); const s = await st(true);
  if (!isTeam(u)) throw new DemoError("Ekip mesajları personel ve yönetici içindir.", 403);
  return s.accounts.filter((a) => isTeam(a)).map((a) => ({ id: a.id, full_name: a.full_name, role: a.role })).sort((x, y) => x.full_name.localeCompare(y.full_name, "tr"));
}
export async function demoRoomMessages(room: string) {
  const u = await me(); const s = await st(true);
  if (!canRoom(s, u, room)) throw new DemoError("Bu konuşmayı göremezsiniz.", 403);
  s.roomReads[`${u.id}|${room}`] = now(); await save();
  return s.rooms.filter((m) => m.room === room).map((m) => ({ ...m, staff_id: room, sender_name: s.accounts.find((a) => a.id === m.sender_id)?.full_name ?? "" }));
}
export async function demoRoomSend(room: string, body: string, kind: "metin" | "gorusme" = "metin") {
  const u = await me(); const s = await st(true);
  if (!canRoom(s, u, room)) throw new DemoError("Bu konuşmaya yazamazsınız.", 403);
  const t = body.trim().slice(0, 2000);
  if (!t) return;
  s.rooms.push({ id: id(), room, sender_id: u.id, body: t, kind, created_at: now() });
  s.roomReads[`${u.id}|${room}`] = now(); await save();
}
/** Kullanıcının odaları: son mesaj ve okunmamış sayısı */
export async function demoRoomSummary() {
  const u = await me(); const s = await st(true);
  if (!isTeam(u)) return [];
  const rooms = [...new Set(s.rooms.map((m) => m.room))].filter((r) => canRoom(s, u, r));
  return rooms.map((room) => {
    const m = s.rooms.filter((x) => x.room === room); const seen = s.roomReads[`${u.id}|${room}`] ?? "";
    return { room, last: m.at(-1) ?? null, unread: m.filter((x) => x.sender_id !== u.id && x.created_at > seen).length };
  });
}

// ------------------------------------------------------------- personel hesap talebi + sigorta bilgileri (önizleme)
export async function demoRequestAccess(f: { full_name: string; phone: string; city?: string; district?: string; note?: string; kvkk: boolean }) {
  const s = await st(true);
  const issues: Record<string, string> = {};
  if (f.full_name.trim().length < 3) issues.full_name = "Ad soyad girin.";
  if (!isValidTrPhone(f.phone)) issues.phone = "Geçerli bir cep telefonu girin.";
  if (!f.kvkk) issues.kvkk = "KVKK aydınlatma metnini onaylayın.";
  if (Object.keys(issues).length) throw Object.assign(new DemoError("Bilgileri kontrol edin.", 422), { issues });
  const phone = normalizePhone(f.phone);
  if (s.accessRequests.some((r) => r.phone === phone && r.status === "yeni")) throw new DemoError("Bu telefonla bekleyen bir talebiniz var. Yönetici en kısa sürede dönecek.", 409);
  s.accessRequests.push({ id: id(), full_name: f.full_name.trim(), phone, city: (f.city ?? "").trim(), district: (f.district ?? "").trim(), note: (f.note ?? "").trim().slice(0, 500), status: "yeni", created_at: now() });
  await save();
}
export async function demoAccessRequests() {
  const u = await me(); if (u.role !== "yonetici") throw new DemoError("Yetkisiz", 403);
  return (await st(true)).accessRequests.slice().reverse();
}
export async function demoSetAccessRequest(reqId: string, status: AccessRequest["status"]) {
  const u = await me(); if (u.role !== "yonetici") throw new DemoError("Yetkisiz", 403);
  const s = await st(); const r = s.accessRequests.find((x) => x.id === reqId); if (r) r.status = status; await save();
}
export async function demoMyInsurance() { const u = await me(); return (await st(true)).insurance[u.id] ?? null; }
export async function demoSaveInsurance(f: InsuranceInfo) {
  const u = await me(); const s = await st();
  if (u.role !== "personel" && u.role !== "ekip_sefi") throw new DemoError("Bu form personel içindir.", 403);
  const e = validateInsurance(f);
  if (Object.keys(e).length) throw Object.assign(new DemoError("Bilgileri kontrol edin.", 422), { issues: e });
  const old = s.insurance[u.id];
  s.insurance[u.id] = { ...f, tc_no: f.tc_no.replace(/\D/g, ""), iban: f.iban?.replace(/\s/g, "").toUpperCase() || undefined, consent_at: now(), submitted_at: now(), sgk_status: old?.sgk_status ?? "gonderildi", sgk_entry_date: old?.sgk_entry_date };
  await save(); return s.insurance[u.id];
}
export async function demoInsuranceOf(staffId: string) {
  const u = await me(); if (u.role !== "yonetici") throw new DemoError("Sigorta bilgilerini yalnızca yönetici görebilir.", 403);
  return (await st(true)).insurance[staffId] ?? null;
}
export async function demoInsuranceStatuses() {
  const u = await me(); if (u.role !== "yonetici") return {} as Record<string, string>;
  const s = await st(true); return Object.fromEntries(Object.entries(s.insurance).map(([k, v]) => [k, v.sgk_status]));
}
export async function demoMarkSgk(staffId: string, date: string) {
  const u = await me(); if (u.role !== "yonetici") throw new DemoError("Yetkisiz", 403);
  const s = await st(); const r = s.insurance[staffId]; if (!r) throw new DemoError("Personel henüz bilgi göndermedi.");
  r.sgk_status = "giris_yapildi"; r.sgk_entry_date = date; await save();
}

// ------------------------------------------------------------- yorumlar (önizleme)
export async function demoMyReviews() {
  const u = await me(); const s = await st(true);
  return s.bookings.filter((b) => b.customer_id === u.id && b.status === "tamamlandi").map((b) => ({ booking: b, review: s.reviews.find((r) => r.booking_id === b.id) ?? null }));
}
export async function demoAddReview(bookingId: string, rating: number, comment: string) {
  const u = await me(); const s = await st();
  const b = s.bookings.find((x) => x.id === bookingId);
  if (!b || b.customer_id !== u.id || b.status !== "tamamlandi") throw new DemoError("Yalnızca tamamlanan işlerinize yorum yazabilirsiniz.");
  if (s.reviews.some((r) => r.booking_id === bookingId)) throw new DemoError("Bu işe zaten yorum yazdınız.");
  if (!(rating >= 1 && rating <= 5)) throw new DemoError("1 ile 5 arasında puan verin.");
  s.reviews.push({ id: id(), booking_id: bookingId, customer_id: u.id, rating, comment: comment.trim().slice(0, 1000), approved: false, created_at: now() }); await save();
}
