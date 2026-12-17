// Site genel bilgileri ve hizmet sayfası içerikleri (SEO için her sayfa özgün metin içerir)

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const BRAND = "MAY ŞAFAK GRUP";
export const SLOGAN = "Temizlikte Güven, Hizmette Kalite";

export interface ServicePage {
  slug: string;
  category: "ev" | "otel" | "insaat" | "rezidans" | "ofis" | "ozel";
  icon: string;
  title: string;
  short: string;
  seoTitle: string;
  seoDescription: string;
  intro: string;
  includes: string[];
  steps: string[];
  faq: { q: string; a: string }[];
}

export const SERVICES: ServicePage[] = [
  {
    slug: "ev-daire-temizligi",
    category: "ev",
    icon: "🏠",
    title: "Ev ve Daire Temizliği",
    short: "Evinizi siz tanımlayın, fiyatınızı anında görün.",
    seoTitle: "Ev ve Daire Temizliği | Anında Fiyat – May Şafak Grup Temizlik",
    seoDescription:
      "Daire, villa, müstakil ev ve dubleks temizliği. Oda sayısı, metrekare, cam ve banyo sayısını girin; May Şafak Grup temizlik fiyatınızı anında hesaplasın, online randevu alın.",
    intro:
      "Her ev farklıdır. Bu yüzden May Şafak Grup'ta fiyat yalnızca oda sayısına bakılarak verilmez. Konut tipinizi, metrekarenizi, cam, banyo, balkon sayınızı ve evinizin mevcut durumunu siz girersiniz; sistem kalem kalem fiyatı gösterir. Standart, detaylı veya boş ev temizliği arasından ihtiyacınıza uygun olanı seçersiniz.",
    includes: ["Toz alma ve silme", "Zemin süpürme ve silme", "Banyo ve tuvalet hijyeni", "Mutfak tezgâh, ocak ve dolap dışı", "Cam ve çerçeve silme", "Kapı, pervaz ve priz temizliği"],
    steps: ["Evinizin özelliklerini girin", "Ek hizmetleri seçin", "Fiyat dökümünü inceleyin", "Uygun gün ve saati seçip randevu oluşturun"],
    faq: [
      { q: "Fiyat neye göre hesaplanıyor?", a: "Temel fiyat oda tipine göre belirlenir; metrekare farkı, ek banyo, cam, balkon, kat ve asansör durumu, eşya durumu, temizlik seviyesi ve seçtiğiniz ek hizmetler ayrı kalemler olarak eklenir." },
      { q: "Temizlik malzemesi getiriyor musunuz?", a: "Ekiplerimiz profesyonel temizlik malzemeleri ve ekipmanlarıyla gelir. Özel bir ürün tercihiniz varsa randevu notuna yazabilirsiniz." },
      { q: "Randevumu iptal edebilir miyim?", a: "Onaylanmış veya beklemedeki randevunuzu hesabınızdaki 'Randevularım' bölümünden iptal edebilirsiniz." },
    ],
  },
  {
    slug: "otel-temizligi",
    category: "otel",
    icon: "🛏️",
    title: "Otel Temizliği",
    short: "Oda temizliği, kat görevlisi ve ortak alan hizmeti.",
    seoTitle: "Otel Temizliği ve Kat Görevlisi Hizmeti – May Şafak Grup",
    seoDescription:
      "Oteller için günlük oda temizliği, kat görevlisi temini ve ortak alan temizliği. Günlük, haftalık veya aylık personel kiralama ile May Şafak Grup otel temizlik çözümleri.",
    intro:
      "Misafir memnuniyeti temiz bir odayla başlar. Otelinizin oda ve kat sayısına, doluluk durumuna ve ortak alan büyüklüğüne göre günlük oda temizliği veya kat görevlisi desteği sağlıyoruz. Sezonluk yoğunlukta personel ihtiyacınızı günlük, haftalık ya da aylık olarak karşılıyoruz.",
    includes: ["Oda ve banyo temizliği", "Yatak düzeni ve çarşaf değişimi", "Koridor, lobi ve restoran alanları", "Kat görevlisi ve meydancı temini", "Sezonluk ekip desteği"],
    steps: ["Oda, kat ve ortak alan bilgilerini girin", "Hizmet süresini seçin", "Tahmini bedeli görün", "Teklif ve randevu için talebinizi iletin"],
    faq: [
      { q: "Sezonluk personel verebiliyor musunuz?", a: "Evet. Personel Kiralama bölümünden pozisyon, kişi sayısı ve süreyi belirterek talep oluşturabilirsiniz." },
      { q: "Konaklama ve yemek gerekiyor mu?", a: "Şehir dışı ve sezonluk işlerde konaklama ve yemek durumu teklif bedelini etkiler; talep formunda belirtebilirsiniz." },
    ],
  },
  {
    slug: "insaat-sonrasi-temizlik",
    category: "insaat",
    icon: "🏗️",
    title: "İnşaat Sonrası Temizlik",
    short: "Kaba ve ince temizlik, cam ve cephe.",
    seoTitle: "İnşaat Sonrası Temizlik | Kaba ve İnce Temizlik – May Şafak Grup",
    seoDescription:
      "Yeni bina, daire ve tadilat sonrası kaba ve ince temizlik. Cam, cephe, boya ve harç kalıntısı temizliği için May Şafak Grup ekip ve makine desteği.",
    intro:
      "İnşaat ve tadilat sonrası alanlarda toz, harç, boya ve silikon kalıntıları özel ekipman ister. Metrekare, daire veya bina sayısı ve kat sayısına göre kaba ve ince temizliği planlıyor, gerektiğinde makine ve ek personel ile işi teslime hazır hale getiriyoruz.",
    includes: ["Moloz ve kaba kir temizliği", "Boya, harç ve silikon kalıntıları", "Cam, doğrama ve cephe temizliği", "Zemin derin temizlik ve cilalama", "Endüstriyel makine kullanımı"],
    steps: ["Metrekare ve bina bilgilerini girin", "Kaba veya ince temizlik seçin", "Tahmini bedeli görün", "Keşif ve teklif için talep oluşturun"],
    faq: [{ q: "Keşif yapıyor musunuz?", a: "Büyük projelerde kesin fiyat yerinde keşif sonrası verilir. Online hesaplama ön bilgi içindir." }],
  },
  {
    slug: "rezidans-site-temizligi",
    category: "rezidans",
    icon: "🏢",
    title: "Rezidans ve Site Temizliği",
    short: "Blok, merdiven, asansör ve ortak alanlar.",
    seoTitle: "Rezidans ve Site Temizliği | Aylık Personel – May Şafak Grup",
    seoDescription:
      "Site ve rezidanslar için blok, merdiven, asansör ve ortak alan temizliği. Günlük veya aylık sürekli temizlik personeli ile May Şafak Grup site yönetimi çözümleri.",
    intro:
      "Site ve rezidans yönetimleri için düzenli, denetlenebilir bir temizlik hizmeti sunuyoruz. Daire ve blok sayısı, ortak alan büyüklüğü ve merdiven-asansör ihtiyacına göre aylık plan çıkarır, isterseniz sahada sürekli çalışan personel görevlendiririz.",
    includes: ["Merdiven ve kat holleri", "Asansör kabini ve kapıları", "Giriş, lobi ve otopark", "Bahçe ve çevre düzeni", "Sürekli saha personeli"],
    steps: ["Daire, blok ve ortak alan bilgilerini girin", "Personel ihtiyacını belirtin", "Aylık tahmini bedeli görün", "Teklif talebinizi iletin"],
    faq: [{ q: "Sözleşmeli çalışıyor musunuz?", a: "Site ve rezidanslarla aylık sözleşmeli çalışıyoruz; detaylar teklif aşamasında belirlenir." }],
  },
  {
    slug: "ofis-kurumsal-temizlik",
    category: "ofis",
    icon: "💼",
    title: "Ofis ve Kurumsal Temizlik",
    short: "Günlük, haftalık veya aylık plan; sürekli personel.",
    seoTitle: "Ofis ve Kurumsal Temizlik Hizmeti – May Şafak Grup",
    seoDescription:
      "Ofis, plaza ve kurumsal binalar için günlük, haftalık veya aylık temizlik. Metrekare ve çalışan sayısına göre online fiyat, sürekli temizlik personeli temini.",
    intro:
      "Çalışanlarınızın sağlığı ve verimliliği için düzenli ofis temizliği planlıyoruz. Ofis metrekaresi, kat ve çalışan sayısına göre mesai dışı veya mesai içi temizlik yapıyor, isterseniz kurumunuza sürekli personel atıyoruz.",
    includes: ["Masa, ekipman ve ortak alanlar", "Mutfak ve dinlenme alanları", "Islak hacimler ve sarf malzemesi takibi", "Toplantı odaları", "Mesai dışı temizlik"],
    steps: ["Ofis bilgilerini girin", "Sıklık seçin", "Aylık tahmini bedeli görün", "Randevu veya teklif oluşturun"],
    faq: [{ q: "Mesai dışında çalışıyor musunuz?", a: "Evet, akşam ve hafta sonu saatleri için randevu notunda talebinizi belirtebilirsiniz." }],
  },
  {
    slug: "ozel-temizlik-hizmetleri",
    category: "ozel",
    icon: "✨",
    title: "Özel Temizlik Hizmetleri",
    short: "Fabrika, AVM, hastane, okul, depo, dış cephe.",
    seoTitle: "Fabrika, AVM, Hastane ve Endüstriyel Temizlik – May Şafak Grup",
    seoDescription:
      "Fabrika, AVM, hastane, okul, depo, dış cephe ve endüstriyel alanlar için özel temizlik planı. Keşif sonrası May Şafak Grup kurumsal teklif.",
    intro:
      "Endüstriyel ve özel alanlar kendine özgü hijyen standartları ve güvenlik kuralları gerektirir. Fabrika, AVM, hastane, okul, depo ve dış cephe işlerinde alanı yerinde inceliyor, ekipman ve personel planıyla birlikte kurumsal teklif hazırlıyoruz.",
    includes: ["Fabrika ve üretim alanları", "AVM ve mağaza alanları", "Hastane ve sağlık kuruluşları", "Okul ve eğitim kurumları", "Depo ve lojistik alanları", "Dış cephe ve yüksek cam"],
    steps: ["Alan türünü seçin", "Kısa bilgi verin", "Keşif randevusu için talep oluşturun", "Kurumsal teklifinizi alın"],
    faq: [{ q: "Neden online fiyat yok?", a: "Bu alanlarda güvenlik, ekipman ve vardiya planı işe göre çok değiştiği için fiyat keşif sonrası verilir." }],
  },
];

export const NAV = [
  { href: "/", label: "Ana Sayfa" },
  { href: "/hizmetler", label: "Hizmetler" },
  { href: "/personel-kiralama", label: "Personel Kiralama" },
  { href: "/hakkimizda", label: "Hakkımızda" },
  { href: "/referanslar", label: "Referanslar" },
  { href: "/iletisim", label: "İletişim" },
];

export const STATIC_PAGES = ["", "/hizmetler", "/hakkimizda", "/personel-kiralama", "/referanslar", "/insan-kaynaklari", "/iletisim", "/fiyat-hesapla", "/kvkk"];
