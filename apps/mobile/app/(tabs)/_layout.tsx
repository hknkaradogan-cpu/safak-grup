import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { C } from "@/lib/theme";

const icon = (name: keyof typeof Ionicons.glyphMap) => ({ color, size }: { color: unknown; size: number }) => <Ionicons name={name} color={String(color)} size={size} />;

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: C.navy800, tabBarInactiveTintColor: C.muted, headerStyle: { backgroundColor: C.navy800 }, headerTintColor: C.white, headerTitleStyle: { fontWeight: "800" } }}>
      <Tabs.Screen name="index" options={{ title: "Ana Sayfa", headerShown: false, tabBarIcon: icon("home") }} />
      <Tabs.Screen name="fiyat" options={{ title: "Fiyat Hesapla", tabBarLabel: "Teklifler", tabBarIcon: icon("calculator") }} />
      <Tabs.Screen name="islerim" options={{ title: "İş Takip", tabBarLabel: "İşlerim", tabBarIcon: icon("mail-open") }} />
      <Tabs.Screen name="profil" options={{ title: "Profil", tabBarIcon: icon("person") }} />
    </Tabs>
  );
}
