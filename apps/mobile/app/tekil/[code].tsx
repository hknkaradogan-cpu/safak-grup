// Tek başına hizmet: Zemin cilalama (m²), Halı yıkama (m²), Koltuk yıkama (oturak), Perde yıkama (pencere).
// Birim fiyatı yönetici yazar; müşteri miktarı girer, toplamı anında görür ve randevu alır.
import { useMemo, useState } from "react";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Image, ScrollView, Text, View } from "react-native";
import { calculateQuote, formatTL, type QuoteInput } from "@safak/pricing";
import { CountUp, FadeIn } from "@/components/fx";
import { Btn, Card, H, Muted, Notice, Stepper } from "@/components/ui";
import { imageFor } from "@/lib/api";
import { singleByCode } from "@/lib/services";
import { useApp } from "@/lib/store";
import { C } from "@/lib/theme";

export default function SingleService() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const sv = singleByCode(code);
  const { config, setDraft } = useApp();
  const [qty, setQty] = useState(sv?.start ?? 1);
  const input: QuoteInput | null = sv ? { category: "tekil", data: { service: sv.code, quantity: qty } } : null;
  const q = useMemo(() => (input && config ? calculateQuote(input, config.prices, config.published) : null), [config, qty]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!sv) return null;
  const unit = config?.prices[sv.priceKey];
  const img = imageFor(config, sv.slug);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
      <Stack.Screen options={{ title: sv.title }} />
      {img ? <Image source={img} style={{ width: "100%", height: 220 }} resizeMode="cover" /> : (
        <View style={{ height: 150, backgroundColor: C.navy800, alignItems: "center", justifyContent: "center" }}><Ionicons name={sv.icon} size={64} color={C.gold} /></View>
      )}
      <View style={{ padding: 16, marginTop: -26 }}>
        <FadeIn>
          <Card>
            <Text style={{ fontSize: 24, fontWeight: "900", color: C.navy800 }}>{sv.title}</Text>
            <View style={{ alignSelf: "flex-start", backgroundColor: "#fff4d1", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, marginVertical: 8 }}>
              <Text style={{ fontWeight: "900", color: C.navy800, fontSize: 18 }}>{unit !== undefined ? `${formatTL(unit)} / ${sv.unitLabel}` : "Fiyat girilmedi"}</Text>
            </View>
            <Muted>{sv.intro}</Muted>
            <View style={{ marginTop: 10 }}>
              {sv.includes.map((t) => <View key={t} style={{ flexDirection: "row", gap: 10, alignItems: "center", paddingVertical: 4 }}><Ionicons name="checkmark-circle" size={20} color={C.ok} /><Text style={{ color: C.ink }}>{t}</Text></View>)}
            </View>
          </Card>
        </FadeIn>
        <FadeIn delay={120}>
          <Card>
            <H icon="calculator">Fiyat hesapla</H>
            <Stepper label={sv.unitLabel === "m²" ? "Alan (m²)" : sv.unitLabel === "oturak" ? "Oturak sayısı" : sv.unitLabel === "saat" ? "Kaç saat? (8 = tam gün)" : "Pencere sayısı"} value={qty} min={sv.min} max={sv.max} step={sv.step} onChange={setQty} />
            <View style={{ backgroundColor: C.navy800, borderRadius: 16, padding: 16, marginTop: 10 }}>
              <Text style={{ color: "#c7d6fb" }}>{qty} {sv.unitLabel} × {unit !== undefined ? formatTL(unit) : "?"}</Text>
              <CountUp value={q?.total ?? 0} style={{ color: C.white, fontSize: 32, fontWeight: "900" }} />
              <Text style={{ color: "#c7d6fb" }}>{config?.published ? "Güncel tarife" : "Tahmini fiyat · kesin fiyat randevu onayında"}</Text>
            </View>
            {q?.missingPrices.length ? <Notice kind="warn">Bu hizmetin fiyatı henüz girilmedi.</Notice> : null}
            <Btn kind="gold" icon="calendar" title="Randevu Oluştur" disabled={!q || q.total <= 0 || q.issues.length > 0} style={{ marginTop: 12 }}
              onPress={() => { setDraft(input); router.push("/rezervasyon"); }} />
          </Card>
        </FadeIn>
      </View>
    </ScrollView>
  );
}
