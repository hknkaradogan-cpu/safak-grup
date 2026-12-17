import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Notice } from "@/components/ui";
import { useApp } from "@/lib/store";
import { imageFor } from "@/lib/api";
import { configured } from "@/lib/supabase";
import { C } from "@/lib/theme";

function Big({ icon, title, sub, onPress, gold }: { icon: keyof typeof Ionicons.glyphMap; title: string; sub?: string; onPress: () => void; gold?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: gold ? C.gold : C.white, borderRadius: 16, paddingVertical: 16, paddingHorizontal: 18, marginBottom: 12, opacity: pressed ? 0.9 : 1, shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 8, elevation: 3 })}>
      <Ionicons name={icon} size={28} color={C.navy800} />
      <View>
        <Text style={{ fontSize: 18, fontWeight: "800", color: C.navy800 }}>{title}</Text>
        {sub ? <Text style={{ color: C.navy800, opacity: 0.8 }}>{sub}</Text> : null}
      </View>
    </Pressable>
  );
}

export default function Home() {
  const top = useSafeAreaInsets().top;
  const { profile, configError, config } = useApp();
  const hero = imageFor(config, "hero");
  const isStaff = profile && profile.role !== "musteri";
  return (
    <ScrollView style={{ backgroundColor: C.navy900 }} contentContainerStyle={{ flexGrow: 1 }}>
      <LinearGradient colors={[C.navy900, C.navy700]} style={{ paddingTop: top + 24, paddingHorizontal: 20, paddingBottom: 28, flexGrow: 1 }}>
        <Text style={{ fontSize: 34, fontWeight: "900", color: C.white, textAlign: "center" }}>ŞAFAK<Text style={{ color: C.gold }}>GRUP</Text></Text>
        <Text style={{ color: "#c9d5ee", textAlign: "center", letterSpacing: 1 }}>Temizlik Hizmetleri</Text>
        {hero ? <Image source={{ uri: hero }} style={{ width: "100%", height: 180, borderRadius: 16, marginTop: 20 }} resizeMode="cover" /> : null}
        <Text style={{ color: C.white, fontSize: 26, fontWeight: "800", marginTop: hero ? 20 : 36, marginBottom: 24 }}>Temiz Bir Yaşam{"\n"}Daha Mutlu Yarınlar…</Text>
        {!configured && <Notice kind="err">Uygulama yapılandırılmadı: .env dosyasındaki EXPO_PUBLIC_* değerlerini girin.</Notice>}
        {configured && configError ? <Notice kind="warn">{configError}</Notice> : null}
        <Big gold icon="calculator" title="Fiyat Hesapla" sub="Hemen teklif al" onPress={() => router.push("/fiyat")} />
        <Big icon="grid" title="Hizmetlerimiz" onPress={() => router.push("/hizmetler")} />
        <Big icon="calendar" title="Randevu Oluştur" onPress={() => router.push("/fiyat")} />
        <Big icon="people" title="Personel Talebi" onPress={() => router.push("/personel-talebi")} />
        {(profile?.role === "yonetici" || config?.demo) && <Big icon="settings" title="Yönetim" sub="Fiyat · Fotoğraf · İletişim" onPress={() => router.push("/yonetim")} />}
        {isStaff && <Big icon="briefcase" title="Görevlerim" sub="Personel paneli" onPress={() => router.push("/personel")} />}
      </LinearGradient>
    </ScrollView>
  );
}
