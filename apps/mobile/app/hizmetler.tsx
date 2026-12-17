import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Image, ScrollView, Text, View } from "react-native";
import { FadeIn } from "@/components/fx";
import { Btn, PressScale } from "@/components/ui";
import { imageFor } from "@/lib/api";
import { SERVICES } from "@/lib/services";
import { useApp } from "@/lib/store";
import { C } from "@/lib/theme";

export default function Services() {
  const { config } = useApp();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
      {SERVICES.map((sv, i) => {
        const img = imageFor(config, sv.slug);
        return (
          <FadeIn key={sv.code} delay={i * 70}>
            <PressScale label={sv.title} onPress={() => router.push({ pathname: "/hizmet/[code]", params: { code: sv.code } })}
              style={{ backgroundColor: C.white, borderRadius: 20, overflow: "hidden", shadowColor: C.navy900, shadowOpacity: 0.1, shadowRadius: 12, elevation: 3 }}>
              {img ? <Image source={img} style={{ width: "100%", height: 160 }} /> : null}
              <View style={{ padding: 14, flexDirection: "row", alignItems: "center", gap: 12 }}>
                <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: "#fff4d1", alignItems: "center", justifyContent: "center" }}><Ionicons name={sv.icon} size={22} color={C.navy800} /></View>
                <View style={{ flex: 1 }}><Text style={{ fontSize: 17, fontWeight: "800", color: C.navy800 }}>{sv.title}</Text><Text style={{ color: C.muted }}>{sv.short}</Text></View>
                <Ionicons name="chevron-forward" size={20} color={C.muted} />
              </View>
            </PressScale>
          </FadeIn>
        );
      })}
      <FadeIn delay={450}>
        <View style={{ backgroundColor: C.navy800, borderRadius: 20, overflow: "hidden" }}>
          {imageFor(config, "personel") ? <Image source={imageFor(config, "personel")!} style={{ width: "100%", height: 150 }} /> : null}
          <View style={{ padding: 16, gap: 10 }}>
            <Text style={{ color: C.white, fontSize: 18, fontWeight: "900" }}>Personel Temini</Text>
            <Text style={{ color: "#c9d5ee" }}>Otel, site ve işletmeler için kat görevlisi, temizlik personeli, ekip şefi.</Text>
            <Btn kind="gold" icon="people" title="Personel talep et" onPress={() => router.push("/personel-talebi")} />
          </View>
        </View>
      </FadeIn>
    </ScrollView>
  );
}
