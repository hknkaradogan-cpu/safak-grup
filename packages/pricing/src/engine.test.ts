import { describe, expect, it } from "vitest";
import { CATALOG, calculateQuote, samplePriceTable, validateStaffRequest, isValidTrPhone } from "./index";

const prices = samplePriceTable();

const base3p1 = {
  residenceType: "daire" as const,
  roomType: "3+1" as const,
  squareMeters: 100,
  salonCount: 1,
  bedroomCount: 3,
  otherRoomCount: 0,
  windowCount: 6,
  bathroomCount: 1,
  toiletCount: 1,
  balconyCount: 1,
  kitchenCount: 1,
  floor: 2,
  hasElevator: true,
  furnished: false,
  condition: "iyi" as const,
  level: "standart" as const,
};

describe("ev fiyat motoru", () => {
  it("şartnamedeki örneği üretir: 3+1, 100 m², cam + balkon + detaylı = 3.150 TL", () => {
    const r = calculateQuote(
      { category: "ev", data: { ...base3p1, level: "detayli", extras: { cam: 1, balkon: 1 } } },
      prices,
      false,
    );
    expect(r.issues).toEqual([]);
    expect(r.total).toBe(3150);
    expect(r.lines.map((l) => l.amount)).toEqual([2500, 300, 200, 150]);
    expect(r.published).toBe(false);
  });

  it("yalnızca oda sayısına göre değil, metrekare ve ek alanlara göre hesaplar", () => {
    const r = calculateQuote(
      { category: "ev", data: { ...base3p1, squareMeters: 120, bathroomCount: 2, windowCount: 8, balconyCount: 2 } },
      prices,
      true,
    );
    // 2500 + 20m²×15 + 1 banyo 250 + 2 cam×30 + 1 balkon 100
    expect(r.total).toBe(2500 + 300 + 250 + 60 + 100);
  });

  it("yönetici fiyatı değiştirince sonuç değişir (3+1: 2.500 → 2.800)", () => {
    const r = calculateQuote({ category: "ev", data: base3p1 }, { ...prices, "home.base.3+1": 2800 }, true);
    expect(r.total).toBe(2800);
  });

  it("villa farkı, asansörsüz kat, eşya ve kirli ev yüzdesi", () => {
    const r = calculateQuote(
      { category: "ev", data: { ...base3p1, residenceType: "villa", floor: 4, hasElevator: false, furnished: true, condition: "kirli" } },
      prices,
      true,
    );
    const sub = 2500 + 500 + 100 + 200; // temel + %20 + 2 kat×50 + eşyalı
    expect(r.total).toBe(sub + Math.round(sub * 0.25));
  });

  it("eksik bilgide uyarı verir", () => {
    const r = calculateQuote({ category: "ev", data: { roomType: "2+1" } }, prices, true);
    expect(r.issues.map((i) => i.field)).toContain("squareMeters");
    expect(r.issues.length).toBeGreaterThan(5);
  });

  it("ulaşım ücreti ekler, fiyat tablosunda olmayan kalemi bildirir", () => {
    const r = calculateQuote({ category: "ev", data: { ...base3p1, transportZone: "uzak" } }, prices, true);
    expect(r.total).toBe(2850);
    const { ["home.base.3+1"]: _, ...without } = prices;
    const r2 = calculateQuote({ category: "ev", data: base3p1 }, without, true);
    expect(r2.missingPrices).toContain("home.base.3+1");
  });
});

describe("diğer kategoriler", () => {
  it("otel: oda + kat görevlisi", () => {
    const r = calculateQuote(
      { category: "otel", data: { roomCount: 10, dailyRoomCleaning: true, housekeeperCount: 2, rentalPeriod: "haftalik", periodCount: 1 } },
      prices,
      true,
    );
    expect(r.total).toBe(10 * 7 * 120 + 2 * 9000);
  });
  it("inşaat: ince temizlik + cephe", () => {
    const r = calculateQuote({ category: "insaat", data: { squareMeters: 200, type: "ince", facadeM2: 50 } }, prices, true);
    expect(r.total).toBe(200 * 35 + 50 * 30);
  });
  it("ofis: haftalık", () => {
    const r = calculateQuote({ category: "ofis", data: { squareMeters: 100, frequency: "haftalik", employeeCount: 10 } }, prices, true);
    expect(r.total).toBe(100 * 4 * 8 + 10 * 50);
  });
  it("rezidans: blok, daire, merdiven", () => {
    const r = calculateQuote({ category: "rezidans", data: { apartmentCount: 40, blockCount: 2, stairsAndElevator: true } }, prices, true);
    expect(r.total).toBe(40 * 150 + 2 * 2000 + 2 * 1500);
  });
  it("özel temizlik yalnızca teklifle", () => {
    const r = calculateQuote({ category: "ozel", data: { kind: "fabrika" } }, prices, true);
    expect(r.quoteOnly).toBe(true);
    expect(r.total).toBe(0);
  });
});

describe("katalog ve personel talebi", () => {
  it("katalog anahtarları benzersiz", () => {
    const keys = CATALOG.map((c) => c.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("telefon doğrulama", () => {
    expect(isValidTrPhone("0532 123 45 67")).toBe(true);
    expect(isValidTrPhone("+905321234567")).toBe(true);
    expect(isValidTrPhone("0212 123 45 67")).toBe(false);
  });
  it("personel talebi eksik alanları bildirir", () => {
    const i = validateStaffRequest({ companyName: "X Otel", positions: [{ position: "kat_gorevlisi", count: 0 }] });
    expect(i.map((x) => x.field)).toEqual(expect.arrayContaining(["phone", "positions", "kvkkConsent"]));
  });
});

import { jobAreas } from "./areas";
describe("iş alanları (alan alan fotoğraf)", () => {
  it("3+1 daire: her oda ayrı alan", () => {
    const a = jobAreas({ category: "ev", data: { roomType: "3+1", salonCount: 1, bedroomCount: 3, bathroomCount: 2, toiletCount: 1, kitchenCount: 1, balconyCount: 2, windowCount: 8 } });
    expect(a).toEqual(["Giriş ve koridor", "Salon", "Yatak odası 1", "Yatak odası 2", "Yatak odası 3", "Mutfak", "Banyo 1", "Banyo 2", "Tuvalet", "Balkon 1", "Balkon 2", "Camlar"]);
  });
  it("diğer kategoriler en az bir alan", () => {
    expect(jobAreas({ category: "ozel", data: {} })).toEqual(["Genel alan"]);
    expect(jobAreas({ category: "rezidans", data: { stairsAndElevator: true } })).toContain("Asansörler");
  });
});

describe("tek başına hizmetler", () => {
  const prices = { "extra.hali": 60, "extra.zemin_cilalama": 40, "extra.koltuk": 150, "extra.perde": 120 };
  it("halı yıkama m² fiyatı", () => {
    const r = calculateQuote({ category: "tekil", data: { service: "hali", quantity: 12 } }, prices, true);
    expect(r.total).toBe(720); expect(r.issues).toEqual([]);
  });
  it("zemin cilalama m² fiyatı", () => {
    expect(calculateQuote({ category: "tekil", data: { service: "zemin_cilalama", quantity: 80 } }, prices, true).total).toBe(3200);
  });
  it("koltuk oturak, perde pencere", () => {
    expect(calculateQuote({ category: "tekil", data: { service: "koltuk", quantity: 7 } }, prices, true).total).toBe(1050);
    expect(calculateQuote({ category: "tekil", data: { service: "perde", quantity: 4 } }, prices, true).total).toBe(480);
  });
  it("miktar sınır dışıysa uyarı", () => {
    expect(calculateQuote({ category: "tekil", data: { service: "hali", quantity: 0 } }, prices, true).issues.length).toBe(1);
  });
});

import { staffEmail } from "./staff";
describe("personel e-postası", () => {
  it("Türkçe harfleri çevirir, ad.soyad yapar", () => {
    expect(staffEmail("Mehmet Demir", "maysafak.com")).toBe("mehmet.demir@maysafak.com");
    expect(staffEmail("Şükrü Çağlar Öztürk", "safakgrup.com")).toBe("sukru.ozturk@safakgrup.com");
    expect(staffEmail("İsmail", "@maysafak.com")).toBe("ismail@maysafak.com");
    expect(staffEmail("Ayşe Kaya", "maysafak.com", 2)).toBe("ayse.kaya2@maysafak.com");
  });
});

import { isValidTcNo, isValidTrIban, validateInsurance } from "./staff";
describe("sigorta bilgileri", () => {
  it("T.C. kimlik no kontrol basamakları", () => {
    expect(isValidTcNo("10000000146")).toBe(true);
    expect(isValidTcNo("10000000147")).toBe(false);
    expect(isValidTcNo("01234567890")).toBe(false);
  });
  it("TR IBAN mod 97", () => {
    expect(isValidTrIban("TR33 0006 1005 1978 6457 8413 26")).toBe(true);
    expect(isValidTrIban("TR33 0006 1005 1978 6457 8413 27")).toBe(false);
  });
  it("eksik form alanları raporlanır", () => {
    const e = validateInsurance({ tc_no: "10000000146", birth_date: "01.01.1990", birth_place: "Sivas", father_name: "Ali", mother_name: "Ayşe", address: "Kadıköy Caferağa Mah. No 5", emergency_name: "Fatma Demir", emergency_phone: "05321112233" });
    expect(e).toEqual({});
    expect(Object.keys(validateInsurance({}))).toContain("tc_no");
  });
});

import { quoteStaffHire } from "./staff";
describe("personel kiralama ve malzeme", () => {
  it("8 saat üstü ek mesai", () => {
    const p = { "staffhire.day.temizlik_personeli": 1300, "staffhire.overtime": 200, "staffhire.month_days": 26 };
    const tam = quoteStaffHire({ positions: [{ position: "temizlik_personeli", count: 2 }], durationValue: 5, durationUnit: "gun", dailyHours: 8 }, p);
    expect(tam.total).toBe(13000); expect(tam.overtimeHours).toBe(0);
    const on = quoteStaffHire({ positions: [{ position: "temizlik_personeli", count: 2 }], durationValue: 5, durationUnit: "gun", dailyHours: 10 }, p);
    expect(on.overtimeTotal).toBe(4000); expect(on.total).toBe(17000);
    expect(quoteStaffHire({ positions: [{ position: "temizlik_personeli", count: 1 }], durationValue: 1, durationUnit: "ay", dailyHours: 8 }, p).total).toBe(33800);
  });
  it("evde malzeme yoksa ücret eklenir", () => {
    const base = { residenceType: "daire", roomType: "1+1", squareMeters: 60, condition: "iyi", level: "standart", hasElevator: true, floor: 1 } as const;
    const prices = { ...Object.fromEntries(CATALOG.map((c) => [c.key, c.sample])) };
    const a = calculateQuote({ category: "ev", data: { ...base, materials: "musteri" } }, prices, true).total;
    const b = calculateQuote({ category: "ev", data: { ...base, materials: "firma" } }, prices, true).total;
    expect(b - a).toBe(250);
  });
});

describe("saatlik yardımcı", () => {
  it("saat × saat ücreti", () => {
    const r = calculateQuote({ category: "tekil", data: { service: "yardimci", quantity: 8 } }, { "single.yardimci": 250 }, true);
    expect(r.total).toBe(2000); expect(r.lines[0].label).toContain("tam gün");
  });
});
