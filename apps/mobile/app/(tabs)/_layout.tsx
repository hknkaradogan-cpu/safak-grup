import { Redirect, Tabs } from "expo-router";
import { useApp } from "@/lib/store";
import { Ionicons } from "@expo/vector-icons";
import { C } from "@/lib/theme";

const icon = (name: keyof typeof Ionicons.glyphMap) => ({ color, size }: { color: unknown; size: number }) => <Ionicons name={name} color={String(color)} size={size} />;

export default function TabsLayout() {
  const { profile } = useApp();
  // Yönetici yalnızca yönetim ekranını, personel yalnızca kendi görevlerini görür
  if (profile?.role === "yonetici") return <Redirect href="/yonetim" />;
  if (profile?.role === "personel" || profile?.role === "ekip_sefi") return <Redirect href="/personel" />;
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: C.navy800, tabBarInactiveTintColor: C.muted, headerStyle: { backgroundColor: C.navy800 }, headerTintColor: C.white, headerTitleStyle: { fontWeight: "800" } }}>
      <Tabs.Screen name="index" options={{ title: "Ana Sayfa", headerShown: false, tabBarIcon: icon("home") }} />
      <Tabs.Screen name="hizmetler" options={{ title: "Hizmetlerimiz", tabBarLabel: "Hizmetler", tabBarIcon: icon("grid") }} />
      <Tabs.Screen name="islerim" options={{ title: "Rezervasyonlarım", tabBarLabel: "Rezervasyonlarım", tabBarIcon: icon("calendar") }} />
      <Tabs.Screen name="profil" options={{ title: "Profil", tabBarIcon: icon("person") }} />
    </Tabs>
  );
}
