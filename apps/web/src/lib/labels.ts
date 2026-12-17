export const STATUS_LABEL: Record<string, string> = {
  beklemede: "Talep alındı",
  onaylandi: "Randevu onaylandı",
  basladi: "Temizlik başladı",
  tamamlandi: "Temizlik tamamlandı",
  iptal: "İptal edildi",
};
export const STATUS_BADGE: Record<string, string> = { beklemede: "badge-warn", onaylandi: "badge", basladi: "badge-gold", tamamlandi: "badge-ok", iptal: "badge-err" };
export const CATEGORY_LABEL: Record<string, string> = { ev: "Ev / Daire", otel: "Otel", insaat: "İnşaat sonrası", rezidans: "Rezidans / Site", ofis: "Ofis", ozel: "Özel temizlik" };
export const FLOW = ["beklemede", "onaylandi", "basladi", "tamamlandi"] as const;
export const fmtDateTime = (s: string) => new Date(s).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" });
export const fmtDate = (s: string) => new Date(`${s.slice(0, 10)}T12:00:00`).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", weekday: "short" });
