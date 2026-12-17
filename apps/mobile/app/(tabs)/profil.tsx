import { useEffect, useState } from "react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Linking, Platform, ScrollView, Text, View } from "react-native";
import { useConfirm } from "@/components/confirm";
import { FadeIn } from "@/components/fx";
import { Badge, Btn, Card, DemoBanner, Field, H, Muted, Notice } from "@/components/ui";
import { customerInvite, sendVia } from "@/lib/share";
import { APP_VERSION, UpdatePrompt } from "@/components/UpdateGate";
import { BUILD, checkForUpdate, type UpdateInfo } from "@/lib/updater";
import { resetDemo } from "@/lib/demo";
import { useApp } from "@/lib/store";
import { DEMO } from "@/lib/supabase";
import { C } from "@/lib/theme";

export default function Profile() {
  const { userId, profile, config, signOut, reloadConfig, updateAddress } = useApp();
  const ask = useConfirm();
  const [edit, setEdit] = useState(false);
  const [a, setA] = useState({ city: "", district: "", address: "", phone: "" });
  const [msg, setMsg] = useState("");
  useEffect(() => { if (profile) setA({ city: profile.city, district: profile.district, address: profile.address, phone: profile.phone ?? "" }); }, [profile]);
  const tel = (p: string) => Linking.openURL(`tel:${p.replace(/[^\d+]/g, "")}`);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      {DEMO && <DemoBanner />}
      <FadeIn>
        {userId && profile ? (
          <Card>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: C.navy800, alignItems: "center", justifyContent: "center" }}><Ionicons name="person" size={26} color={C.gold} /></View>
              <View style={{ flex: 1, gap: 4 }}><Text style={{ fontSize: 18, fontWeight: "900", color: C.navy800 }}>{profile.full_name}</Text><Badge text="Müşteri" kind="gold" /></View>
            </View>
            <H icon="location">Kayıtlı adresim</H>
            {edit ? (
              <>
                <Field label="Cep telefonu" keyboardType="phone-pad" value={a.phone} onChangeText={(v) => setA({ ...a, phone: v })} />
                <Field label="Şehir" value={a.city} onChangeText={(v) => setA({ ...a, city: v })} />
                <Field label="İlçe" value={a.district} onChangeText={(v) => setA({ ...a, district: v })} />
                <Field label="Açık adres" multiline value={a.address} onChangeText={(v) => setA({ ...a, address: v })} />
                <Btn kind="gold" icon="save" title="Kaydet" onPress={async () => { await updateAddress(a); setEdit(false); setMsg("Adresiniz güncellendi."); }} />
              </>
            ) : (
              <>
                {profile.address ? <Text style={{ color: C.ink, lineHeight: 21 }}>{profile.address}{"\n"}{profile.district} / {profile.city}{"\n"}☎ {profile.phone}</Text> : <Muted>Adres eklenmemiş.</Muted>}
                <Btn kind="outline" icon="create-outline" title="Adresi düzenle" onPress={() => setEdit(true)} style={{ marginTop: 10 }} />
                <Btn kind="gold" icon="wallet" title="Cüzdanım" onPress={() => router.push("/cuzdan")} style={{ marginTop: 10 }} />
              </>
            )}
            {msg ? <Notice kind="ok">{msg}</Notice> : null}
            <Btn kind="outline" icon="log-out-outline" title="Çıkış yap" onPress={signOut} style={{ marginTop: 10 }} />
          </Card>
        ) : (
          <Card>
            <H icon="hand-right">Hoş geldiniz</H>
            <Muted>Üye olmadan fiyat hesaplayabilirsiniz. Randevu için üye olun; adresiniz bir kez kaydedilir.</Muted>
            <Btn kind="gold" icon="person-add" title="Müşteri girişi / Üye ol" onPress={() => router.push({ pathname: "/giris", params: { tur: "musteri" } })} style={{ marginTop: 12 }} />
            <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
              <Btn kind="outline" icon="briefcase" title="Personel" onPress={() => router.push({ pathname: "/giris", params: { tur: "personel" } })} style={{ flex: 1 }} />
              <Btn kind="outline" icon="shield-checkmark" title="Yönetici" onPress={() => router.push({ pathname: "/giris", params: { tur: "yonetici" } })} style={{ flex: 1 }} />
            </View>
          </Card>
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
      <UpdateCheck />
      <Card style={{ backgroundColor: "#fff8e1" }}>
        <H icon="share-social">Uygulamayı paylaş</H>
        <Muted>Arkadaşınıza gönderin: açtığı sayfadan Android, iPhone veya web'i seçsin.</Muted>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
          <Btn kind="gold" icon="logo-whatsapp" title="WhatsApp" onPress={() => sendVia("whatsapp", customerInvite(config?.company))} style={{ flex: 1 }} />
          <Btn icon="share-social" title="Paylaş" onPress={() => sendVia("share", customerInvite(config?.company))} style={{ flex: 1 }} />
        </View>
      </Card>
    </ScrollView>
  );
}

/** Sürüm bilgisi + "Güncellemeleri denetle" */
function UpdateCheck() {
  const [found, setFound] = useState<UpdateInfo | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function check() {
    setBusy(true); setMsg("");
    const u = await checkForUpdate();
    setBusy(false);
    if (u) setFound(u); else setMsg(Platform.OS === "android" ? "Uygulamanız güncel." : "Web sürümü her açılışta kendiliğinden günceldir.");
  }
  return (
    <View style={{ marginTop: 12, alignItems: "center", gap: 6 }}>
      <Text style={{ color: C.muted, fontSize: 12 }}>Sürüm {APP_VERSION}{BUILD ? ` (derleme ${BUILD})` : ""}{DEMO ? " · önizleme" : ""}</Text>
      <Btn kind="outline" icon="refresh" title="Güncellemeleri denetle" onPress={check} loading={busy} />
      {msg ? <Text style={{ color: C.ok, fontWeight: "700" }}>{msg}</Text> : null}
      {found ? <UpdatePrompt force={found} onClose={() => setFound(null)} /> : null}
    </View>
  );
}
