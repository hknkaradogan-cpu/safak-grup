// Hizmet Detayları: görsel, açıklama, neler dahil, ek hizmetler, fiyat hesapla
import { router, Stack, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Image, ScrollView, Text, View } from "react-native";
import { EXTRAS, formatTL } from "@safak/pricing";
import { FadeIn } from "@/components/fx";
import { Btn, Card, H, Muted, type IconName } from "@/components/ui";
import { imageFor } from "@/lib/api";
import { svcByCode } from "@/lib/services";
import { useApp } from "@/lib/store";
import { C } from "@/lib/theme";

const EXTRA_ICON: Record<string, IconName> = { koltuk: "bed-outline", hali: "grid-outline", yatak: "bed", perde: "albums-outline", firin: "flame-outline", buzdolabi: "snow-outline", cam: "browsers-outline", balkon: "sunny-outline", mutfak_dolabi: "file-tray-stacked-outline", insaat_kalintisi: "construct-outline", zemin_cilalama: "color-wand-outline" };

export default function ServiceDetail() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const sv = svcByCode(code);
  const { config } = useApp();
  if (!sv) return null;
  const img = imageFor(config, sv.slug);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
      <Stack.Screen options={{ title: "Hizmet Detayları" }} />
      {img ? <Image source={img} style={{ width: "100%", height: 240 }} resizeMode="cover" /> : null}
      <View style={{ padding: 16, marginTop: -26 }}>
        <FadeIn>
          <Card>
            <Text style={{ fontSize: 24, fontWeight: "900", color: C.navy800, marginBottom: 6 }}>{sv.title}</Text>
            <Muted>{sv.intro}</Muted>
            <View style={{ marginTop: 12 }}>
              {sv.includes.map((t) => (
                <View key={t} style={{ flexDirection: "row", gap: 10, alignItems: "center", paddingVertical: 5 }}><Ionicons name="checkmark-circle" size={21} color={C.ok} /><Text style={{ fontSize: 15, color: C.ink }}>{t}</Text></View>
              ))}
            </View>
            <Btn kind="gold" icon="calculator" title={sv.code === "ozel" ? "Keşif ve teklif iste" : "Fiyat Hesapla"} style={{ marginTop: 14 }} onPress={() => router.push({ pathname: "/fiyat", params: { k: sv.code } })} />
          </Card>
        </FadeIn>
        {sv.code === "ev" && (
          <FadeIn delay={150}>
            <Card>
              <H icon="add-circle">Ek Hizmetler</H>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                {EXTRAS.map((e) => (
                  <View key={e.code} style={{ width: "30.5%", backgroundColor: "#f4f7fd", borderRadius: 14, padding: 10, alignItems: "center", gap: 6 }}>
                    <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.white, alignItems: "center", justifyContent: "center" }}><Ionicons name={EXTRA_ICON[e.code] ?? "sparkles"} size={21} color={C.navy800} /></View>
                    <Text style={{ fontSize: 12, fontWeight: "700", color: C.navy800, textAlign: "center" }} numberOfLines={2}>{e.label.replace(/ \(.*\)/, "")}</Text>
                    {config?.prices[`extra.${e.code}`] !== undefined && <Text style={{ fontSize: 11, color: C.muted }}>{formatTL(config.prices[`extra.${e.code}`])}</Text>}
                  </View>
                ))}
              </View>
            </Card>
          </FadeIn>
        )}
        {(sv.code === "otel" || sv.code === "rezidans" || sv.code === "ofis") && <Btn kind="outline" icon="people" title="Personel talep et" onPress={() => router.push("/personel-talebi")} />}
      </View>
    </ScrollView>
  );
}
