// Belgelerimiz ve Referanslar: ruhsat, iş yeri açma belgesi, sigorta, sertifikalar + galeri
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Image, Linking, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { FadeIn } from "@/components/fx";
import { Card, H, Muted } from "@/components/ui";
import { absUrl } from "@/lib/api";
import { listDocuments, type SiteDocument } from "@/lib/data";
import { useApp } from "@/lib/store";
import { C } from "@/lib/theme";

export default function Documents() {
  const { config } = useApp();
  const [docs, setDocs] = useState<SiteDocument[]>([]);
  const [big, setBig] = useState<SiteDocument | null>(null);
  useFocusEffect(useCallback(() => { listDocuments().then(setDocs).catch(() => {}); }, []));
  const gallery = config?.images.filter((i) => i.slot === "galeri") ?? [];
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <FadeIn>
        <Card style={{ backgroundColor: C.navy800 }}>
          <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
            <Ionicons name="shield-checkmark" size={40} color={C.gold} />
            <View style={{ flex: 1 }}><Text style={{ color: C.white, fontWeight: "900", fontSize: 18 }}>Evinizi güvenle teslim edin</Text><Text style={{ color: "#c7d6fb" }}>Resmi belgelerimiz ve tamamladığımız işler.</Text></View>
          </View>
        </Card>
      </FadeIn>
      <H icon="ribbon">Belgelerimiz</H>
      {docs.length === 0 ? <Card><Muted>Belgeler yakında eklenecek.</Muted></Card> : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
          {docs.map((d, i) => (
            <FadeIn key={d.id} delay={i * 60} style={{ width: "48%" }}>
              <Pressable accessibilityLabel={d.title} onPress={() => (d.kind === "pdf" ? Linking.openURL(absUrl(d.url)) : setBig(d))} style={{ backgroundColor: C.white, borderRadius: 16, padding: 8, gap: 6, elevation: 2, shadowColor: C.navy900, shadowOpacity: 0.08, shadowRadius: 8 }}>
                {d.kind === "image" ? <Image source={{ uri: absUrl(d.url) }} style={{ width: "100%", aspectRatio: 3 / 4, borderRadius: 10, backgroundColor: C.line }} /> :
                  <View style={{ aspectRatio: 3 / 4, borderRadius: 10, backgroundColor: "#fdecec", alignItems: "center", justifyContent: "center" }}><Text style={{ fontWeight: "900", color: "#991b1b", fontSize: 26 }}>PDF</Text></View>}
                <Text style={{ fontWeight: "800", color: C.navy800 }}>✔ {d.title}</Text>
              </Pressable>
            </FadeIn>
          ))}
        </View>
      )}
      {gallery.length > 0 && (
        <>
          <H icon="images">Çalışmalarımızdan</H>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {gallery.map((g) => <Image key={g.id} source={{ uri: absUrl(g.url) }} style={{ width: "48%", aspectRatio: 4 / 3, borderRadius: 12 }} />)}
          </View>
        </>
      )}
      <Modal visible={!!big} transparent animationType="fade" onRequestClose={() => setBig(null)}>
        <Pressable onPress={() => setBig(null)} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.92)", justifyContent: "center", padding: 12 }}>
          {big && <Image source={{ uri: absUrl(big.url) }} style={{ width: "100%", height: "80%" }} resizeMode="contain" />}
          {big && <Text style={{ color: "#fff", textAlign: "center", fontWeight: "800", marginTop: 8 }}>{big.title}</Text>}
        </Pressable>
      </Modal>
    </ScrollView>
  );
}
