// Hizmetler: 16 hizmet (her biri kendi fotoğrafıyla) + kurumsal hizmetler
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Image, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { formatTL } from "@safak/pricing";
import { FadeIn } from "@/components/fx";
import { Btn, PressScale } from "@/components/ui";
import { imageFor, uploadedImage } from "@/lib/api";
import { CATEGORIES16 } from "@/lib/catalog16";
import { SERVICES, singleByCode } from "@/lib/services";
import { useApp } from "@/lib/store";
import { C } from "@/lib/theme";

export default function Services() {
  const { config } = useApp();
  const { width } = useWindowDimensions();
  const w = (Math.min(width, 520) - 32 - 10) / 2;
  const corp = SERVICES.filter((s) => ["otel", "rezidans", "ozel"].includes(s.code));
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={{ fontSize: 19, fontWeight: "900", color: C.navy800, marginBottom: 10 }}>Hizmetlerimiz</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {CATEGORIES16.map((c, i) => {
          const s = c.target.type === "tekil" ? singleByCode(c.target.code) : undefined;
          const price = s ? config?.prices[s.priceKey] : undefined;
          return (
            <FadeIn key={c.slug} delay={i * 30} style={{ width: w }}>
              <PressScale label={c.title} onPress={() => router.push({ pathname: "/servis/[slug]", params: { slug: c.slug } })} style={{ width: w, backgroundColor: C.white, borderRadius: 18, overflow: "hidden", elevation: 3, shadowColor: C.navy900, shadowOpacity: 0.1, shadowRadius: 8 }}>
                <Image source={uploadedImage(config, c.slug) ?? c.image} style={{ width: w, height: w * 0.72 }} resizeMode="cover" />
                <LinearGradient colors={[C.navy800, C.navy900]} style={{ padding: 10, gap: 2 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><Ionicons name={c.icon} size={16} color={C.gold} /><Text style={{ color: C.white, fontWeight: "900", flex: 1 }} numberOfLines={2}>{c.title}</Text></View>
                  <Text style={{ color: C.gold, fontSize: 12, fontWeight: "700" }}>{s ? (price !== undefined ? `${formatTL(price)} / ${s.unitLabel}` : "Teklifle") : "Fiyatını hesapla ›"}</Text>
                </LinearGradient>
              </PressScale>
            </FadeIn>
          );
        })}
      </View>
      <Text style={{ fontSize: 19, fontWeight: "900", color: C.navy800, marginTop: 22, marginBottom: 10 }}>Kurumsal hizmetler</Text>
      {corp.map((sv) => {
        const img = imageFor(config, sv.slug);
        return (
          <PressScale key={sv.code} label={sv.title} onPress={() => router.push({ pathname: "/hizmet/[code]", params: { code: sv.code } })}
            style={{ backgroundColor: C.white, borderRadius: 18, overflow: "hidden", marginBottom: 12, flexDirection: "row", alignItems: "center", elevation: 2 }}>
            {img ? <Image source={img} style={{ width: 120, height: 90 }} /> : null}
            <View style={{ flex: 1, padding: 12 }}><Text style={{ fontWeight: "900", color: C.navy800 }}>{sv.title}</Text><Text style={{ color: C.muted, fontSize: 12 }}>{sv.short}</Text></View>
            <Ionicons name="chevron-forward" size={20} color={C.muted} style={{ marginRight: 10 }} />
          </PressScale>
        );
      })}
      <View style={{ backgroundColor: C.navy800, borderRadius: 20, overflow: "hidden", marginTop: 4 }}>
        {imageFor(config, "personel") ? <Image source={imageFor(config, "personel")!} style={{ width: "100%", height: 140 }} /> : null}
        <View style={{ padding: 16, gap: 10 }}>
          <Text style={{ color: C.white, fontSize: 18, fontWeight: "900" }}>Ek Personel Temini</Text>
          <Text style={{ color: "#c9d5ee" }}>Otel, site ve işletmeler için kat görevlisi, temizlik personeli, ekip şefi. Tam gün veya saatlik; ek mesai yönetici tarifesiyle.</Text>
          <Btn kind="gold" icon="people" title="Personel talep et" onPress={() => router.push("/personel-talebi")} />
        </View>
      </View>
    </ScrollView>
  );
}
