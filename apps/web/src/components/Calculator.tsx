"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CONDITIONS,
  EXTRAS,
  LEVELS,
  RESIDENCE_TYPES,
  ROOM_TYPES,
  calculateQuote,
  formatTL,
  type ConstructionInput,
  type HomeInput,
  type HotelInput,
  type OfficeInput,
  type PriceTable,
  type QuoteInput,
  type ResidenceSiteInput,
  type ServiceCategory,
} from "@safak/pricing";

export const DRAFT_KEY = "safak.quoteDraft";

const CATS: { code: ServiceCategory; label: string }[] = [
  { code: "ev", label: "🏠 Ev / Daire" },
  { code: "otel", label: "🛏️ Otel" },
  { code: "insaat", label: "🏗️ İnşaat sonrası" },
  { code: "rezidans", label: "🏢 Rezidans / Site" },
  { code: "ofis", label: "💼 Ofis" },
  { code: "ozel", label: "✨ Özel alan" },
];

const OZEL = ["Fabrika", "AVM", "Hastane", "Okul", "Depo", "Dış cephe", "Endüstriyel alan"];

function Stepper({ label, value, onChange, min = 0, max = 99, step = 1, suffix, error }: {
  label: string; value?: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; suffix?: string; error?: string;
}) {
  const v = value ?? 0;
  return (
    <div className={`stepper-row${error ? " has-error" : ""}`}>
      <span>
        {label}
        {error && <span className="error" style={{ display: "block", fontSize: "0.8rem" }}>{error}</span>}
      </span>
      <span className="stepper">
        <button type="button" aria-label={`${label} azalt`} onClick={() => onChange(Math.max(min, v - step))}>−</button>
        <output aria-live="polite">{value === undefined ? "–" : `${v}${suffix ?? ""}`}</output>
        <button type="button" aria-label={`${label} artır`} onClick={() => onChange(Math.min(max, (value === undefined ? min - step : v) + step))}>+</button>
      </span>
    </div>
  );
}

function Chips<T extends string>({ options, value, onChange }: { options: { code: T; label: string }[]; value?: T; onChange: (v: T) => void }) {
  return (
    <div className="chips">
      {options.map((o) => (
        <button type="button" key={o.code} className="chip" aria-pressed={value === o.code} onClick={() => onChange(o.code)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function YesNo({ value, onChange, yes = "Evet", no = "Hayır" }: { value?: boolean; onChange: (v: boolean) => void; yes?: string; no?: string }) {
  return (
    <div className="chips">
      <button type="button" className="chip" aria-pressed={value === true} onClick={() => onChange(true)}>{yes}</button>
      <button type="button" className="chip" aria-pressed={value === false} onClick={() => onChange(false)}>{no}</button>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className={`field${error ? " has-error" : ""}`}>
      <label>{label}</label>
      {children}
      {error && <span className="error">{error}</span>}
    </div>
  );
}

const ROOM_BEDROOMS = (r?: string) => (r ? Number(r.split("+")[0]) : undefined);

export function Calculator({ prices, published, zones, initialCategory }: {
  prices: PriceTable; published: boolean; zones: { code: string; label: string }[]; initialCategory?: ServiceCategory;
}) {
  const router = useRouter();
  const [cat, setCat] = useState<ServiceCategory>(initialCategory ?? "ev");
  const [home, setHome] = useState<HomeInput>({ materials: "musteri", salonCount: 1, kitchenCount: 1, bathroomCount: 1, toiletCount: 1, balconyCount: 1, otherRoomCount: 0, extras: {} });
  const [hotel, setHotel] = useState<HotelInput>({ rentalPeriod: "gunluk", periodCount: 1, dailyRoomCleaning: true });
  const [cons, setCons] = useState<ConstructionInput>({ type: "kaba" });
  const [resi, setResi] = useState<ResidenceSiteInput>({ staffType: "aylik", periodCount: 1 });
  const [office, setOffice] = useState<OfficeInput>({ frequency: "haftalik" });
  const [ozel, setOzel] = useState<{ kind?: string; squareMeters?: number; note?: string }>({});
  const [zone, setZone] = useState<string | undefined>();
  const [showErrors, setShowErrors] = useState(false);

  // Taslağı geri yükle (sayfa yenilense de kaybolmasın)
  useEffect(() => {
    try {
      const d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null") as QuoteInput | null;
      if (!d) return;
      if (!initialCategory) setCat(d.category);
      if (d.category === "ev") setHome(d.data);
    } catch {}
  }, [initialCategory]);

  const input: QuoteInput = useMemo(() => {
    switch (cat) {
      case "ev": return { category: "ev", data: { ...home, transportZone: zone } };
      case "otel": return { category: "otel", data: { ...hotel, transportZone: zone } };
      case "insaat": return { category: "insaat", data: { ...cons, transportZone: zone } };
      case "rezidans": return { category: "rezidans", data: { ...resi, transportZone: zone } };
      case "ofis": return { category: "ofis", data: { ...office, transportZone: zone } };
      default: return { category: "ozel", data: ozel };
    }
  }, [cat, home, hotel, cons, resi, office, ozel, zone]);

  const quote = useMemo(() => calculateQuote(input, prices, published), [input, prices, published]);
  const err = (f: string) => (showErrors ? quote.issues.find((i) => i.field === f)?.message : undefined);
  const H = <K extends keyof HomeInput>(k: K, v: HomeInput[K]) => setHome((s) => ({ ...s, [k]: v }));
  const setExtra = (code: string, qty: number) => setHome((s) => ({ ...s, extras: { ...s.extras, [code]: qty } }));

  function goBooking() {
    if (quote.issues.length) {
      setShowErrors(true);
      document.querySelector(".has-error")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(input));
    router.push("/rezervasyon");
  }

  const noPrices = Object.keys(prices).length === 0;

  return (
    <div className="calc-layout">
      <div className="card">
        <div className="tabs" role="tablist" aria-label="Hizmet türü">
          {CATS.map((c) => (
            <button key={c.code} role="tab" className="tab" aria-selected={cat === c.code} onClick={() => { setCat(c.code); setShowErrors(false); }}>
              {c.label}
            </button>
          ))}
        </div>

        <div className="form" style={{ marginTop: 18 }}>
          {cat === "ev" && (
            <>
              <h2 style={{ fontSize: "1.25rem" }}>Evinizin özellikleri</h2>
              <Field label="Konut tipi" error={err("residenceType")}>
                <Chips options={RESIDENCE_TYPES} value={home.residenceType} onChange={(v) => H("residenceType", v)} />
              </Field>
              <Field label="Oda tipi" error={err("roomType")}>
                <Chips
                  options={ROOM_TYPES.map((r) => ({ code: r, label: r === "5+1" ? "5+1 ve üzeri" : r }))}
                  value={home.roomType}
                  onChange={(v) => setHome((s) => ({ ...s, roomType: v, bedroomCount: s.bedroomCount ?? ROOM_BEDROOMS(v) }))}
                />
              </Field>
              <div>
                <Stepper label="Toplam metrekare" value={home.squareMeters} min={10} max={2000} step={5} suffix=" m²" onChange={(v) => H("squareMeters", v)} error={err("squareMeters")} />
                <Stepper label="Salon sayısı" value={home.salonCount} max={5} onChange={(v) => H("salonCount", v)} />
                <Stepper label="Yatak odası sayısı" value={home.bedroomCount} max={10} onChange={(v) => H("bedroomCount", v)} />
                <Stepper label="Diğer oda (çalışma, kiler...)" value={home.otherRoomCount} max={10} onChange={(v) => H("otherRoomCount", v)} />
                <Stepper label="Cam sayısı" value={home.windowCount} max={60} onChange={(v) => H("windowCount", v)} />
                <Stepper label="Banyo sayısı" value={home.bathroomCount} max={8} onChange={(v) => H("bathroomCount", v)} error={err("bathroomCount")} />
                <Stepper label="Tuvalet sayısı" value={home.toiletCount} max={8} onChange={(v) => H("toiletCount", v)} error={err("toiletCount")} />
                <Stepper label="Balkon sayısı" value={home.balconyCount} max={8} onChange={(v) => H("balconyCount", v)} />
                <Stepper label="Mutfak sayısı" value={home.kitchenCount} max={4} onChange={(v) => H("kitchenCount", v)} error={err("kitchenCount")} />
                <Stepper label="Bulunduğu kat" value={home.floor} min={0} max={60} onChange={(v) => H("floor", v)} error={err("floor")} />
              </div>
              <div className="row">
                <Field label="Asansör var mı?" error={err("hasElevator")}>
                  <YesNo value={home.hasElevator} onChange={(v) => H("hasElevator", v)} />
                </Field>
                <Field label="Ev eşyalı mı?" error={err("furnished")}>
                  <YesNo value={home.furnished} onChange={(v) => H("furnished", v)} yes="Eşyalı" no="Boş" />
                </Field>
              </div>
              <Field label="Temizlik malzemesi evde var mı?">
                <Chips options={[{ code: "musteri", label: "Var, evde mevcut" }, { code: "firma", label: `Yok, ekip getirsin${prices["home.materials"] !== undefined ? ` (+${prices["home.materials"].toLocaleString("tr-TR")} TL)` : ""}` }]} value={home.materials ?? "musteri"} onChange={(v) => H("materials", v as "musteri" | "firma")} />
              </Field>
              <Field label="Evin mevcut temizlik durumu" error={err("condition")}>
                <Chips options={CONDITIONS} value={home.condition} onChange={(v) => H("condition", v)} />
              </Field>
              <Field label="Temizlik seviyesi" error={err("level")}>
                <Chips options={LEVELS} value={home.level} onChange={(v) => H("level", v)} />
              </Field>

              <h3 style={{ marginTop: 10 }}>Ek hizmetler</h3>
              <div>
                {EXTRAS.map((e) => {
                  const price = prices[`extra.${e.code}`];
                  const perUnit = e.unit !== "TL";
                  return (
                    <Stepper
                      key={e.code}
                      label={`${e.label}${price !== undefined ? ` – ${formatTL(price)}${perUnit ? ` / ${e.unitLabel}` : ""}` : ""}`}
                      value={home.extras?.[e.code] ?? 0}
                      max={perUnit ? 500 : 1}
                      onChange={(v) => setExtra(e.code, v)}
                    />
                  );
                })}
              </div>
            </>
          )}

          {cat === "otel" && (
            <>
              <h2 style={{ fontSize: "1.25rem" }}>Otel bilgileri</h2>
              <Stepper label="Oda sayısı" value={hotel.roomCount} max={2000} onChange={(v) => setHotel({ ...hotel, roomCount: v })} error={err("roomCount")} />
              <Stepper label="Kat sayısı" value={hotel.floorCount} max={60} onChange={(v) => setHotel({ ...hotel, floorCount: v })} />
              <Stepper label="Ortak alan (m²)" value={hotel.commonAreaM2} max={50000} step={50} onChange={(v) => setHotel({ ...hotel, commonAreaM2: v })} />
              <Stepper label="Kat görevlisi talebi (kişi)" value={hotel.housekeeperCount} max={200} onChange={(v) => setHotel({ ...hotel, housekeeperCount: v })} />
              <Field label="Günlük oda temizliği" error={err("dailyRoomCleaning")}>
                <YesNo value={hotel.dailyRoomCleaning} onChange={(v) => setHotel({ ...hotel, dailyRoomCleaning: v })} />
              </Field>
              <Field label="Süre" error={err("rentalPeriod")}>
                <Chips options={[{ code: "gunluk", label: "Günlük" }, { code: "haftalik", label: "Haftalık" }, { code: "aylik", label: "Aylık" }] as const} value={hotel.rentalPeriod} onChange={(v) => setHotel({ ...hotel, rentalPeriod: v })} />
              </Field>
              <Stepper label="Kaç gün / hafta / ay?" value={hotel.periodCount} min={1} max={365} onChange={(v) => setHotel({ ...hotel, periodCount: v })} />
            </>
          )}

          {cat === "insaat" && (
            <>
              <h2 style={{ fontSize: "1.25rem" }}>İnşaat sonrası temizlik</h2>
              <Stepper label="Toplam metrekare" value={cons.squareMeters} max={100000} step={10} suffix=" m²" onChange={(v) => setCons({ ...cons, squareMeters: v })} error={err("squareMeters")} />
              <Stepper label="Daire veya bina sayısı" value={cons.unitCount} max={1000} onChange={(v) => setCons({ ...cons, unitCount: v })} />
              <Stepper label="Kat sayısı" value={cons.floorCount} max={80} onChange={(v) => setCons({ ...cons, floorCount: v })} />
              <Stepper label="Cephe temizliği (m²)" value={cons.facadeM2} max={50000} step={10} onChange={(v) => setCons({ ...cons, facadeM2: v })} />
              <Stepper label="Cam sayısı" value={cons.windowCount} max={5000} onChange={(v) => setCons({ ...cons, windowCount: v })} />
              <Stepper label="Ek personel (kişi/gün)" value={cons.staffCount} max={200} onChange={(v) => setCons({ ...cons, staffCount: v })} />
              <Stepper label="Makine ihtiyacı (gün)" value={cons.machineDays} max={60} onChange={(v) => setCons({ ...cons, machineDays: v })} />
              <Field label="Temizlik türü" error={err("type")}>
                <Chips options={[{ code: "kaba", label: "Kaba temizlik" }, { code: "ince", label: "İnce temizlik" }] as const} value={cons.type} onChange={(v) => setCons({ ...cons, type: v })} />
              </Field>
            </>
          )}

          {cat === "rezidans" && (
            <>
              <h2 style={{ fontSize: "1.25rem" }}>Rezidans ve site</h2>
              <Stepper label="Daire sayısı" value={resi.apartmentCount} max={5000} onChange={(v) => setResi({ ...resi, apartmentCount: v })} error={err("apartmentCount")} />
              <Stepper label="Blok sayısı" value={resi.blockCount} max={200} onChange={(v) => setResi({ ...resi, blockCount: v })} error={err("blockCount")} />
              <Stepper label="Ortak alan büyüklüğü (m²)" value={resi.commonAreaM2} max={100000} step={50} onChange={(v) => setResi({ ...resi, commonAreaM2: v })} />
              <Field label="Merdiven ve asansör temizliği">
                <YesNo value={resi.stairsAndElevator} onChange={(v) => setResi({ ...resi, stairsAndElevator: v })} />
              </Field>
              <Stepper label="Personel ihtiyacı (kişi)" value={resi.staffCount} max={200} onChange={(v) => setResi({ ...resi, staffCount: v })} />
              <Field label="Personel süresi">
                <Chips options={[{ code: "gunluk", label: "Günlük" }, { code: "aylik", label: "Aylık" }] as const} value={resi.staffType} onChange={(v) => setResi({ ...resi, staffType: v })} />
              </Field>
              <Stepper label="Kaç gün / ay?" value={resi.periodCount} min={1} max={365} onChange={(v) => setResi({ ...resi, periodCount: v })} />
            </>
          )}

          {cat === "ofis" && (
            <>
              <h2 style={{ fontSize: "1.25rem" }}>Ofis ve kurumsal</h2>
              <Stepper label="Ofis metrekaresi" value={office.squareMeters} max={100000} step={10} suffix=" m²" onChange={(v) => setOffice({ ...office, squareMeters: v })} error={err("squareMeters")} />
              <Stepper label="Çalışan sayısı" value={office.employeeCount} max={10000} onChange={(v) => setOffice({ ...office, employeeCount: v })} />
              <Stepper label="Kat sayısı" value={office.floorCount} max={80} onChange={(v) => setOffice({ ...office, floorCount: v })} />
              <Field label="Temizlik sıklığı" error={err("frequency")}>
                <Chips options={[{ code: "tek_sefer", label: "Tek seferlik" }, { code: "gunluk", label: "Günlük" }, { code: "haftalik", label: "Haftalık" }, { code: "aylik", label: "Aylık" }] as const} value={office.frequency} onChange={(v) => setOffice({ ...office, frequency: v })} />
              </Field>
              <Stepper label="Sürekli personel (kişi)" value={office.permanentStaffCount} max={500} onChange={(v) => setOffice({ ...office, permanentStaffCount: v })} />
            </>
          )}

          {cat === "ozel" && (
            <>
              <h2 style={{ fontSize: "1.25rem" }}>Özel temizlik</h2>
              <Field label="Alan türü" error={err("kind")}>
                <Chips options={OZEL.map((o) => ({ code: o, label: o }))} value={ozel.kind} onChange={(v) => setOzel({ ...ozel, kind: v })} />
              </Field>
              <Stepper label="Yaklaşık alan (m²)" value={ozel.squareMeters} max={1000000} step={100} onChange={(v) => setOzel({ ...ozel, squareMeters: v })} />
              <Field label="Kısa açıklama">
                <textarea rows={3} value={ozel.note ?? ""} onChange={(e) => setOzel({ ...ozel, note: e.target.value })} placeholder="Vardiya, hijyen standardı, özel ekipman ihtiyacı..." />
              </Field>
            </>
          )}

          {cat !== "ozel" && zones.length > 0 && (
            <Field label="Konum / ulaşım bölgesi">
              <select value={zone ?? ""} onChange={(e) => setZone(e.target.value || undefined)}>
                <option value="">Seçiniz (isteğe bağlı)</option>
                {zones.map((z) => (
                  <option key={z.code} value={z.code}>{z.label}</option>
                ))}
              </select>
            </Field>
          )}
        </div>
      </div>

      <aside className="card price-box" aria-live="polite">
        {noPrices ? (
          <div className="notice notice-err">Fiyat tablosu yüklenemedi. Yönetici kurulumu tamamlandığında hesaplama burada görünecek.</div>
        ) : quote.quoteOnly ? (
          <>
            <h2 style={{ fontSize: "1.2rem" }}>Keşif sonrası teklif</h2>
            <p className="muted">Bu alanlarda fiyat yerinde keşif sonrası belirlenir. Talebinizi oluşturun, ekibimiz sizi arasın.</p>
          </>
        ) : (
          <>
            <span className="muted">{published ? "Toplam fiyat" : "Tahmini tutar"}</span>
            <div className="price-total">{formatTL(quote.total)}</div>
            {!published && (
              <div className="notice notice-warn" style={{ marginBottom: 10 }}>
                Tarifemiz henüz kesinleşmedi. Gösterilen tutar <b>bilgi amaçlıdır</b>; kesin fiyat randevu onayında size bildirilir.
              </div>
            )}
            <h3 style={{ fontSize: "1rem", marginTop: 12 }}>Fiyat detayları</h3>
            {quote.lines.length === 0 ? (
              <p className="muted">Bilgileri doldurdukça fiyat burada oluşur.</p>
            ) : (
              <ul className="price-lines">
                {quote.lines.map((l) => (
                  <li key={l.key + l.label}>
                    <span>{l.label}</span>
                    <b>{formatTL(l.amount)}</b>
                  </li>
                ))}
                <li style={{ borderBottom: 0 }}>
                  <b>Toplam</b>
                  <b>{formatTL(quote.total)}</b>
                </li>
              </ul>
            )}
          </>
        )}
        {showErrors && quote.issues.length > 0 && (
          <div className="notice notice-err" role="alert" style={{ marginBottom: 10 }}>
            Eksik bilgiler var:
            <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
              {quote.issues.map((i) => (
                <li key={i.field}>{i.message}</li>
              ))}
            </ul>
          </div>
        )}
        <button className="btn btn-navy btn-block" onClick={goBooking} disabled={noPrices}>
          📅 {quote.quoteOnly ? "Keşif randevusu oluştur" : "Randevu oluştur"}
        </button>
      </aside>
      {!noPrices && (
        <div className="mobile-total" role="region" aria-label="Toplam">
          <span><small>{quote.quoteOnly ? "Keşif sonrası teklif" : published ? "Toplam" : "Tahmini"}</small><b>{quote.quoteOnly ? "—" : formatTL(quote.total)}</b></span>
          <button className="btn btn-gold btn-sm" onClick={() => document.querySelector(".price-box")?.scrollIntoView({ behavior: "smooth" })}>Detay ve randevu</button>
        </div>
      )}
    </div>
  );
}
