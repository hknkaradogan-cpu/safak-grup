import { CATEGORIES16 } from "./catalog16";
import { SINGLE_SERVICES, type ServiceCategory, type SingleServiceCode } from "@safak/pricing";
import type { IconName } from "@/components/ui";

export interface Svc { code: ServiceCategory; slug: string; title: string; short: string; icon: IconName; intro: string; includes: string[] }

export const SERVICES: Svc[] = [
  { code: "ev", slug: "ev-daire-temizligi", title: "Ev & Daire Temizliği", short: "Evinizi tanımlayın, fiyatınızı anında görün.", icon: "home",
    intro: "Ev ve rezidanslarınız için profesyonel temizlik. Fiyat yalnızca oda sayısına göre değil; metrekare, cam, banyo, balkon ve evinizin durumuna göre kalem kalem hesaplanır.",
    includes: ["Toz alma ve silme", "Zemin temizliği", "Banyo ve mutfak temizliği", "Cam temizliği", "Kapı, pervaz, priz temizliği"] },
  { code: "otel", slug: "otel-temizligi", title: "Otel Temizliği", short: "Oda temizliği, kat görevlisi, ortak alan.", icon: "bed",
    intro: "Otelinizin oda ve kat sayısına göre günlük oda temizliği, kat görevlisi desteği ve ortak alan temizliği. Günlük, haftalık veya aylık.",
    includes: ["Oda ve banyo temizliği", "Yatak düzeni", "Lobi ve koridorlar", "Kat görevlisi temini"] },
  { code: "insaat", slug: "insaat-sonrasi-temizlik", title: "İnşaat Sonrası", short: "Kaba ve ince temizlik, cam ve cephe.", icon: "construct",
    intro: "Yeni bina ve tadilat sonrası toz, harç, boya ve silikon kalıntılarını özel ekipmanla temizliyor, alanı teslime hazırlıyoruz.",
    includes: ["Kaba ve ince temizlik", "Cam ve doğrama", "Cephe temizliği", "Makine desteği"] },
  { code: "rezidans", slug: "rezidans-site-temizligi", title: "Rezidans & Site", short: "Blok, merdiven, asansör, ortak alan.", icon: "business",
    intro: "Site ve rezidans yönetimleri için düzenli, denetlenebilir temizlik planı ve sürekli saha personeli.",
    includes: ["Merdiven ve kat holleri", "Asansör", "Lobi ve otopark", "Sürekli personel"] },
  { code: "ofis", slug: "ofis-kurumsal-temizlik", title: "Ofis & Kurumsal", short: "Günlük, haftalık, aylık; sürekli personel.", icon: "briefcase",
    intro: "Ofis metrekaresi, kat ve çalışan sayısına göre mesai içi veya dışı düzenli temizlik.",
    includes: ["Çalışma alanları", "Mutfak ve dinlenme alanı", "Islak hacimler", "Toplantı odaları"] },
  { code: "ozel", slug: "ozel-temizlik-hizmetleri", title: "Özel Temizlik", short: "Fabrika, AVM, hastane, okul, depo, dış cephe.", icon: "sparkles",
    intro: "Endüstriyel ve özel alanlarda yerinde keşif sonrası ekipman ve personel planıyla kurumsal teklif.",
    includes: ["Fabrika ve üretim alanı", "AVM ve mağaza", "Hastane ve okul", "Depo ve dış cephe"] },
];
export const svcByCode = (c: string) => SERVICES.find((s) => s.code === c);

/** Tek başına alınabilen hizmetler: her biri kendi birim fiyatıyla (yönetici "Fiyatları düzenle"den yazar) */
export interface Single { code: SingleServiceCode; slug: string; title: string; unitLabel: string; priceKey: string; icon: IconName; intro: string; includes: string[]; min: number; max: number; step: number; start: number }
const INFO: Partial<Record<SingleServiceCode, { slug: string; icon: IconName; intro: string; includes: string[] }>> = {
  yardimci: { slug: "yardimci", icon: "time", intro: "Evinize saatlik veya günlük temizlik yardımcısı gelir. En az 2 saat; 8 saat seçerseniz tam gün çalışır. Fiyat saat ücreti üzerinden hesaplanır.", includes: ["Ev işlerinde genel yardım", "Toz alma, silme, süpürme", "Mutfak ve banyo temizliği", "Ütü ve düzenleme (istenirse)"] },
  zemin_cilalama: { slug: "zemin-cilalama", icon: "color-wand", intro: "Parke, mermer, karo ve laminant zeminler için temizlik, cila ve parlatma. Fiyat cilalanacak alanın metrekaresine göre hesaplanır.", includes: ["Zemin ön temizliği", "Uygun cila uygulaması", "Makine ile parlatma", "Mobilya koruma"] },
  hali: { slug: "hali-yikama", icon: "grid", intro: "Halılarınız evden alınır, yıkanıp kurutulur, teslim edilir. Fiyat halının metrekaresine göre hesaplanır.", includes: ["Adresten alma ve teslim", "Leke ön işlemi", "Makinede yıkama", "Kurutma ve paketleme"] },
  koltuk: { slug: "koltuk-yikama", icon: "bed", intro: "Koltuk ve kanepeleriniz yerinde, buharlı ve vakumlu makineyle yıkanır. Fiyat oturak sayısına göre hesaplanır (3'lü kanepe = 3 oturak).", includes: ["Yerinde yıkama", "Leke çıkarma", "Vakumla hızlı kuruma", "Kumaşa uygun şampuan"] },
  perde: { slug: "perde-yikama", icon: "albums", intro: "Perdeleriniz sökülür, yıkanır, ütülenip yerine takılır. Fiyat pencere sayısına göre hesaplanır.", includes: ["Sökme ve takma", "Kumaşa uygun yıkama", "Ütü", "Tül ve fon perde"] },
};
export const SINGLES: Single[] = SINGLE_SERVICES.map((s) => {
  const c = CATEGORIES16.find((x) => x.target.type === "tekil" && x.target.code === s.code);
  return { ...s, ...(INFO[s.code] ?? { slug: c?.slug ?? s.code, icon: c?.icon ?? "sparkles", intro: c?.intro ?? "", includes: c?.includes ?? [] }) };
});
export const singleByCode = (c: string) => SINGLES.find((s) => s.code === c);
