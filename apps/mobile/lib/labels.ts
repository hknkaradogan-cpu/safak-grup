export const STATUS_LABEL: Record<string, string> = { beklemede: "Talep alındı", onaylandi: "Randevu onaylandı", basladi: "Temizlik başladı", tamamlandi: "Temizlik tamamlandı", iptal: "İptal edildi" };
export const CATEGORY_LABEL: Record<string, string> = { ev: "Ev / Daire", otel: "Otel", insaat: "İnşaat sonrası", rezidans: "Rezidans / Site", ofis: "Ofis", ozel: "Özel temizlik" };
export const FLOW = ["beklemede", "onaylandi", "basladi", "tamamlandi"];
export const fmtDT = (s: string) => new Date(s).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const fmtDay = (s: string) => new Date(`${s.slice(0, 10)}T12:00:00`).toLocaleDateString("tr-TR", { weekday: "short", day: "numeric", month: "short" });

/** İş takip zaman çizelgesi: iş adımları + ödeme adımları */
export const TRACK = [
  { key: "beklemede", label: "Talep alındı" },
  { key: "kapora_odendi", label: "Kapora ödendi" },
  { key: "onaylandi", label: "Randevu onaylandı" },
  { key: "basladi", label: "Temizlik başladı" },
  { key: "tamamlandi", label: "Temizlik tamamlandı" },
  { key: "musteri_onayi", label: "Fotoğraflar onaylandı" },
  { key: "aktarildi", label: "Ödeme hizmet verene aktarıldı" },
] as const;
export const PAY_LABEL: Record<string, string> = {
  kapora_bekliyor: "Kapora bekleniyor",
  kapora_odendi: "Kapora ödendi · güvencede",
  kalan_bekliyor: "Kalan ödeme bekleniyor",
  emanette: "Ödeme güvencede",
  aktarildi: "Hizmet verene aktarıldı",
  iade: "İade edilecek",
};
export const PAY_KIND: Record<string, string> = { kapora: "Kapora", kalan: "Kalan ödeme", aktarim: "Hizmet verene aktarım", iade: "İade" };
