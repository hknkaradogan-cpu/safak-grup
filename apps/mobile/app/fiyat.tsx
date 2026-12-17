// Fiyat hesaplama sihirbazı: 1) Bilgiler  2) Ek hizmetler  3) Sonuç
import { useEffect, useMemo, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Image, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  CONDITIONS, EXTRAS, LEVELS, RESIDENCE_TYPES, ROOM_TYPES, calculateQuote, formatTL,
  type HomeInput, type QuoteInput, type ServiceCategory,
} from "@safak/pricing";
import { CountUp, Confetti, FadeIn } from "@/components/fx";
import { Btn, Card, Chips, DemoBanner, H, Muted, Notice, Stepper } from "@/components/ui";
import { imageFor } from "@/lib/api";
import { SERVICES } from "@/lib/services";
import { DEMO } from "@/lib/supabase";
import { useApp } from "@/lib/store";
import { C } from "@/lib/theme";

const CATS: { code: ServiceCategory; label: string; icon: "home" | "bed" | "construct" | "business" | "briefcase" | "sparkles" }[] = [
  { code: "ev", label: "Ev / Daire", icon: "home" }, { code: "otel", label: "Otel", icon: "bed" }, { code: "insaat", label: "İnşaat", icon: "construct" },
  { code: "rezidans", label: "Site", icon: "business" }, { code: "ofis", label: "Ofis", icon: "briefcase" }, { code: "ozel", label: "Özel", icon: "sparkles" },
];

// Ev dışındaki kategoriler için alan tanımları (aynı fiyat motoru kullanılır)
type FieldDef = { key: string; label: string; kind: "num"; max?: number; step?: number } | { key: string; label: string; kind: "bool" } | { key: string; label: string; kind: "choice"; options: { code: string; label: string }[] };
const FORMS: Partial<Record<ServiceCategory, FieldDef[]>> = {
  otel: [
    { key: "roomCount", label: "Oda sayısı", kind: "num", max: 2000 }, { key: "floorCount", label: "Kat sayısı", kind: "num" },
    { key: "commonAreaM2", label: "Ortak alan (m²)", kind: "num", max: 50000, step: 50 }, { key: "housekeeperCount", label: "Kat görevlisi (kişi)", kind: "num" },
    { key: "dailyRoomCleaning", label: "Günlük oda temizliği", kind: "bool" },
    { key: "rentalPeriod", label: "Süre", kind: "choice", options: [{ code: "gunluk", label: "Günlük" }, { code: "haftalik", label: "Haftalık" }, { code: "aylik", label: "Aylık" }] },
    { key: "periodCount", label: "Kaç gün/hafta/ay", kind: "num", max: 365 },
  ],
  insaat: [
    { key: "squareMeters", label: "Toplam m²", kind: "num", max: 100000, step: 10 }, { key: "unitCount", label: "Daire/bina sayısı", kind: "num" },
    { key: "floorCount", label: "Kat sayısı", kind: "num" }, { key: "facadeM2", label: "Cephe (m²)", kind: "num", max: 50000, step: 10 },
    { key: "windowCount", label: "Cam sayısı", kind: "num", max: 5000 }, { key: "staffCount", label: "Ek personel (kişi/gün)", kind: "num" },
    { key: "machineDays", label: "Makine (gün)", kind: "num" },
    { key: "type", label: "Temizlik türü", kind: "choice", options: [{ code: "kaba", label: "Kaba" }, { code: "ince", label: "İnce" }] },
  ],
  rezidans: [
    { key: "apartmentCount", label: "Daire sayısı", kind: "num", max: 5000 }, { key: "blockCount", label: "Blok sayısı", kind: "num" },
    { key: "commonAreaM2", label: "Ortak alan (m²)", kind: "num", max: 100000, step: 50 }, { key: "stairsAndElevator", label: "Merdiven ve asansör", kind: "bool" },
    { key: "staffCount", label: "Personel (kişi)", kind: "num" },
    { key: "staffType", label: "Personel süresi", kind: "choice", options: [{ code: "gunluk", label: "Günlük" }, { code: "aylik", label: "Aylık" }] },
    { key: "periodCount", label: "Kaç gün/ay", kind: "num", max: 365 },
  ],
  ofis: [
    { key: "squareMeters", label: "Ofis m²", kind: "num", max: 100000, step: 10 }, { key: "employeeCount", label: "Çalışan sayısı", kind: "num", max: 10000 },
    { key: "floorCount", label: "Kat sayısı", kind: "num" },
    { key: "frequency", label: "Sıklık", kind: "choice", options: [{ code: "tek_sefer", label: "Tek sefer" }, { code: "gunluk", label: "Günlük" }, { code: "haftalik", label: "Haftalık" }, { code: "aylik", label: "Aylık" }] },
    { key: "permanentStaffCount", label: "Sürekli personel (kişi)", kind: "num" },
  ],
  ozel: [{ key: "kind", label: "Alan türü", kind: "choice", options: ["Fabrika", "AVM", "Hastane", "Okul", "Depo", "Dış cephe", "Endüstriyel alan"].map((x) => ({ code: x, label: x })) }, { key: "squareMeters", label: "Yaklaşık m²", kind: "num", max: 1000000, step: 100 }],
};
const DEFAULTS: Partial<Record<ServiceCategory, Record<string, unknown>>> = {
  otel: { rentalPeriod: "gunluk", periodCount: 1, dailyRoomCleaning: true }, insaat: { type: "kaba" }, rezidans: { staffType: "aylik", periodCount: 1 }, ofis: { frequency: "haftalik" }, ozel: {},
};

const YESNO = [{ code: "e", label: "Evet" }, { code: "h", label: "Hayır" }] as const;

export default function Fiyat() {
  const { k, seviye } = useLocalSearchParams<{ k?: ServiceCategory; seviye?: string }>();
  const { config, configError, setDraft } = useApp();
  const [cat, setCat] = useState<ServiceCategory>("ev");
  const [step, setStep] = useState(1);
  const [home, setHome] = useState<HomeInput>({ materials: "musteri", salonCount: 1, bathroomCount: 1, toiletCount: 1, balconyCount: 1, kitchenCount: 1, otherRoomCount: 0, extras: {} });
  const [other, setOther] = useState<Record<string, unknown>>({});
  const [zone, setZone] = useState<string>();
  const [showErr, setShowErr] = useState(false);

  useEffect(() => { if (k && CATS.some((c) => c.code === k)) selectCat(k); }, [k]);
  // "Detaylı temizlik" kartından gelindiyse seviye hazır seçilir
  useEffect(() => { if (seviye === "detayli" || seviye === "bos_ev") setHome((h) => ({ ...h, level: seviye })); }, [seviye]);
  function selectCat(c: ServiceCategory) { setCat(c); setStep(1); setShowErr(false); if (c !== "ev") setOther({ ...(DEFAULTS[c] ?? {}) }); }

  const input = useMemo<QuoteInput>(() => (cat === "ev" ? { category: "ev", data: { ...home, transportZone: zone } } : ({ category: cat, data: { ...other, transportZone: zone } } as QuoteInput)), [cat, home, other, zone]);
  const quote = useMemo(() => (config ? calculateQuote(input, config.prices, config.published) : null), [input, config]);

  if (!config || !quote) return <View style={{ padding: 16 }}>{configError ? <Notice kind="err">{configError}</Notice> : <Muted>Güncel tarife yükleniyor…</Muted>}</View>;

  const err = (f: string) => (showErr ? quote.issues.find((i) => i.field === f)?.message : undefined);
  const set = <K extends keyof HomeInput>(key: K, v: HomeInput[K]) => setHome((h) => ({ ...h, [key]: v }));
  const next = () => {
    if (quote.issues.length) { setShowErr(true); return; }
    setStep(cat === "ev" && step === 1 ? 2 : 3);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      {DEMO && <DemoBanner />}
      <Chips options={CATS} value={cat} onChange={selectCat} />
      <View style={{ flexDirection: "row", justifyContent: "center", gap: 28, marginVertical: 12 }}>
        {["Bilgiler", "Ek Hizmetler", "Sonuç"].map((t, i) => (
          <View key={t} style={{ alignItems: "center" }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: step > i ? C.ok : C.line }}><Text style={{ color: step > i ? C.white : C.ink, fontWeight: "800" }}>{i + 1}</Text></View>
            <Text style={{ fontSize: 12, color: C.muted }}>{t}</Text>
          </View>
        ))}
      </View>

      {step === 1 && (
        <FadeIn key={`img-${cat}`}>
          <Image source={imageFor(config, SERVICES.find((x) => x.code === cat)!.slug)!} style={{ width: "100%", height: 150, borderRadius: 18, marginBottom: 12 }} resizeMode="cover" />
        </FadeIn>
      )}
      {step === 1 && cat === "ev" && (
        <Card>
          <H icon="home">Dairenizin özellikleri</H>
          <Text style={{ fontWeight: "600" }}>Konut tipi</Text>
          <Chips options={RESIDENCE_TYPES} value={home.residenceType} onChange={(v) => set("residenceType", v)} />
          {err("residenceType") && <Text style={{ color: C.err }}>{err("residenceType")}</Text>}
          <Text style={{ fontWeight: "600", marginTop: 8 }}>Oda tipi</Text>
          <Chips options={ROOM_TYPES.map((r) => ({ code: r, label: r === "5+1" ? "5+1 ve üzeri" : r }))} value={home.roomType} onChange={(v) => setHome((h) => ({ ...h, roomType: v, bedroomCount: h.bedroomCount ?? Number(v.split("+")[0]) }))} />
          {err("roomType") && <Text style={{ color: C.err }}>{err("roomType")}</Text>}
          <Stepper label="Metrekare" icon="resize" value={home.squareMeters} min={10} max={2000} step={5} suffix=" m²" onChange={(v) => set("squareMeters", v)} error={err("squareMeters")} />
          <Stepper label="Salon sayısı" icon="tv-outline" value={home.salonCount} max={5} onChange={(v) => set("salonCount", v)} />
          <Stepper label="Yatak odası" icon="bed-outline" value={home.bedroomCount} max={10} onChange={(v) => set("bedroomCount", v)} />
          <Stepper label="Diğer oda" icon="cube-outline" value={home.otherRoomCount} max={10} onChange={(v) => set("otherRoomCount", v)} />
          <Stepper label="Cam sayısı" icon="browsers-outline" value={home.windowCount} max={60} onChange={(v) => set("windowCount", v)} />
          <Stepper label="Banyo sayısı" icon="water-outline" value={home.bathroomCount} max={8} onChange={(v) => set("bathroomCount", v)} error={err("bathroomCount")} />
          <Stepper label="Tuvalet sayısı" icon="water" value={home.toiletCount} max={8} onChange={(v) => set("toiletCount", v)} error={err("toiletCount")} />
          <Stepper label="Balkon sayısı" icon="sunny-outline" value={home.balconyCount} max={8} onChange={(v) => set("balconyCount", v)} />
          <Stepper label="Mutfak sayısı" icon="restaurant-outline" value={home.kitchenCount} max={4} onChange={(v) => set("kitchenCount", v)} error={err("kitchenCount")} />
          <Stepper label="Bulunduğu kat" icon="layers-outline" value={home.floor} max={60} onChange={(v) => set("floor", v)} error={err("floor")} />
          <Text style={{ fontWeight: "600", marginTop: 10 }}>Asansör var mı?</Text>
          <Chips options={[...YESNO]} value={home.hasElevator === undefined ? undefined : home.hasElevator ? "e" : "h"} onChange={(v) => set("hasElevator", v === "e")} />
          {err("hasElevator") && <Text style={{ color: C.err }}>{err("hasElevator")}</Text>}
          <Text style={{ fontWeight: "600", marginTop: 8 }}>Ev durumu</Text>
          <Chips options={[{ code: "e", label: "Eşyalı ev" }, { code: "h", label: "Boş ev" }]} value={home.furnished === undefined ? undefined : home.furnished ? "e" : "h"} onChange={(v) => set("furnished", v === "e")} />
          {err("furnished") && <Text style={{ color: C.err }}>{err("furnished")}</Text>}
          <Text style={{ fontWeight: "600", marginTop: 8 }}>Temizlik malzemesi evde var mı?</Text>
          <Chips options={[{ code: "musteri", label: "Var, evde mevcut" }, { code: "firma", label: `Yok, ekip getirsin${config?.prices["home.materials"] !== undefined ? ` (+${formatTL(config.prices["home.materials"])})` : ""}` }]} value={home.materials ?? "musteri"} onChange={(v) => set("materials", v)} />
          <Text style={{ fontWeight: "600", marginTop: 8 }}>Mevcut temizlik durumu</Text>
          <Chips options={CONDITIONS} value={home.condition} onChange={(v) => set("condition", v)} />
          {err("condition") && <Text style={{ color: C.err }}>{err("condition")}</Text>}
          <Text style={{ fontWeight: "600", marginTop: 8 }}>Temizlik seviyesi</Text>
          <Chips options={LEVELS} value={home.level} onChange={(v) => set("level", v)} />
          {err("level") && <Text style={{ color: C.err }}>{err("level")}</Text>}
        </Card>
      )}

      {step === 1 && cat !== "ev" && (
        <Card>
          <H icon={CATS.find((c) => c.code === cat)?.icon}>{CATS.find((c) => c.code === cat)?.label} bilgileri</H>
          {FORMS[cat]?.map((f) =>
            f.kind === "num" ? (
              <Stepper key={f.key} label={f.label} value={other[f.key] as number | undefined} max={f.max ?? 100} step={f.step ?? 1} onChange={(v) => setOther({ ...other, [f.key]: v })} error={err(f.key)} />
            ) : (
              <View key={f.key} style={{ marginTop: 8 }}>
                <Text style={{ fontWeight: "600" }}>{f.label}</Text>
                {f.kind === "bool" ? (
                  <Chips options={[...YESNO]} value={other[f.key] === undefined ? undefined : other[f.key] ? "e" : "h"} onChange={(v) => setOther({ ...other, [f.key]: v === "e" })} />
                ) : (
                  <Chips options={f.options} value={other[f.key] as string | undefined} onChange={(v) => setOther({ ...other, [f.key]: v })} />
                )}
                {err(f.key) && <Text style={{ color: C.err }}>{err(f.key)}</Text>}
              </View>
            ),
          )}
        </Card>
      )}

      {step === 2 && (
        <Card>
          <H icon="add-circle">Ek hizmetler</H>
          {EXTRAS.map((e) => {
            const p = config.prices[`extra.${e.code}`];
            const perUnit = e.unit !== "TL";
            return <Stepper key={e.code} label={`${e.label}${p !== undefined ? `\n${formatTL(p)}${perUnit ? ` / ${e.unitLabel}` : ""}` : ""}`} value={home.extras?.[e.code] ?? 0} max={perUnit ? 500 : 1} onChange={(v) => setHome((h) => ({ ...h, extras: { ...h.extras, [e.code]: v } }))} />;
          })}
          {config.zones.length > 0 && (
            <>
              <Text style={{ fontWeight: "600", marginTop: 12 }}>Konum / ulaşım bölgesi</Text>
              <Chips options={config.zones} value={zone} onChange={setZone} />
            </>
          )}
        </Card>
      )}

      {step === 3 && (
        <FadeIn>
        <Card style={{ overflow: "hidden" }}>
          <Confetti run={!quote.quoteOnly} />
          {quote.quoteOnly ? (
            <><H>Keşif sonrası teklif</H><Muted>Bu alanlarda fiyat yerinde keşif sonrası belirlenir. Keşif randevusu oluşturun.</Muted></>
          ) : (
            <>
              <View style={{ backgroundColor: "#e9f9ef", padding: 10, borderRadius: 12, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" }}>
                <Ionicons name="checkmark-circle" size={24} color={C.ok} />
                <Text style={{ color: C.ok, fontWeight: "900", fontSize: 19 }}>{config.published ? "Fiyatınız Hazır!" : "Tahmini fiyatınız hazır!"}</Text>
              </View>
              <CountUp value={quote.total} style={{ fontSize: 44, fontWeight: "900", color: C.navy800, textAlign: "center", marginVertical: 10 }} />
              {cat === "ev" && <Text style={{ textAlign: "center", fontWeight: "700" }}>{home.roomType} {RESIDENCE_TYPES.find((r) => r.code === home.residenceType)?.label} | {home.squareMeters} m²</Text>}
              {!config.published && <Notice>Tarifemiz henüz kesinleşmedi. Tutar bilgi amaçlıdır; kesin fiyat randevu onayında bildirilir.</Notice>}
              <H>Fiyat detayları</H>
              {quote.lines.map((l) => (
                <View key={l.key + l.label} style={{ flexDirection: "row", justifyContent: "space-between", gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line, borderStyle: "dashed" }}>
                  <Text style={{ flex: 1 }}>{l.label}</Text><Text style={{ fontWeight: "800" }}>{formatTL(l.amount)}</Text>
                </View>
              ))}
              <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 10 }}><Text style={{ fontWeight: "800" }}>Toplam</Text><Text style={{ fontWeight: "900" }}>{formatTL(quote.total)}</Text></View>
              {cat === "ev" && <Image source={imageFor(config, "hero")!} style={{ width: "100%", height: 150, borderRadius: 14, marginTop: 6 }} resizeMode="cover" />}
            </>
          )}
        </Card>
        </FadeIn>
      )}

      {showErr && quote.issues.length > 0 && <Notice kind="err">{quote.issues.map((i) => `• ${i.message}`).join("\n")}</Notice>}

      {step < 3 && !quote.quoteOnly && (
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <Muted>{config.published ? "Ara toplam" : "Tahmini ara toplam"}</Muted>
          <CountUp value={quote.total} duration={400} style={{ fontSize: 22, fontWeight: "900", color: C.navy800 }} />
        </View>
      )}
      <View style={{ gap: 10 }}>
        {step < 3 ? (
          <Btn icon={step === 1 && cat === "ev" ? "arrow-forward" : "calculator"} title={step === 1 && cat === "ev" ? "Devam" : "Fiyatı Hesapla"} onPress={next} />
        ) : (
          <Btn kind="navy" icon="calendar" title="Randevu Oluştur" onPress={() => { setDraft(input); router.push("/rezervasyon"); }} />
        )}
        {step > 1 && <Btn kind="outline" icon="arrow-back" title="Geri" onPress={() => setStep(cat === "ev" ? step - 1 : 1)} />}
      </View>
    </ScrollView>
  );
}
