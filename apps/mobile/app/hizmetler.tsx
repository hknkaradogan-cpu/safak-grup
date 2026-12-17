import { router } from "expo-router";
import { ScrollView, Text } from "react-native";
import { Btn, Card, Muted } from "@/components/ui";
import { C } from "@/lib/theme";

const LIST = [
  ["ev", "🏠 Ev ve Daire Temizliği", "Evinizi tanımlayın, fiyatınızı anında görün."],
  ["otel", "🛏️ Otel Temizliği", "Oda temizliği, kat görevlisi, ortak alan."],
  ["insaat", "🏗️ İnşaat Sonrası Temizlik", "Kaba ve ince temizlik, cam ve cephe."],
  ["rezidans", "🏢 Rezidans ve Site", "Blok, merdiven, asansör, ortak alan."],
  ["ofis", "💼 Ofis ve Kurumsal", "Günlük, haftalık, aylık; sürekli personel."],
  ["ozel", "✨ Özel Temizlik", "Fabrika, AVM, hastane, okul, depo, dış cephe."],
] as const;

export default function Services() {
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      {LIST.map(([code, title, sub]) => (
        <Card key={code}>
          <Text style={{ fontSize: 18, fontWeight: "800", color: C.navy800, marginBottom: 4 }}>{title}</Text>
          <Muted>{sub}</Muted>
          <Btn kind="outline" title={code === "ozel" ? "Teklif iste" : "Fiyat hesapla"} style={{ marginTop: 12 }} onPress={() => router.push({ pathname: "/fiyat", params: { k: code } })} />
        </Card>
      ))}
      <Card><Text style={{ fontSize: 18, fontWeight: "800", color: C.navy800 }}>👥 Personel Temini</Text><Btn kind="gold" title="Personel talep et" style={{ marginTop: 12 }} onPress={() => router.push("/personel-talebi")} /></Card>
    </ScrollView>
  );
}
