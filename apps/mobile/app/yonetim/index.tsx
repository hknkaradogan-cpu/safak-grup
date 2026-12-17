import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Muted, Notice } from "@/components/ui";
import { useApp } from "@/lib/store";
import { C } from "@/lib/theme";

const ITEMS = [
  { href: "/yonetim/fiyatlar", icon: "pricetags", title: "Fiyatları düzenle", sub: "Tüm fiyatları kendiniz yazın, kaydedin" },
  { href: "/yonetim/fotograflar", icon: "images", title: "Fotoğraflar", sub: "Ana sayfa, hizmetler ve galeri" },
  { href: "/yonetim/bilgiler", icon: "call", title: "İletişim bilgileri", sub: "Site adı, telefonlar, e-postalar, adres" },
] as const;

export default function AdminHome() {
  const { profile, config } = useApp();
  if (profile?.role !== "yonetici" && !config?.demo) return <View style={{ padding: 16 }}><Notice kind="err">Bu bölüm yalnızca yönetici hesabı içindir.</Notice></View>;
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      {config?.demo && <Notice kind="warn">Önizleme modu: veritabanı bağlı değil, değişiklikler geçicidir.</Notice>}
      {config && <Notice kind={config.published ? "ok" : "warn"}>{config.published ? "✅ Tarife yayında" : "⚠️ Tarife taslak: müşteriler fiyatı 'tahmini' görüyor"}</Notice>}
      {ITEMS.map((it) => (
        <Pressable key={it.href} onPress={() => router.push(it.href)} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: C.white, padding: 18, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: C.line, opacity: pressed ? 0.85 : 1 })}>
          <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: "#fff4d1", alignItems: "center", justifyContent: "center" }}><Ionicons name={it.icon} size={24} color={C.navy800} /></View>
          <View style={{ flex: 1 }}><Text style={{ fontSize: 17, fontWeight: "800", color: C.navy800 }}>{it.title}</Text><Muted>{it.sub}</Muted></View>
          <Ionicons name="chevron-forward" size={22} color={C.muted} />
        </Pressable>
      ))}
      <Muted>Rezervasyon onayı, personel atama ve raporlar için web yönetim panelini kullanın.</Muted>
    </ScrollView>
  );
}
