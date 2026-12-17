// ŞAFAK GRUP – Fiyat hesaplama motoru
// Formül: Temel fiyat + metrekare farkı + ilave alanlar + ek hizmetler + ulaşım ücreti
// Bütün tutarlar yönetici panelindeki fiyat tablosundan (PriceTable) okunur.

import { EXTRAS, SINGLE_SERVICES } from "./catalog";
import type {
  ConstructionInput,
  HomeInput,
  HotelInput,
  OfficeInput,
  PriceLine,
  PriceTable,
  QuoteInput,
  QuoteResult,
  ResidenceSiteInput,
  ServiceCategory,
  SingleInput,
  ValidationIssue,
} from "./types";

class Calc {
  lines: PriceLine[] = [];
  missing = new Set<string>();
  constructor(private prices: PriceTable) {}

  price(key: string): number {
    const v = this.prices[key];
    if (typeof v !== "number" || !Number.isFinite(v)) {
      this.missing.add(key);
      return 0;
    }
    return v;
  }

  add(key: string, label: string, amount: number) {
    const rounded = Math.round(amount);
    if (rounded !== 0) this.lines.push({ key, label, amount: rounded });
  }

  get total() {
    return this.lines.reduce((s, l) => s + l.amount, 0);
  }
}

const n = (v: number | undefined) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const tl = (v: number) => v.toLocaleString("tr-TR");

function addTransport(c: Calc, zone?: string) {
  if (!zone) return;
  c.add(`transport.zone.${zone}`, "Ulaşım ücreti", c.price(`transport.zone.${zone}`));
}

// ---------------------------------------------------------------- Ev / daire

export function validateHome(d: HomeInput): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const req = (field: keyof HomeInput, message: string) => {
    if (d[field] === undefined || d[field] === null || (d[field] as unknown) === "") issues.push({ field, message });
  };
  req("residenceType", "Konut tipini seçin.");
  req("roomType", "Oda tipini seçin (ör. 3+1).");
  req("squareMeters", "Toplam metrekareyi girin.");
  req("bathroomCount", "Banyo sayısını girin.");
  req("toiletCount", "Tuvalet sayısını girin.");
  req("kitchenCount", "Mutfak sayısını girin.");
  req("floor", "Kat bilgisini girin.");
  req("hasElevator", "Asansör durumunu seçin.");
  req("furnished", "Evin eşyalı mı boş mu olduğunu seçin.");
  req("condition", "Evin mevcut temizlik durumunu seçin.");
  req("level", "Temizlik seviyesini seçin.");
  if (typeof d.squareMeters === "number" && (d.squareMeters < 10 || d.squareMeters > 5000))
    issues.push({ field: "squareMeters", message: "Metrekare 10 ile 5000 arasında olmalı." });
  if (d.level === "bos_ev" && d.furnished === true)
    issues.push({ field: "level", message: "Boş ev temizliği seçildi ama ev eşyalı işaretlendi. Lütfen kontrol edin." });
  return issues;
}

function quoteHome(c: Calc, d: HomeInput) {
  if (!d.roomType) return;
  const r = d.roomType;
  const base = c.price(`home.base.${r}`);
  const typePct = d.residenceType ? c.price(`home.type_pct.${d.residenceType}`) : 0;
  const typeLabel = { daire: "Daire", villa: "Villa", mustakil: "Müstakil ev", dubleks: "Dubleks" }[d.residenceType ?? "daire"];
  c.add(`home.base.${r}`, `${r} ${typeLabel} – temel fiyat`, base);
  if (typePct) c.add(`home.type_pct.${d.residenceType}`, `${typeLabel} farkı (%${typePct})`, (base * typePct) / 100);

  // Metrekare farkı
  const refM2 = c.price(`home.ref_m2.${r}`);
  const m2 = n(d.squareMeters);
  if (m2 > refM2) {
    const extraM2 = m2 - refM2;
    c.add("home.m2_extra", `Metrekare farkı (${extraM2} m² × ${tl(c.price("home.m2_extra"))} TL)`, extraM2 * c.price("home.m2_extra"));
  }

  // Oda tipinden beklenen yatak odası: "3+1" → 3
  const impliedBedrooms = Number(r.split("+")[0]);
  const extraOf = (count: number | undefined, included: number, key: string, label: string) => {
    const over = n(count) - included;
    if (over > 0) c.add(key, `${label} (${over} × ${tl(c.price(key))} TL)`, over * c.price(key));
  };
  extraOf(d.salonCount, c.price("home.included.salon"), "home.extra.salon", "Ek salon");
  extraOf(d.bedroomCount, impliedBedrooms, "home.extra.bedroom", "Ek yatak odası");
  extraOf(d.otherRoomCount, 0, "home.extra.other_room", "Diğer odalar");
  extraOf(d.windowCount, c.price("home.included.window"), "home.extra.window", "Ek cam");
  extraOf(d.bathroomCount, c.price("home.included.bathroom"), "home.extra.bathroom", "Ek banyo");
  extraOf(d.toiletCount, c.price("home.included.toilet"), "home.extra.toilet", "Ek tuvalet");
  extraOf(d.balconyCount, c.price("home.included.balcony"), "home.extra.balcony", "Ek balkon");
  extraOf(d.kitchenCount, c.price("home.included.kitchen"), "home.extra.kitchen", "Ek mutfak");

  if (d.hasElevator === false && n(d.floor) > 2) {
    const floors = n(d.floor) - 2;
    c.add("home.floor_no_elevator", `Asansörsüz kat farkı (${floors} kat)`, floors * c.price("home.floor_no_elevator"));
  }
  if (d.furnished) c.add("home.furnished", "Eşyalı ev farkı", c.price("home.furnished"));

  // Temizlik durumu: şu ana kadarki ev tutarı üzerinden yüzde
  if (d.condition) {
    const pct = c.price(`home.condition_pct.${d.condition}`);
    if (pct) {
      const subtotal = c.total;
      const label = { iyi: "Temiz", orta: "Orta", kirli: "Kirli", cok_kirli: "Çok kirli" }[d.condition];
      c.add(`home.condition_pct.${d.condition}`, `Ev durumu: ${label} (%${pct})`, (subtotal * pct) / 100);
    }
  }
  if (d.level && d.level !== "standart") {
    const label = d.level === "detayli" ? "Detaylı temizlik" : "Boş ev temizliği";
    c.add(`home.level.${d.level}`, label, c.price(`home.level.${d.level}`));
  }
  // Evde temizlik malzemesi yoksa ekip getirir: yöneticinin belirlediği malzeme ücreti
  if (d.materials === "firma") c.add("home.materials", "Temizlik malzemesi (ekip getirir)", c.price("home.materials"));
  addExtras(c, d.extras);
}

function addExtras(c: Calc, extras: HomeInput["extras"]) {
  if (!extras) return;
  for (const e of EXTRAS) {
    const qty = n(extras[e.code]);
    if (!qty) continue;
    const unitPrice = c.price(`extra.${e.code}`);
    const label = qty > 1 ? `${e.label} (${qty} ${e.unitLabel} × ${tl(unitPrice)} TL)` : e.label;
    c.add(`extra.${e.code}`, label, qty * unitPrice);
  }
}

// ---------------------------------------------------------------- Otel

const PERIOD_DAYS = { gunluk: 1, haftalik: 7, aylik: 30 } as const;
const PERIOD_LABEL = { gunluk: "gün", haftalik: "hafta", aylik: "ay" } as const;

function quoteHotel(c: Calc, d: HotelInput) {
  const period = d.rentalPeriod ?? "gunluk";
  const count = Math.max(1, n(d.periodCount));
  const days = PERIOD_DAYS[period] * count;
  if (d.dailyRoomCleaning && n(d.roomCount))
    c.add("hotel.room_clean", `Oda temizliği (${n(d.roomCount)} oda × ${days} gün)`, n(d.roomCount) * days * c.price("hotel.room_clean"));
  if (n(d.commonAreaM2))
    c.add("hotel.common_m2_day", `Ortak alan (${n(d.commonAreaM2)} m² × ${days} gün)`, n(d.commonAreaM2) * days * c.price("hotel.common_m2_day"));
  if (n(d.floorCount) > 1)
    c.add("hotel.floor_day", `Kat farkı (${n(d.floorCount) - 1} kat × ${days} gün)`, (n(d.floorCount) - 1) * days * c.price("hotel.floor_day"));
  if (n(d.housekeeperCount))
    c.add(
      `hotel.housekeeper.${period}`,
      `Kat görevlisi (${n(d.housekeeperCount)} kişi × ${count} ${PERIOD_LABEL[period]})`,
      n(d.housekeeperCount) * count * c.price(`hotel.housekeeper.${period}`),
    );
  addTransport(c, d.transportZone);
}

function validateHotel(d: HotelInput): ValidationIssue[] {
  const i: ValidationIssue[] = [];
  if (!n(d.roomCount)) i.push({ field: "roomCount", message: "Oda sayısını girin." });
  if (!d.rentalPeriod) i.push({ field: "rentalPeriod", message: "Günlük, haftalık veya aylık seçin." });
  if (!d.dailyRoomCleaning && !n(d.housekeeperCount) && !n(d.commonAreaM2))
    i.push({ field: "dailyRoomCleaning", message: "En az bir hizmet seçin: oda temizliği, kat görevlisi veya ortak alan." });
  return i;
}

// ---------------------------------------------------------------- İnşaat sonrası

function quoteConstruction(c: Calc, d: ConstructionInput) {
  const type = d.type ?? "kaba";
  const m2 = n(d.squareMeters);
  if (m2) c.add(`construction.m2.${type}`, `${type === "kaba" ? "Kaba" : "İnce"} temizlik (${m2} m²)`, m2 * c.price(`construction.m2.${type}`));
  if (n(d.unitCount)) c.add("construction.unit", `Daire/bina (${n(d.unitCount)})`, n(d.unitCount) * c.price("construction.unit"));
  if (n(d.floorCount) > 1) c.add("construction.floor", `Kat farkı (${n(d.floorCount) - 1} kat)`, (n(d.floorCount) - 1) * c.price("construction.floor"));
  if (n(d.facadeM2)) c.add("construction.facade_m2", `Cephe temizliği (${n(d.facadeM2)} m²)`, n(d.facadeM2) * c.price("construction.facade_m2"));
  if (n(d.windowCount)) c.add("construction.window", `Cam (${n(d.windowCount)} adet)`, n(d.windowCount) * c.price("construction.window"));
  if (n(d.staffCount)) c.add("construction.staff_day", `Ek personel (${n(d.staffCount)} kişi/gün)`, n(d.staffCount) * c.price("construction.staff_day"));
  if (n(d.machineDays)) c.add("construction.machine_day", `Makine (${n(d.machineDays)} gün)`, n(d.machineDays) * c.price("construction.machine_day"));
  addTransport(c, d.transportZone);
}

function validateConstruction(d: ConstructionInput): ValidationIssue[] {
  const i: ValidationIssue[] = [];
  if (!n(d.squareMeters)) i.push({ field: "squareMeters", message: "Toplam metrekareyi girin." });
  if (!d.type) i.push({ field: "type", message: "Kaba veya ince temizlik seçin." });
  return i;
}

// ---------------------------------------------------------------- Rezidans / site

function quoteResidence(c: Calc, d: ResidenceSiteInput) {
  if (n(d.apartmentCount)) c.add("residence.apartment", `Daire (${n(d.apartmentCount)} × aylık)`, n(d.apartmentCount) * c.price("residence.apartment"));
  if (n(d.blockCount)) c.add("residence.block", `Blok (${n(d.blockCount)} × aylık)`, n(d.blockCount) * c.price("residence.block"));
  if (n(d.commonAreaM2)) c.add("residence.common_m2", `Ortak alan (${n(d.commonAreaM2)} m²)`, n(d.commonAreaM2) * c.price("residence.common_m2"));
  if (d.stairsAndElevator && n(d.blockCount))
    c.add("residence.stairs_block", `Merdiven ve asansör (${n(d.blockCount)} blok)`, n(d.blockCount) * c.price("residence.stairs_block"));
  if (n(d.staffCount)) {
    const t = d.staffType ?? "aylik";
    const count = Math.max(1, n(d.periodCount));
    c.add(`residence.staff.${t}`, `Personel (${n(d.staffCount)} kişi × ${count} ${t === "aylik" ? "ay" : "gün"})`, n(d.staffCount) * count * c.price(`residence.staff.${t}`));
  }
  addTransport(c, d.transportZone);
}

function validateResidence(d: ResidenceSiteInput): ValidationIssue[] {
  const i: ValidationIssue[] = [];
  if (!n(d.apartmentCount)) i.push({ field: "apartmentCount", message: "Daire sayısını girin." });
  if (!n(d.blockCount)) i.push({ field: "blockCount", message: "Blok sayısını girin." });
  return i;
}

// ---------------------------------------------------------------- Ofis

function quoteOffice(c: Calc, d: OfficeInput) {
  const f = d.frequency ?? "tek_sefer";
  const visits = c.price(`office.visits.${f}`) || 1;
  const m2 = n(d.squareMeters);
  const fLabel = { tek_sefer: "tek seferlik", gunluk: "günlük", haftalik: "haftalık", aylik: "aylık" }[f];
  if (m2) c.add("office.m2_visit", `Ofis temizliği (${m2} m², ${fLabel}, ${visits} ziyaret)`, m2 * visits * c.price("office.m2_visit"));
  if (n(d.floorCount) > 1)
    c.add("office.floor_visit", `Kat farkı (${n(d.floorCount) - 1} kat × ${visits} ziyaret)`, (n(d.floorCount) - 1) * visits * c.price("office.floor_visit"));
  if (n(d.employeeCount) && f !== "tek_sefer")
    c.add("office.employee_month", `Sarf malzemesi (${n(d.employeeCount)} çalışan)`, n(d.employeeCount) * c.price("office.employee_month"));
  if (n(d.permanentStaffCount))
    c.add("office.staff_month", `Sürekli personel (${n(d.permanentStaffCount)} kişi/ay)`, n(d.permanentStaffCount) * c.price("office.staff_month"));
  addTransport(c, d.transportZone);
}

function validateOffice(d: OfficeInput): ValidationIssue[] {
  const i: ValidationIssue[] = [];
  if (!n(d.squareMeters)) i.push({ field: "squareMeters", message: "Ofis metrekaresini girin." });
  if (!d.frequency) i.push({ field: "frequency", message: "Temizlik sıklığını seçin." });
  return i;
}

// ---------------------------------------------------------------- Genel

export function validate(input: QuoteInput): ValidationIssue[] {
  switch (input.category) {
    case "ev":
      return validateHome(input.data);
    case "otel":
      return validateHotel(input.data);
    case "insaat":
      return validateConstruction(input.data);
    case "rezidans":
      return validateResidence(input.data);
    case "ofis":
      return validateOffice(input.data);
    case "ozel":
      return input.data.kind ? [] : [{ field: "kind", message: "Alan türünü seçin (fabrika, AVM, hastane...)." }];
    case "tekil": {
      const s = SINGLE_SERVICES.find((x) => x.code === input.data.service);
      if (!s) return [{ field: "service", message: "Hizmeti seçin." }];
      const q = n(input.data.quantity);
      return q >= s.min && q <= s.max ? [] : [{ field: "quantity", message: `${s.unitLabel} miktarını ${s.min}–${s.max} arasında girin.` }];
    }
  }
}

/**
 * Fiyat hesaplar. Form eksik olsa bile o ana kadarki ara toplamı döndürür;
 * `issues` boş değilse rezervasyon oluşturulmamalıdır.
 * @param published Yönetici tarifeyi yayınladı mı? false ise arayüz "kesin fiyat değildir" göstermelidir.
 */
export function calculateQuote(input: QuoteInput, prices: PriceTable, published: boolean): QuoteResult {
  const c = new Calc(prices);
  const category: ServiceCategory = input.category;
  switch (input.category) {
    case "ev":
      quoteHome(c, input.data);
      addTransport(c, input.data.transportZone);
      break;
    case "otel":
      quoteHotel(c, input.data);
      break;
    case "insaat":
      quoteConstruction(c, input.data);
      break;
    case "rezidans":
      quoteResidence(c, input.data);
      break;
    case "ofis":
      quoteOffice(c, input.data);
      break;
    case "ozel":
      break;
    case "tekil":
      quoteSingle(c, input.data);
      addTransport(c, input.data.transportZone);
      break;
  }
  return {
    category,
    lines: c.lines,
    total: Math.max(0, c.total),
    published,
    quoteOnly: category === "ozel",
    issues: validate(input),
    missingPrices: [...c.missing],
  };
}

export function formatTL(amount: number): string {
  return `${amount.toLocaleString("tr-TR")} TL`;
}

// ---------------------------------------------------------------- Tek başına hizmet (halı, koltuk, perde, cila)
function quoteSingle(c: Calc, d: SingleInput) {
  const s = SINGLE_SERVICES.find((x) => x.code === d.service);
  const e = EXTRAS.find((x) => x.code === d.service);
  const q = n(d.quantity);
  if (!s || !e || !q) return;
  const unit = c.price(`extra.${e.code}`);
  c.add(`extra.${e.code}`, `${s.title}: ${tl(q)} ${s.unitLabel} × ${tl(unit)} TL`, q * unit);
}
