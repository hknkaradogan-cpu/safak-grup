import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Linking, ScrollView, Text, View } from "react-native";
import { FadeIn } from "@/components/fx";
import { Badge, Btn, Card, DemoBanner, H, Muted } from "@/components/ui";
import { resetDemo } from "@/lib/demo";
import { useApp } from "@/lib/store";
import { useConfirm } from "@/components/confirm";
import { API_URL, DEMO } from "@/lib/supabase";
import { C } from "@/lib/theme";

const ROLE: Record<string, string> = { musteri: "Müşteri", personel: "Personel", ekip_sefi: "Ekip şefi", yonetici: "Yönetici" };

export default function Profile() {
  const { userId, email, profile, config, signOut, reloadConfig } = useApp();
  const ask = useConfirm();
  const tel = (p: string) => Linking.openURL(`tel:${p.replace(/[^\d+]/g, "")}`);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {DEMO && <DemoBanner />}
      <FadeIn>
        {userId ? (
          <Card>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: C.navy800, alignItems: "center", justifyContent: "center" }}><Ionicons name="person" size={26} color={C.gold} /></View>
              <View style={{ flex: 1, gap: 4 }}><Text style={{ fontSize: 18, fontWeight: "900", color: C.navy800 }}>{profile?.full_name ?? email}</Text><Badge text={ROLE[profile?.role ?? "musteri"]} kind="gold" /></View>
            </View>
            {profile?.role === "yonetici" && <Btn kind="gold" icon="settings" title="Yönetim" onPress={() => router.push("/yonetim")} style={{ marginTop: 14 }} />}
            {profile && profile.role !== "musteri" && <Btn icon="briefcase" title="Görevlerim (personel)" onPress={() => router.push("/personel")} style={{ marginTop: 10 }} />}
            {!DEMO && (profile?.role === "yonetici" || profile?.role === "ekip_sefi") && <Btn kind="outline" icon="desktop-outline" title="Tam yönetim paneli (web)" onPress={() => Linking.openURL(`${API_URL}/yonetim`)} style={{ marginTop: 10 }} />}
            <Btn kind="outline" icon="log-out-outline" title={DEMO ? "Çıkış yap / başka rolle dene" : "Çıkış yap"} onPress={signOut} style={{ marginTop: 10 }} />
          </Card>
        ) : (
          <Card><H icon="hand-right">Hoş geldiniz</H><Muted>Randevu oluşturmak ve işlerinizi takip etmek için giriş yapın.</Muted><Btn icon="log-in" title={DEMO ? "Giriş yap (rol seç)" : "Giriş yap / Üye ol"} onPress={() => router.push("/giris")} style={{ marginTop: 12 }} /></Card>
        )}
      </FadeIn>
      <FadeIn delay={120}>
        <Card>
          <H icon="call">{config?.company.name ?? "Şafak Grup"}</H>
          {config?.company.phones.map((p) => <Btn key={p} kind="gold" icon="call" title={p} onPress={() => tel(p)} style={{ marginBottom: 8 }} />)}
          {config?.company.whatsapp ? <Btn kind="outline" icon="logo-whatsapp" title="WhatsApp" onPress={() => Linking.openURL(`https://wa.me/${config.company.whatsapp.replace(/\D/g, "")}`)} style={{ marginBottom: 8 }} /> : null}
          {config?.company.emails.map((e) => <Btn key={e} kind="outline" icon="mail" title={e} onPress={() => Linking.openURL(`mailto:${e}`)} style={{ marginBottom: 8 }} />)}
          {config?.company.address ? <Muted>📍 {config.company.address}</Muted> : null}
          {config && !config.company.phones.length && !config.company.emails.length && <Muted>İletişim bilgileri yönetici tarafından eklenecek.</Muted>}
        </Card>
      </FadeIn>
      {DEMO && <Btn kind="danger" icon="refresh" title="Önizleme verilerini sıfırla" onPress={async () => { if (await ask("Sıfırla", "Bu cihazdaki önizleme verileri silinsin mi?", { ok: "Sıfırla", destructive: true })) { await resetDemo(); await signOut(); reloadConfig(); } }} />}
      <Text style={{ marginTop: 12, color: C.muted, fontSize: 12, textAlign: "center" }}>Sürüm 1.0.0{DEMO ? " · önizleme" : ""}</Text>
    </ScrollView>
  );
}
