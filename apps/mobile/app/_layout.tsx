import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProvider } from "@/lib/store";
import { ConfirmProvider } from "@/components/confirm";
import { HeaderLogout } from "@/components/HeaderLogout";
import { UpdateGate } from "@/components/UpdateGate";
import { Splash } from "@/components/Splash";
import { NotificationWatcher } from "@/components/NotificationWatcher";
import { AdminAppGate } from "@/components/AdminAppGate";
import { C } from "@/lib/theme";

export default function Root() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <ConfirmProvider>
        <UpdateGate>
        <StatusBar style="light" />
        <AdminAppGate />
        <Stack screenOptions={{ headerStyle: { backgroundColor: C.navy800 }, headerTintColor: C.white, headerTitleStyle: { fontWeight: "800" }, contentStyle: { backgroundColor: C.bg }, headerBackTitle: "Geri" }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="rezervasyon" options={{ title: "Randevu Oluştur" }} />
          <Stack.Screen name="personel-talebi" options={{ title: "Personel Talebi" }} />
          <Stack.Screen name="fiyat" options={{ title: "Fiyat Hesapla" }} />
          <Stack.Screen name="kampanyalar" options={{ title: "Kampanyalar ve Duyurular" }} />
          <Stack.Screen name="yorumlarim" options={{ title: "Yorumlarım" }} />
          <Stack.Screen name="bildirimler" options={{ title: "Bildirimler" }} />
          <Stack.Screen name="giris" options={{ title: "Giriş / Üye Ol", presentation: "modal" }} />
          <Stack.Screen name="personel/index" options={{ title: "Görevlerim", headerBackVisible: false, gestureEnabled: false, headerLeft: () => null, headerRight: () => <HeaderLogout /> }} />
          <Stack.Screen name="yonetim/index" options={{ title: "Yönetim Paneli", headerBackVisible: false, gestureEnabled: false, headerLeft: () => null, headerRight: () => <HeaderLogout /> }} />
          <Stack.Screen name="odeme" options={{ title: "Güvenli Ödeme" }} />
          <Stack.Screen name="cuzdan" options={{ title: "Cüzdanım" }} />
          <Stack.Screen name="belgeler" options={{ title: "Belgelerimiz ve Referanslar" }} />
          <Stack.Screen name="yonetim/isler" options={{ title: "İşler" }} />
          <Stack.Screen name="yonetim/belgeler" options={{ title: "Belgelerimiz" }} />
          <Stack.Screen name="yonetim/odemeler" options={{ title: "Ödemeler" }} />
          <Stack.Screen name="yonetim/personeller" options={{ title: "Personeller" }} />
          <Stack.Screen name="yonetim/hesap" options={{ title: "Hesabım" }} />
          <Stack.Screen name="yonetim/fiyatlar" options={{ title: "Fiyatları Düzenle" }} />
          <Stack.Screen name="yonetim/fotograflar" options={{ title: "Fotoğraflar" }} />
          <Stack.Screen name="yonetim/bilgiler" options={{ title: "İletişim Bilgileri" }} />
          <Stack.Screen name="yonetim/rezervasyonlar" options={{ title: "Rezervasyonlar" }} />
          <Stack.Screen name="yonetim/talepler" options={{ title: "Personel Talepleri" }} />
          <Stack.Screen name="hizmet/[code]" options={{ title: "Hizmet Detayları" }} />
          <Stack.Screen name="sohbet" options={{ title: "Sohbet" }} />
          <Stack.Screen name="mesajlar" options={{ title: "Mesajlar" }} />
          <Stack.Screen name="oda/[room]" options={{ title: "Sohbet" }} />
          <Stack.Screen name="arama" options={{ headerShown: false, presentation: "fullScreenModal" }} />
          <Stack.Screen name="bilgilerim" options={{ title: "Sigorta bilgilerim" }} />
          <Stack.Screen name="yonetim/sigorta/[id]" options={{ title: "Sigorta bilgileri" }} />
          <Stack.Screen name="yonetim/sohbetler" options={{ title: "Personel Sohbetleri" }} />
          <Stack.Screen name="yonetim/sohbet/[id]" options={{ title: "Sohbet" }} />
          <Stack.Screen name="tekil/[code]" options={{ title: "Hizmet ve Fiyat" }} />
          <Stack.Screen name="servis/[slug]" options={{ title: "Hizmet" }} />
          <Stack.Screen name="sepet" options={{ title: "Sepetim" }} />
          <Stack.Screen name="favoriler" options={{ title: "Favorilerim" }} />
          <Stack.Screen name="canli-yardim" options={{ title: "Canlı Yardım" }} />
        </Stack>
        <NotificationWatcher />
        <Splash />
        </UpdateGate>
        </ConfirmProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}
