import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProvider } from "@/lib/store";
import { C } from "@/lib/theme";

export default function Root() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerStyle: { backgroundColor: C.navy800 }, headerTintColor: C.white, headerTitleStyle: { fontWeight: "800" }, contentStyle: { backgroundColor: C.bg }, headerBackTitle: "Geri" }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="rezervasyon" options={{ title: "Randevu Oluştur" }} />
          <Stack.Screen name="personel-talebi" options={{ title: "Personel Talebi" }} />
          <Stack.Screen name="hizmetler" options={{ title: "Hizmetlerimiz" }} />
          <Stack.Screen name="giris" options={{ title: "Giriş / Üye Ol", presentation: "modal" }} />
          <Stack.Screen name="personel/index" options={{ title: "Görevlerim" }} />
        </Stack>
      </AppProvider>
    </SafeAreaProvider>
  );
}
