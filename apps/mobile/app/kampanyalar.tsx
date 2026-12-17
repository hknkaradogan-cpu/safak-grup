// Kampanyalar ve duyurular: yöneticinin "Fotoğraflar → Kampanya" bölümüne yüklediği görseller
import { Image, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { FadeIn } from "@/components/fx";
import { Btn, Card, H, Muted } from "@/components/ui";
import { absUrl } from "@/lib/api";
import { useApp } from "@/lib/store";
import { C } from "@/lib/theme";

export default function Campaigns() {
  const { config } = useApp();
  const list = (config?.images ?? []).filter((i) => i.slot === "kampanya").slice().reverse();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {list.length === 0 ? (
        <Card>
          <H icon="gift">Şu an aktif kampanya yok</H>
          <Muted>Yeni kampanya ve duyurular burada ve ana sayfadaki kayan alanda görünecek.</Muted>
          <Btn kind="gold" icon="calculator" title="Fiyat hesapla" onPress={() => router.push("/fiyat")} style={{ marginTop: 10 }} />
        </Card>
      ) : list.map((c, i) => (
        <FadeIn key={c.id} delay={i * 60}>
          <View style={{ backgroundColor: C.white, borderRadius: 18, overflow: "hidden", marginBottom: 14, elevation: 2, shadowColor: C.navy900, shadowOpacity: 0.08, shadowRadius: 8 }}>
            <Image source={{ uri: absUrl(c.url) }} style={{ width: "100%", aspectRatio: 16 / 9 }} resizeMode="cover" />
            {c.caption ? <Text style={{ padding: 14, fontWeight: "800", color: C.navy800, fontSize: 16 }}>{c.caption}</Text> : null}
          </View>
        </FadeIn>
      ))}
    </ScrollView>
  );
}
