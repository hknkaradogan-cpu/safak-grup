// Fiyat kalemleri kataloğu.
// Buradaki "sample" değerleri yalnızca ÖRNEKTİR. Veritabanına "taslak" olarak yüklenir ve
// yönetici "Tarifeyi yayınla" diyene kadar müşteriye kesin fiyat olarak gösterilmez.

import type { CleaningLevel, ExtraCode, HomeCondition, ResidenceType, RoomType } from "./types";

export type PriceUnit = "TL" | "TL/m²" | "TL/adet" | "TL/kat" | "TL/gün" | "TL/ay" | "TL/hafta" | "%" | "adet" | "m²" | "TL/saat" | "gün";

export interface CatalogItem {
  key: string;
  group: string;
  label: string;
  unit: PriceUnit;
  sample: number;
}

export const ROOM_TYPES: RoomType[] = ["1+0", "1+1", "2+1", "3+1", "4+1", "5+1"];
export const RESIDENCE_TYPES: { code: ResidenceType; label: string }[] = [
  { code: "daire", label: "Daire" },
  { code: "villa", label: "Villa" },
  { code: "mustakil", label: "Müstakil ev" },
  { code: "dubleks", label: "Dubleks" },
];
export const CONDITIONS: { code: HomeCondition; label: string }[] = [
  { code: "iyi", label: "Temiz / bakımlı" },
  { code: "orta", label: "Orta" },
  { code: "kirli", label: "Kirli" },
  { code: "cok_kirli", label: "Çok kirli" },
];
export const LEVELS: { code: CleaningLevel; label: string }[] = [
  { code: "standart", label: "Standart temizlik" },
  { code: "detayli", label: "Detaylı temizlik" },
  { code: "bos_ev", label: "Boş ev temizliği" },
];

/** Hizmetler bölümünde tek başına satılan hizmetler. Fiyatı ek hizmet tablosundaki aynı anahtardan okunur
 *  (yönetici bir kez yazar: hem ev temizliğine ek, hem tek başına hizmet için geçerli). */
export const SINGLE_SERVICES: { code: "hali" | "koltuk" | "perde" | "zemin_cilalama" | "yardimci" | "yatak" | "cam" | "zemin" | "parke" | "mutfak" | "banyo" | "merdiven" | "mermer"; title: string; unitLabel: string; min: number; max: number; step: number; start: number; priceKey: string }[] = [
  { code: "yardimci", title: "Saatlik – Günlük Yardımcı", unitLabel: "saat", min: 2, max: 12, step: 1, start: 4, priceKey: "single.yardimci" },
  { code: "zemin_cilalama", title: "Zemin Cilalama", unitLabel: "m²", min: 5, max: 5000, step: 5, start: 50, priceKey: "extra.zemin_cilalama" },
  { code: "hali", title: "Halı Yıkama", unitLabel: "m²", min: 1, max: 1000, step: 1, start: 10, priceKey: "extra.hali" },
  { code: "koltuk", title: "Koltuk Yıkama", unitLabel: "oturak", min: 1, max: 60, step: 1, start: 7, priceKey: "extra.koltuk" },
  { code: "perde", title: "Perde Yıkama", unitLabel: "pencere", min: 1, max: 60, step: 1, start: 4, priceKey: "extra.perde" },
  { code: "yatak", title: "Yatak ve Baza Temizliği", unitLabel: "adet", min: 1, max: 20, step: 1, start: 1, priceKey: "extra.yatak" },
  { code: "cam", title: "Cam Silme ve Cam Temizliği", unitLabel: "pencere", min: 1, max: 300, step: 1, start: 8, priceKey: "single.cam" },
  { code: "zemin", title: "Zemin Temizliği", unitLabel: "m²", min: 10, max: 10000, step: 10, start: 80, priceKey: "single.zemin" },
  { code: "parke", title: "Parke Cilalama ve Parlatma", unitLabel: "m²", min: 5, max: 5000, step: 5, start: 40, priceKey: "single.parke" },
  { code: "mutfak", title: "Detaylı Mutfak Temizliği", unitLabel: "mutfak", min: 1, max: 5, step: 1, start: 1, priceKey: "single.mutfak" },
  { code: "banyo", title: "Banyo ve Tuvalet Temizliği", unitLabel: "adet", min: 1, max: 10, step: 1, start: 1, priceKey: "single.banyo" },
  { code: "merdiven", title: "Merdiven Temizliği", unitLabel: "kat", min: 1, max: 80, step: 1, start: 5, priceKey: "single.merdiven" },
  { code: "mermer", title: "Mermer ve Granit Cilalama", unitLabel: "m²", min: 5, max: 5000, step: 5, start: 30, priceKey: "single.mermer" },
];

export const EXTRAS: { code: ExtraCode; label: string; unitLabel: string; unit: PriceUnit; sample: number }[] = [
  { code: "koltuk", label: "Koltuk yıkama", unitLabel: "oturak", unit: "TL/adet", sample: 150 },
  { code: "hali", label: "Halı yıkama", unitLabel: "m²", unit: "TL/m²", sample: 60 },
  { code: "yatak", label: "Yatak temizliği", unitLabel: "adet", unit: "TL/adet", sample: 400 },
  { code: "perde", label: "Perde yıkama", unitLabel: "pencere", unit: "TL/adet", sample: 120 },
  { code: "firin", label: "Fırın temizliği", unitLabel: "adet", unit: "TL/adet", sample: 250 },
  { code: "buzdolabi", label: "Buzdolabı temizliği", unitLabel: "adet", unit: "TL/adet", sample: 250 },
  { code: "cam", label: "Cam temizliği (detaylı, iç-dış)", unitLabel: "takım", unit: "TL", sample: 200 },
  { code: "balkon", label: "Balkon temizliği (detaylı)", unitLabel: "takım", unit: "TL", sample: 150 },
  { code: "mutfak_dolabi", label: "Mutfak dolabı temizliği (iç)", unitLabel: "takım", unit: "TL", sample: 300 },
  { code: "insaat_kalintisi", label: "İnşaat kalıntısı temizliği", unitLabel: "m²", unit: "TL/m²", sample: 25 },
  { code: "zemin_cilalama", label: "Zemin cilalama", unitLabel: "m²", unit: "TL/m²", sample: 40 },
];

const roomSamples: Record<RoomType, { base: number; m2: number }> = {
  "1+0": { base: 1200, m2: 40 },
  "1+1": { base: 1500, m2: 60 },
  "2+1": { base: 2000, m2: 85 },
  "3+1": { base: 2500, m2: 100 },
  "4+1": { base: 3000, m2: 140 },
  "5+1": { base: 3500, m2: 180 },
};

/** Personel kiralama örnek günlük ücretleri (kodlar staff.ts STAFF_POSITIONS ile aynı) */
const HIRE_SAMPLES = [
  { code: "kat_gorevlisi", label: "Kat görevlisi", sample: 1400 }, { code: "meydanci", label: "Meydancı", sample: 1300 },
  { code: "temizlik_personeli", label: "Temizlik personeli", sample: 1300 }, { code: "cam_temizleme", label: "Cam temizleme personeli", sample: 1600 },
  { code: "ofis_temizlik", label: "Ofis temizlik personeli", sample: 1300 }, { code: "ekip_sefi", label: "Ekip şefi", sample: 1900 },
  { code: "temizlik_muduru", label: "Temizlik müdürü", sample: 2600 }, { code: "endustriyel", label: "Endüstriyel temizlik personeli", sample: 1700 },
];

export const CATALOG: CatalogItem[] = [
  // --- Ev ve daire: temel fiyat ve dahil metrekare
  ...ROOM_TYPES.flatMap((r) => [
    { key: `home.base.${r}`, group: "Ev – Temel fiyat", label: `${r} temel fiyat`, unit: "TL" as const, sample: roomSamples[r].base },
    { key: `home.ref_m2.${r}`, group: "Ev – Temel fiyat", label: `${r} temel fiyata dahil m²`, unit: "m²" as const, sample: roomSamples[r].m2 },
  ]),
  { key: "home.m2_extra", group: "Ev – Ek alanlar", label: "Dahil m² üzerindeki her m²", unit: "TL/m²", sample: 15 },
  { key: "home.type_pct.daire", group: "Ev – Konut tipi", label: "Daire farkı", unit: "%", sample: 0 },
  { key: "home.type_pct.villa", group: "Ev – Konut tipi", label: "Villa farkı", unit: "%", sample: 20 },
  { key: "home.type_pct.mustakil", group: "Ev – Konut tipi", label: "Müstakil ev farkı", unit: "%", sample: 10 },
  { key: "home.type_pct.dubleks", group: "Ev – Konut tipi", label: "Dubleks farkı", unit: "%", sample: 15 },
  { key: "home.included.salon", group: "Ev – Dahil adetler", label: "Temel fiyata dahil salon", unit: "adet", sample: 1 },
  { key: "home.included.window", group: "Ev – Dahil adetler", label: "Temel fiyata dahil cam", unit: "adet", sample: 6 },
  { key: "home.included.bathroom", group: "Ev – Dahil adetler", label: "Temel fiyata dahil banyo", unit: "adet", sample: 1 },
  { key: "home.included.toilet", group: "Ev – Dahil adetler", label: "Temel fiyata dahil tuvalet", unit: "adet", sample: 1 },
  { key: "home.included.balcony", group: "Ev – Dahil adetler", label: "Temel fiyata dahil balkon", unit: "adet", sample: 1 },
  { key: "home.included.kitchen", group: "Ev – Dahil adetler", label: "Temel fiyata dahil mutfak", unit: "adet", sample: 1 },
  { key: "home.extra.salon", group: "Ev – Ek alanlar", label: "Ek salon", unit: "TL/adet", sample: 250 },
  { key: "home.extra.bedroom", group: "Ev – Ek alanlar", label: "Ek yatak odası", unit: "TL/adet", sample: 200 },
  { key: "home.extra.other_room", group: "Ev – Ek alanlar", label: "Diğer oda (çalışma, kiler vb.)", unit: "TL/adet", sample: 150 },
  { key: "home.extra.window", group: "Ev – Ek alanlar", label: "Ek cam", unit: "TL/adet", sample: 30 },
  { key: "home.extra.bathroom", group: "Ev – Ek alanlar", label: "Ek banyo", unit: "TL/adet", sample: 250 },
  { key: "home.extra.toilet", group: "Ev – Ek alanlar", label: "Ek tuvalet", unit: "TL/adet", sample: 120 },
  { key: "home.extra.balcony", group: "Ev – Ek alanlar", label: "Ek balkon", unit: "TL/adet", sample: 100 },
  { key: "home.extra.kitchen", group: "Ev – Ek alanlar", label: "Ek mutfak", unit: "TL/adet", sample: 300 },
  { key: "home.floor_no_elevator", group: "Ev – Ek alanlar", label: "Asansörsüz, 2. kat üzeri her kat", unit: "TL/kat", sample: 50 },
  { key: "home.furnished", group: "Ev – Ek alanlar", label: "Eşyalı ev farkı", unit: "TL", sample: 200 },
  { key: "home.materials", group: "Ev – Ek alanlar", label: "Temizlik malzemesi ekip getirirse", unit: "TL", sample: 250 },
  { key: "home.condition_pct.iyi", group: "Ev – Temizlik durumu", label: "Temiz / bakımlı", unit: "%", sample: 0 },
  { key: "home.condition_pct.orta", group: "Ev – Temizlik durumu", label: "Orta", unit: "%", sample: 10 },
  { key: "home.condition_pct.kirli", group: "Ev – Temizlik durumu", label: "Kirli", unit: "%", sample: 25 },
  { key: "home.condition_pct.cok_kirli", group: "Ev – Temizlik durumu", label: "Çok kirli", unit: "%", sample: 50 },
  { key: "home.level.standart", group: "Ev – Temizlik seviyesi", label: "Standart temizlik", unit: "TL", sample: 0 },
  { key: "home.level.detayli", group: "Ev – Temizlik seviyesi", label: "Detaylı temizlik", unit: "TL", sample: 300 },
  { key: "home.level.bos_ev", group: "Ev – Temizlik seviyesi", label: "Boş ev temizliği", unit: "TL", sample: 400 },

  { key: "single.yardimci", group: "Saatlik – günlük yardımcı", label: "Yardımcı (saat başı; 8 saat = 1 gün)", unit: "TL/saat", sample: 250 },
  { key: "single.cam", group: "Tek hizmetler", label: "Cam Silme ve Cam Temizliği (pencere)", unit: "TL/adet", sample: 60 },
  { key: "single.zemin", group: "Tek hizmetler", label: "Zemin Temizliği (m²)", unit: "TL/m²", sample: 20 },
  { key: "single.parke", group: "Tek hizmetler", label: "Parke Cilalama ve Parlatma (m²)", unit: "TL/m²", sample: 55 },
  { key: "single.mutfak", group: "Tek hizmetler", label: "Detaylı Mutfak Temizliği (mutfak)", unit: "TL/adet", sample: 900 },
  { key: "single.banyo", group: "Tek hizmetler", label: "Banyo ve Tuvalet Temizliği (adet)", unit: "TL/adet", sample: 450 },
  { key: "single.merdiven", group: "Tek hizmetler", label: "Merdiven Temizliği (kat)", unit: "TL/kat", sample: 150 },
  { key: "single.mermer", group: "Tek hizmetler", label: "Mermer ve Granit Cilalama (m²)", unit: "TL/m²", sample: 90 },
  // --- Personel kiralama: 8 saatlik gün ücreti + 8 saati aşan her saat için ek mesai
  ...HIRE_SAMPLES.map((p) => ({ key: `staffhire.day.${p.code}`, group: "Personel kiralama", label: `${p.label} (kişi / 8 saatlik gün)`, unit: "TL/gün" as const, sample: p.sample })),
  { key: "staffhire.overtime", group: "Personel kiralama", label: "Ek mesai (8 saati aşan her saat, kişi başı)", unit: "TL/saat", sample: 200 },
  { key: "staffhire.month_days", group: "Personel kiralama", label: "Bir ayda çalışılan gün", unit: "gün", sample: 26 },
  // --- Ek hizmetler
  ...EXTRAS.map((e) => ({ key: `extra.${e.code}`, group: "Halı, koltuk, perde, cila ve ek hizmetler", label: `${e.label} (${e.unitLabel})`, unit: e.unit, sample: e.sample })),

  // --- Ulaşım bölgeleri (yönetici yeni bölge ekleyebilir: transport.zone.<kod>)
  { key: "transport.zone.merkez", group: "Ulaşım", label: "Merkez ilçeler", unit: "TL", sample: 0 },
  { key: "transport.zone.yakin", group: "Ulaşım", label: "Yakın ilçeler", unit: "TL", sample: 150 },
  { key: "transport.zone.uzak", group: "Ulaşım", label: "Uzak ilçeler", unit: "TL", sample: 350 },
  { key: "transport.zone.sehir_disi", group: "Ulaşım", label: "Şehir dışı", unit: "TL", sample: 1000 },

  // --- Otel
  { key: "hotel.room_clean", group: "Otel", label: "Oda temizliği (oda başı, günlük)", unit: "TL/adet", sample: 120 },
  { key: "hotel.common_m2_day", group: "Otel", label: "Ortak alan (m² başı, günlük)", unit: "TL/m²", sample: 2 },
  { key: "hotel.floor_day", group: "Otel", label: "1. kat üzeri her kat (günlük)", unit: "TL/kat", sample: 100 },
  { key: "hotel.housekeeper.gunluk", group: "Otel", label: "Kat görevlisi (kişi/gün)", unit: "TL/gün", sample: 1500 },
  { key: "hotel.housekeeper.haftalik", group: "Otel", label: "Kat görevlisi (kişi/hafta)", unit: "TL/hafta", sample: 9000 },
  { key: "hotel.housekeeper.aylik", group: "Otel", label: "Kat görevlisi (kişi/ay)", unit: "TL/ay", sample: 35000 },

  // --- İnşaat sonrası
  { key: "construction.m2.kaba", group: "İnşaat sonrası", label: "Kaba temizlik (m²)", unit: "TL/m²", sample: 20 },
  { key: "construction.m2.ince", group: "İnşaat sonrası", label: "İnce temizlik (m²)", unit: "TL/m²", sample: 35 },
  { key: "construction.unit", group: "İnşaat sonrası", label: "Daire/bina başı organizasyon", unit: "TL/adet", sample: 300 },
  { key: "construction.floor", group: "İnşaat sonrası", label: "1. kat üzeri her kat", unit: "TL/kat", sample: 200 },
  { key: "construction.facade_m2", group: "İnşaat sonrası", label: "Cephe temizliği (m²)", unit: "TL/m²", sample: 30 },
  { key: "construction.window", group: "İnşaat sonrası", label: "Cam (adet)", unit: "TL/adet", sample: 40 },
  { key: "construction.staff_day", group: "İnşaat sonrası", label: "Ek personel (kişi/gün)", unit: "TL/gün", sample: 1500 },
  { key: "construction.machine_day", group: "İnşaat sonrası", label: "Makine (gün)", unit: "TL/gün", sample: 1000 },

  // --- Rezidans ve site (aylık)
  { key: "residence.apartment", group: "Rezidans ve site", label: "Daire başı (aylık)", unit: "TL/ay", sample: 150 },
  { key: "residence.block", group: "Rezidans ve site", label: "Blok başı (aylık)", unit: "TL/ay", sample: 2000 },
  { key: "residence.common_m2", group: "Rezidans ve site", label: "Ortak alan (m², aylık)", unit: "TL/m²", sample: 10 },
  { key: "residence.stairs_block", group: "Rezidans ve site", label: "Merdiven + asansör (blok, aylık)", unit: "TL/ay", sample: 1500 },
  { key: "residence.staff.gunluk", group: "Rezidans ve site", label: "Personel (kişi/gün)", unit: "TL/gün", sample: 1500 },
  { key: "residence.staff.aylik", group: "Rezidans ve site", label: "Personel (kişi/ay)", unit: "TL/ay", sample: 35000 },

  // --- Ofis
  { key: "office.m2_visit", group: "Ofis ve kurumsal", label: "Ofis m² (ziyaret başı)", unit: "TL/m²", sample: 8 },
  { key: "office.floor_visit", group: "Ofis ve kurumsal", label: "1. kat üzeri her kat (ziyaret başı)", unit: "TL/kat", sample: 100 },
  { key: "office.employee_month", group: "Ofis ve kurumsal", label: "Çalışan başı sarf (aylık)", unit: "TL/ay", sample: 50 },
  { key: "office.staff_month", group: "Ofis ve kurumsal", label: "Sürekli personel (kişi/ay)", unit: "TL/ay", sample: 35000 },
  { key: "office.visits.tek_sefer", group: "Ofis ve kurumsal", label: "Tek seferlik: ziyaret sayısı", unit: "adet", sample: 1 },
  { key: "office.visits.gunluk", group: "Ofis ve kurumsal", label: "Günlük: aylık ziyaret sayısı", unit: "adet", sample: 22 },
  { key: "office.visits.haftalik", group: "Ofis ve kurumsal", label: "Haftalık: aylık ziyaret sayısı", unit: "adet", sample: 4 },
  { key: "office.visits.aylik", group: "Ofis ve kurumsal", label: "Aylık: aylık ziyaret sayısı", unit: "adet", sample: 1 },
];

/** Katalogdaki örnek değerlerden bir fiyat tablosu üretir (test ve taslak için). */
export function samplePriceTable(): Record<string, number> {
  return Object.fromEntries(CATALOG.map((c) => [c.key, c.sample]));
}
