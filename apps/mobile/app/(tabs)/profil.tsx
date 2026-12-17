import { router } from "expo-router";
import { Linking, ScrollView, Text } from "react-native";
import { Btn, Card, H, Muted, Notice } from "@/components/ui";
import { useApp } from "@/lib/store";
import { API_URL, supabase } from "@/lib/supabase";

const ROLE: Record<string, string> = { musteri: "Müşteri", personel: "Personel", ekip_sefi: "Ekip şefi", yonetici: "Yönetici" };

export default function Profile() {
  const { session, profile, config } = useApp();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 4 }}>
      {session ? (
        <Card>
          <H>{profile?.full_name ?? session.user.email}</H>
          <Muted>{session.user.email} · {ROLE[profile?.role ?? "musteri"]}</Muted>
          {profile && profile.role !== "musteri" && <Btn title="Görevlerim (personel paneli)" onPress={() => router.push("/personel")} style={{ marginTop: 12 }} />}
          {profile?.role === "yonetici" && <Btn kind="gold" title="⚙️ Yönetim (fiyat, fotoğraf, iletişim)" onPress={() => router.push("/yonetim")} style={{ marginTop: 10 }} />}
          {(profile?.role === "yonetici" || profile?.role === "ekip_sefi") && <Btn kind="outline" title="Tam yönetim paneli (web)" onPress={() => Linking.openURL(`${API_URL}/yonetim`)} style={{ marginTop: 10 }} />}
          <Btn kind="outline" title="Çıkış yap" onPress={() => supabase.auth.signOut()} style={{ marginTop: 10 }} />
        </Card>
      ) : (
        <Card><H>Hoş geldiniz</H><Muted>Randevu oluşturmak ve işlerinizi takip etmek için giriş yapın.</Muted><Btn title="Giriş yap / Üye ol" onPress={() => router.push("/giris")} style={{ marginTop: 12 }} /></Card>
      )}
      {config?.demo && !session && <Card><Notice kind="warn">Önizleme modu: veritabanı bağlı değil.</Notice><Btn kind="gold" title="⚙️ Yönetim ekranlarını önizle" onPress={() => router.push("/yonetim")} /></Card>}
      <Card>
        <H>{config?.company.name ?? "Şafak Grup"}</H>
        {config?.company.phones.map((p) => <Btn key={p} kind="gold" title={`☎ ${p}`} onPress={() => Linking.openURL(`tel:${p.replace(/[^\d+]/g, "")}`)} style={{ marginBottom: 8 }} />)}
        {config?.company.emails.map((e) => <Btn key={e} kind="outline" title={`✉ ${e}`} onPress={() => Linking.openURL(`mailto:${e}`)} style={{ marginBottom: 8 }} />)}
        {config?.company.address ? <Muted>📍 {config.company.address}</Muted> : null}
        {config?.company.whatsapp ? <Btn kind="outline" title="WhatsApp" onPress={() => Linking.openURL(`https://wa.me/${config.company.whatsapp.replace(/\D/g, "")}`)} style={{ marginTop: 10 }} /> : null}
        <Btn kind="outline" title="KVKK Aydınlatma Metni" onPress={() => Linking.openURL(`${API_URL}/kvkk`)} style={{ marginTop: 10 }} />
        <Text style={{ marginTop: 12, color: "#5b6780", fontSize: 12 }}>Sürüm 1.0.0</Text>
      </Card>
    </ScrollView>
  );
}
