// Personel kiralama: pozisyonlar ve talep tipi (fiyat teklifi yönetici tarafından hazırlanır)

export const STAFF_POSITIONS = [
  { code: "kat_gorevlisi", label: "Kat görevlisi" },
  { code: "meydanci", label: "Meydancı" },
  { code: "temizlik_personeli", label: "Temizlik personeli" },
  { code: "cam_temizleme", label: "Cam temizleme personeli" },
  { code: "ofis_temizlik", label: "Ofis temizlik personeli" },
  { code: "ekip_sefi", label: "Ekip şefi" },
  { code: "temizlik_muduru", label: "Temizlik müdürü" },
  { code: "endustriyel", label: "Endüstriyel temizlik personeli" },
] as const;

export type StaffPositionCode = (typeof STAFF_POSITIONS)[number]["code"];

export interface StaffRequestInput {
  companyName: string;
  contactName: string;
  phone: string;
  email?: string;
  positions: { position: StaffPositionCode; count: number }[];
  city: string;
  district: string;
  startDate: string; // YYYY-MM-DD
  durationValue: number;
  durationUnit: "gun" | "ay";
  dailyHours: number;
  accommodation: boolean;
  meals: boolean;
  note?: string;
  kvkkConsent: boolean;
}

const PHONE_RE = /^(\+90|0)?5\d{9}$/;

export function normalizePhone(p: string): string {
  return p.replace(/[\s()-]/g, "");
}

export function isValidTrPhone(p: string): boolean {
  return PHONE_RE.test(normalizePhone(p));
}

export function validateStaffRequest(r: Partial<StaffRequestInput>): { field: string; message: string }[] {
  const i: { field: string; message: string }[] = [];
  if (!r.companyName?.trim()) i.push({ field: "companyName", message: "İşletme adını girin." });
  if (!r.contactName?.trim()) i.push({ field: "contactName", message: "Yetkili kişinin adını girin." });
  if (!r.phone || !isValidTrPhone(r.phone)) i.push({ field: "phone", message: "Geçerli bir cep telefonu girin (05xx xxx xx xx)." });
  if (!r.positions?.length || r.positions.every((p) => !(p.count > 0)))
    i.push({ field: "positions", message: "En az bir pozisyon ve personel sayısı girin." });
  if (!r.city?.trim()) i.push({ field: "city", message: "Şehir girin." });
  if (!r.district?.trim()) i.push({ field: "district", message: "İlçe girin." });
  if (!r.startDate || !/^\d{4}-\d{2}-\d{2}$/.test(r.startDate)) i.push({ field: "startDate", message: "Başlangıç tarihini seçin." });
  if (!(Number(r.durationValue) > 0)) i.push({ field: "durationValue", message: "Çalışma süresini girin." });
  if (!(Number(r.dailyHours) > 0 && Number(r.dailyHours) <= 16)) i.push({ field: "dailyHours", message: "Günlük çalışma saati 1–16 arasında olmalı." });
  if (!r.kvkkConsent) i.push({ field: "kvkkConsent", message: "KVKK aydınlatma metnini onaylamanız gerekir." });
  return i;
}

/** Personel giriş e-postası üretir: "Mehmet Ali Demir" + "maysafak.com" → "mehmet.demir@maysafak.com".
 *  n > 1 ise aynı isim varken sona sayı ekler: mehmet.demir2@... */
export function staffEmail(fullName: string, domain: string, n = 1): string {
  const tr: Record<string, string> = { ç: "c", ğ: "g", ı: "i", i: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
  const parts = fullName.toLocaleLowerCase("tr").split(/\s+/).map((w) => [...w].map((ch) => tr[ch] ?? ch).join("").replace(/[^a-z0-9]/g, "")).filter(Boolean);
  const local = (parts.length > 1 ? `${parts[0]}.${parts[parts.length - 1]}` : parts[0] ?? "personel").slice(0, 40);
  const d = domain.trim().toLowerCase().replace(/^@/, "") || "maysafak.com";
  return `${local}${n > 1 ? n : ""}@${d}`;
}

/** T.C. kimlik numarası doğrulaması (11 hane, ilk hane 0 değil, 10. ve 11. hane kontrol basamakları) */
export function isValidTcNo(v: string): boolean {
  const s = String(v ?? "").replace(/\D/g, "");
  if (!/^[1-9]\d{10}$/.test(s)) return false;
  const d = [...s].map(Number);
  const odd = d[0] + d[2] + d[4] + d[6] + d[8];
  const even = d[1] + d[3] + d[5] + d[7];
  const d10 = (((odd * 7 - even) % 10) + 10) % 10;
  const d11 = d.slice(0, 10).reduce((a, b) => a + b, 0) % 10;
  return d[9] === d10 && d[10] === d11;
}

/** TR IBAN doğrulaması (TR + 24 hane, mod 97) */
export function isValidTrIban(v: string): boolean {
  const s = String(v ?? "").replace(/\s/g, "").toUpperCase();
  if (!/^TR\d{24}$/.test(s)) return false;
  const r = s.slice(4) + s.slice(0, 4);
  const num = [...r].map((c) => (/[A-Z]/.test(c) ? String(c.charCodeAt(0) - 55) : c)).join("");
  let m = 0;
  for (const ch of num) m = (m * 10 + Number(ch)) % 97;
  return m === 1;
}

export interface InsuranceInfo {
  tc_no: string; birth_date: string; birth_place: string; father_name: string; mother_name: string;
  address: string; education?: string; iban?: string; emergency_name: string; emergency_phone: string;
}
/** Sigorta (SGK işe giriş) bilgisi kontrolü: hata alanlarını döndürür */
export function validateInsurance(f: Partial<InsuranceInfo>): Record<string, string> {
  const e: Record<string, string> = {};
  if (!isValidTcNo(f.tc_no ?? "")) e.tc_no = "Geçerli bir T.C. kimlik numarası girin (11 hane).";
  const bd = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(f.birth_date ?? "");
  const age = bd ? (Date.now() - Date.parse(`${bd[3]}-${bd[2]}-${bd[1]}`)) / 31557600000 : NaN;
  if (!bd || !(age >= 16 && age <= 80)) e.birth_date = "Doğum tarihini GG.AA.YYYY biçiminde girin.";
  if ((f.birth_place ?? "").trim().length < 2) e.birth_place = "Doğum yerini girin.";
  if ((f.father_name ?? "").trim().length < 2) e.father_name = "Baba adını girin.";
  if ((f.mother_name ?? "").trim().length < 2) e.mother_name = "Anne adını girin.";
  if ((f.address ?? "").trim().length < 10) e.address = "İkamet adresinizi girin.";
  if (f.iban && f.iban.trim() && !isValidTrIban(f.iban)) e.iban = "IBAN geçersiz (TR ile başlayan 26 karakter).";
  if ((f.emergency_name ?? "").trim().length < 3) e.emergency_name = "Acil durumda aranacak kişiyi girin.";
  if (!isValidTrPhone(f.emergency_phone ?? "")) e.emergency_phone = "Geçerli bir telefon girin.";
  return e;
}
