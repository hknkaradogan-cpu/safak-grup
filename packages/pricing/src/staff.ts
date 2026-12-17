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
