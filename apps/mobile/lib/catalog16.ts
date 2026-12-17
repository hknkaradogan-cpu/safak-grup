// MAY ŞAFAK GRUP – 16 hizmet kategorisi. Her birinin kendi görseli (assets/images/services), kendi sayfası
// (/servis/[slug]) ve kendi fiyat hesaplaması vardır. Yönetici "Fotoğraflar"dan her hizmete kendi fotoğraflarını ekleyebilir.
import type { ImageSourcePropType } from "react-native";
import type { ServiceCategory, SingleServiceCode } from "@safak/pricing";
import type { IconName } from "@/components/ui";

/* eslint-disable @typescript-eslint/no-require-imports */
export interface Category16 {
  slug: string; title: string; icon: IconName; image: ImageSourcePropType;
  intro: string; benefits: string[]; includes: string[];
  /** Fiyat: birim fiyatlı tek hizmet ya da ayrıntılı fiyat sihirbazı */
  target: { type: "tekil"; code: SingleServiceCode } | { type: "sihirbaz"; k: ServiceCategory; seviye?: string };
  keywords: string;
}

export const CATEGORIES16: Category16[] = [
  { slug: "ev-temizligi", title: "Ev Temizliği", icon: "home", image: require("../assets/images/services/ev-temizligi.webp"), keywords: "ev daire konut villa genel",
    intro: "Evinizin oda sayısını, metrekaresini, cam, banyo ve balkon sayısını girin; fiyatınız kalem kalem anında çıksın.",
    benefits: ["Fiyat oda ve metrekareye göre anında", "Eşyalı / boş ev seçeneği", "Malzemeyi ekip getirebilir"], includes: ["Toz alma ve silme", "Zemin temizliği", "Banyo ve mutfak", "Cam ve kapılar"], target: { type: "sihirbaz", k: "ev" } },
  { slug: "ofis-temizligi", title: "Ofis Temizliği", icon: "briefcase", image: require("../assets/images/services/ofis-temizligi.webp"), keywords: "ofis işyeri kurumsal büro",
    intro: "Ofis metrekaresi, kat ve çalışan sayısına göre mesai içi veya dışı düzenli temizlik.",
    benefits: ["Günlük, haftalık veya aylık plan", "Sürekli personel seçeneği", "Mesai dışında çalışma"], includes: ["Çalışma alanları", "Toplantı odaları", "Mutfak ve dinlenme alanı", "Islak hacimler"], target: { type: "sihirbaz", k: "ofis" } },
  { slug: "hali-yikama", title: "Halı Yıkama", icon: "grid", image: require("../assets/images/services/hali-yikama.webp"), keywords: "halı kilim yolluk",
    intro: "Halılarınız adresinizden alınır, makinede yıkanıp kurutulur ve geri teslim edilir. Fiyat metrekareye göredir.",
    benefits: ["Adresten alma ve teslim", "Lekeye özel ön işlem", "Hızlı kuruma"], includes: ["Toz alma", "Şampuanlı yıkama", "Durulama ve kurutma", "Paketleme"], target: { type: "tekil", code: "hali" } },
  { slug: "koltuk-yikama", title: "Koltuk Yıkama", icon: "bed", image: require("../assets/images/services/koltuk-yikama.webp"), keywords: "koltuk kanepe sandalye",
    intro: "Koltuk ve kanepeleriniz yerinde, vakumlu makineyle yıkanır. Fiyat oturak sayısına göredir (3'lü kanepe = 3 oturak).",
    benefits: ["Yerinde yıkama", "Kumaşa uygun şampuan", "Vakumla hızlı kuruma"], includes: ["Leke çıkarma", "Derin yıkama", "Koku giderme"], target: { type: "tekil", code: "koltuk" } },
  { slug: "yatak-baza", title: "Yatak ve Baza Temizliği", icon: "bed-outline", image: require("../assets/images/services/yatak-baza.webp"), keywords: "yatak baza akar yatak başlığı",
    intro: "Yatak, baza ve yatak başlıkları yerinde derinlemesine temizlenir; akar ve tozdan arındırılır.",
    benefits: ["Akar ve toza karşı", "Leke çıkarma", "Hızlı kuruma"], includes: ["Vakumlu derin temizlik", "Leke işlemi", "Baza ve başlık temizliği"], target: { type: "tekil", code: "yatak" } },
  { slug: "perde-yikama", title: "Perde Yıkama", icon: "albums", image: require("../assets/images/services/perde-yikama.webp"), keywords: "perde tül fon stor",
    intro: "Perdeleriniz sökülür, kumaşa uygun yıkanır, ütülenip yerine takılır. Fiyat pencere sayısına göredir.",
    benefits: ["Sökme ve takma dahil", "Kumaşa uygun yıkama", "Ütülü teslim"], includes: ["Tül ve fon perde", "Söküm / takım", "Ütü"], target: { type: "tekil", code: "perde" } },
  { slug: "cam-silme", title: "Cam Silme ve Cam Temizliği", icon: "browsers", image: require("../assets/images/services/cam-silme.webp"), keywords: "cam pencere vitrin silme",
    intro: "İç ve dış camlar, çerçeve ve pervazlarla birlikte iz bırakmadan temizlenir. Fiyat pencere sayısına göredir.",
    benefits: ["İz bırakmayan temizlik", "Çerçeve ve pervaz dahil", "Güvenli ekipman"], includes: ["İç ve dış cam", "Çerçeve", "Pervaz ve ray"], target: { type: "tekil", code: "cam" } },
  { slug: "zemin-temizligi", title: "Zemin Temizliği", icon: "sparkles", image: require("../assets/images/services/zemin-temizligi.webp"), keywords: "zemin yer fayans makine",
    intro: "Ev, ofis ve ortak alan zeminleri makine ile derinlemesine temizlenir. Fiyat metrekareye göredir.",
    benefits: ["Makine ile derin temizlik", "Her zemin türüne uygun", "Kaymaz, kokusuz ürünler"], includes: ["Süpürme", "Makineli yıkama", "Kurutma"], target: { type: "tekil", code: "zemin" } },
  { slug: "parke-cilalama", title: "Parke Cilalama ve Parlatma", icon: "color-wand", image: require("../assets/images/services/parke-cilalama.webp"), keywords: "parke laminant cila parlatma",
    intro: "Parke ve laminant zeminleriniz temizlenip cilalanır, ilk günkü parlaklığına kavuşur. Fiyat metrekareye göredir.",
    benefits: ["Çizik görünümünü azaltır", "Uzun ömürlü koruma", "Mobilya koruma dahil"], includes: ["Ön temizlik", "Cila uygulaması", "Makine ile parlatma"], target: { type: "tekil", code: "parke" } },
  { slug: "insaat-sonrasi", title: "İnşaat Sonrası Temizlik", icon: "construct", image: require("../assets/images/services/insaat-sonrasi.webp"), keywords: "inşaat tadilat boya harç",
    intro: "Toz, harç, boya ve silikon kalıntıları özel ekipmanla temizlenir, alan teslime hazırlanır.",
    benefits: ["Kaba ve ince temizlik", "Cam ve doğrama", "Makine desteği"], includes: ["Moloz ve toz", "Boya ve silikon", "Cam ve doğrama", "Zemin"], target: { type: "sihirbaz", k: "insaat" } },
  { slug: "mutfak-temizligi", title: "Detaylı Mutfak Temizliği", icon: "restaurant", image: require("../assets/images/services/mutfak-temizligi.webp"), keywords: "mutfak dolap fırın davlumbaz ocak",
    intro: "Dolap içleri, fırın, ocak, davlumbaz ve tezgahlar yağ ve kireçten arındırılır.",
    benefits: ["Yağ ve kireç sökme", "Dolap içi dahil", "Gıdaya uygun ürünler"], includes: ["Dolap içi ve dışı", "Fırın ve ocak", "Davlumbaz", "Tezgah ve fayans"], target: { type: "tekil", code: "mutfak" } },
  { slug: "banyo-temizligi", title: "Banyo ve Tuvalet Temizliği", icon: "water", image: require("../assets/images/services/banyo-temizligi.webp"), keywords: "banyo tuvalet wc duşakabin kireç",
    intro: "Duşakabin, klozet, lavabo, fayans ve derzler kireç ve bakteriden arındırılır.",
    benefits: ["Kireç ve küf temizliği", "Hijyenik dezenfeksiyon", "Derz temizliği"], includes: ["Duşakabin / küvet", "Klozet ve lavabo", "Fayans ve derz", "Ayna ve armatür"], target: { type: "tekil", code: "banyo" } },
  { slug: "saatlik-yardimci", title: "Saatlik Ev Yardımcısı", icon: "time", image: require("../assets/images/services/saatlik-yardimci.webp"), keywords: "yardımcı saatlik günlük gündelikçi ütü",
    intro: "Evinize saatlik veya günlük temizlik yardımcısı gelir. En az 2 saat; 8 saat tam gündür.",
    benefits: ["İstediğiniz kadar saat", "Tam gün seçeneği", "Güvenilir, kayıtlı personel"], includes: ["Genel ev işleri", "Toz alma ve süpürme", "Mutfak ve banyo", "Ütü ve düzen (istenirse)"], target: { type: "tekil", code: "yardimci" } },
  { slug: "merdiven-temizligi", title: "Merdiven Temizliği", icon: "trending-up", image: require("../assets/images/services/merdiven-temizligi.webp"), keywords: "merdiven apartman bina kat",
    intro: "Apartman ve bina merdivenleri, kat holleri ve korkuluklar düzenli temizlenir. Fiyat kat sayısına göredir.",
    benefits: ["Haftalık / aylık plan", "Korkuluk ve kapı dahil", "Kaymaz ürünler"], includes: ["Basamaklar", "Kat holleri", "Korkuluklar", "Giriş kapısı"], target: { type: "tekil", code: "merdiven" } },
  { slug: "mermer-granit-cilalama", title: "Mermer ve Granit Cilalama", icon: "diamond", image: require("../assets/images/services/mermer-granit-cilalama.webp"), keywords: "mermer granit kristalize cila",
    intro: "Mermer ve granit zeminler kristalize işlemle cilalanıp parlatılır. Fiyat metrekareye göredir.",
    benefits: ["Kristalize parlaklık", "Leke ve matlık giderme", "Koruyucu katman"], includes: ["Ön temizlik", "Cila / kristalize", "Parlatma"], target: { type: "tekil", code: "mermer" } },
  { slug: "zemin-cilalama", title: "Zemin Cilalama", icon: "star", image: require("../assets/images/services/zemin-cilalama.webp"), keywords: "zemin cila parlatma karo",
    intro: "Karo, vinil ve benzeri zeminler temizlenip cilalanır, parlak ve korunaklı hale getirilir. Fiyat metrekareye göredir.",
    benefits: ["Parlak ve korunaklı zemin", "Uzun ömür", "Hızlı uygulama"], includes: ["Zemin ön temizliği", "Cila uygulaması", "Makine ile parlatma"], target: { type: "tekil", code: "zemin_cilalama" } },
];
/* eslint-enable @typescript-eslint/no-require-imports */

export const category16 = (slug: string) => CATEGORIES16.find((c) => c.slug === slug);
export const categoryForSingle = (code: string) => CATEGORIES16.find((c) => c.target.type === "tekil" && c.target.code === code);

/** Randevu/ödeme ekranlarında gösterilecek hizmet fotoğrafı */
export function imageForQuote(input: { category: string; data?: unknown } | null | undefined): ImageSourcePropType | undefined {
  if (!input) return undefined;
  if (input.category === "tekil") return categoryForSingle(String((input.data as { service?: string } | undefined)?.service ?? ""))?.image;
  const m: Record<string, string> = { ev: "ev-temizligi", ofis: "ofis-temizligi", insaat: "insaat-sonrasi", rezidans: "merdiven-temizligi", otel: "yatak-baza", ozel: "zemin-temizligi" };
  return category16(m[input.category] ?? "ev-temizligi")?.image;
}
