export const STATUS_LABEL: Record<string, string> = { beklemede: "Randevu oluşturuldu", onaylandi: "Randevu onaylandı", basladi: "Temizlik başladı", tamamlandi: "Temizlik tamamlandı", iptal: "İptal edildi" };
export const CATEGORY_LABEL: Record<string, string> = { ev: "Ev / Daire", otel: "Otel", insaat: "İnşaat sonrası", rezidans: "Rezidans / Site", ofis: "Ofis", ozel: "Özel temizlik", tekil: "Tek hizmet" };
export const FLOW = ["beklemede", "onaylandi", "basladi", "tamamlandi"];
export const fmtDT = (s: string) => new Date(s).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const fmtDay = (s: string) => new Date(`${s.slice(0, 10)}T12:00:00`).toLocaleDateString("tr-TR", { weekday: "short", day: "numeric", month: "short" });

/** İş takip zaman çizelgesi: iş adımları + ödeme adımları */
export const TRACK = [
  { key: "kapora_odendi", label: "Ödeme alındı · güvencede" },
  { key: "beklemede", label: "Randevu oluşturuldu" },
  { key: "onaylandi", label: "Randevu onaylandı" },
  { key: "basladi", label: "Temizlik başladı" },
  { key: "tamamlandi", label: "Temizlik tamamlandı" },
  { key: "musteri_onayi", label: "İş ve ödeme müşteri tarafından onaylandı" },
  { key: "aktarildi", label: "Ödeme firmaya aktarıldı" },
] as const;
export const PAY_LABEL: Record<string, string> = {
  kapora_bekliyor: "Ödeme bekleniyor · randevu henüz oluşmadı",
  kapora_odendi: "Ödendi · güvencede bekliyor",
  kalan_bekliyor: "Kalan ödeme bekleniyor",
  emanette: "Ödeme güvencede",
  aktarildi: "Firmaya aktarıldı",
  iade: "İade edildi",
};
export const PAY_KIND: Record<string, string> = { kapora: "Ön ödeme", kalan: "Kalan ödeme", aktarim: "Firmaya aktarım", iade: "İade" };
export const METHOD_LABEL: Record<string, string> = { kart: "Kredi / banka kartı", cuzdan: "Cüzdan bakiyesi" };
