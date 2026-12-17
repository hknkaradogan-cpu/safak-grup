// İş alanları: personel her alan için ayrı "öncesi / sonrası" fotoğrafı yükler.
// Müşteri ve yönetici fotoğrafları alan alan görür; her alanın "sonrası" yüklenmeden iş tamamlanamaz.
import type { QuoteInput } from "./types";

const n = (v: unknown) => (typeof v === "number" && v > 0 ? Math.floor(v) : 0);
const many = (label: string, count: number) => (count <= 1 ? (count === 1 ? [label] : []) : Array.from({ length: count }, (_, i) => `${label} ${i + 1}`));

export function jobAreas(q: QuoteInput | null | undefined): string[] {
  if (!q) return ["Genel alan"];
  const d = (q.data ?? {}) as Record<string, unknown>;
  switch (q.category) {
    case "ev": {
      const areas = [
        "Giriş ve koridor",
        ...many("Salon", Math.max(1, n(d.salonCount))),
        ...many("Yatak odası", n(d.bedroomCount)),
        ...many("Diğer oda", n(d.otherRoomCount)),
        ...many("Mutfak", Math.max(1, n(d.kitchenCount))),
        ...many("Banyo", Math.max(1, n(d.bathroomCount))),
        ...many("Tuvalet", n(d.toiletCount)),
        ...many("Balkon", n(d.balconyCount)),
      ];
      if (n(d.windowCount)) areas.push("Camlar");
      return areas.slice(0, 30);
    }
    case "otel": return ["Odalar", "Banyolar", "Koridorlar", ...(n(d.commonAreaM2) ? ["Ortak alanlar"] : [])];
    case "insaat": return ["İç alanlar", "Islak hacimler", ...(n(d.windowCount) ? ["Camlar ve doğramalar"] : []), ...(n(d.facadeM2) ? ["Cephe"] : [])];
    case "rezidans": return ["Giriş ve lobi", ...(d.stairsAndElevator ? ["Merdivenler", "Asansörler"] : []), ...(n(d.commonAreaM2) ? ["Ortak alanlar"] : []), "Çevre"];
    case "ofis": return ["Çalışma alanları", "Toplantı odaları", "Mutfak", "Tuvaletler"];
    case "tekil": {
      const lbl: Record<string, string> = { yardimci: "Genel alan", yatak: "Yatak ve bazalar", cam: "Camlar", zemin: "Zeminler", parke: "Parke zemin", mutfak: "Mutfak", banyo: "Banyo ve tuvaletler", merdiven: "Merdivenler", mermer: "Mermer / granit zemin", hali: "Halılar", koltuk: "Koltuklar", perde: "Perdeler", zemin_cilalama: "Cilalanan zemin" };
      return [lbl[String(d.service)] ?? "Genel alan"];
    }
    default: return ["Genel alan"];
  }
}
