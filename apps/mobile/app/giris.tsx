import { useState } from "react";
import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { isValidTrPhone } from "@safak/pricing";
import { FadeIn } from "@/components/fx";
import { Btn, Card, Check, Chips, Field, H, Muted, Notice, PressScale, type IconName } from "@/components/ui";
import { Ionicons } from "@expo/vector-icons";
import type { Role } from "@/lib/demo";
import { useApp } from "@/lib/store";
import { DEMO, supabase } from "@/lib/supabase";
import { C } from "@/lib/theme";

const ROLES: { role: Role; title: string; sub: string; icon: IconName }[] = [
  { role: "musteri", title: "Müşteri olarak dene", sub: "Fiyat hesapla, randevu al, işini takip et", icon: "person" },
  { role: "personel", title: "Personel olarak dene", sub: "Görevler, işe başladım / tamamlandı, fotoğraf", icon: "briefcase" },
  { role: "yonetici", title: "Yönetici olarak dene", sub: "Fiyatlar, fotoğraflar, rezervasyon onayı", icon: "settings" },
];

export default function Login() {
  const { demoLogin } = useApp();
  const [mode, setMode] = useState<"giris" | "kayit">("giris");
  const [f, setF] = useState({ email: "", password: "", fullName: "", phone: "" });
  const [kvkk, setKvkk] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  if (DEMO) {
    return (
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Notice kind="info">Önizleme sürümünde şifre gerekmez. Denemek istediğiniz rolü seçin; istediğiniz zaman Profil'den çıkış yapıp başka rolle girebilirsiniz.</Notice>
        {ROLES.map((r, i) => (
          <FadeIn key={r.role} delay={i * 80}>
            <PressScale label={r.title} onPress={async () => { await demoLogin(r.role); router.back(); }}
              style={{ flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: i === 0 ? C.gold : C.white, borderRadius: 18, padding: 18, shadowColor: C.navy900, shadowOpacity: 0.1, shadowRadius: 10, elevation: 3 }}>
              <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: i === 0 ? "rgba(10,37,84,.12)" : "#eef3ff", alignItems: "center", justifyContent: "center" }}><Ionicons name={r.icon} size={24} color={C.navy800} /></View>
              <View style={{ flex: 1 }}><Text style={{ fontSize: 17, fontWeight: "800", color: C.navy800 }}>{r.title}</Text><Muted>{r.sub}</Muted></View>
            </PressScale>
          </FadeIn>
        ))}
      </ScrollView>
    );
  }

  async function submit() {
    setMsg(null);
    if (mode === "kayit") {
      if (!f.fullName.trim()) return setMsg({ kind: "err", text: "Ad soyad girin." });
      if (!isValidTrPhone(f.phone)) return setMsg({ kind: "err", text: "Geçerli bir cep telefonu girin." });
      if (f.password.length < 8) return setMsg({ kind: "err", text: "Şifre en az 8 karakter olmalı." });
      if (!kvkk) return setMsg({ kind: "err", text: "KVKK aydınlatma metnini onaylamalısınız." });
      setBusy(true);
      const { data, error } = await supabase.auth.signUp({ email: f.email.trim(), password: f.password, options: { data: { full_name: f.fullName.trim(), phone: f.phone.replace(/\s/g, ""), kvkk_consent: "true" } } });
      setBusy(false);
      if (error) return setMsg({ kind: "err", text: error.message });
      if (!data.session) return setMsg({ kind: "ok", text: "Kaydınız alındı. E-postanızdaki bağlantıyla hesabınızı doğrulayıp giriş yapın." });
    } else {
      setBusy(true);
      const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password });
      setBusy(false);
      if (error) return setMsg({ kind: "err", text: "E-posta veya şifre hatalı." });
    }
    router.back();
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      <Chips options={[{ code: "giris", label: "Giriş yap" }, { code: "kayit", label: "Üye ol" }]} value={mode} onChange={setMode} />
      <Card>
        <H icon={mode === "giris" ? "log-in" : "person-add"}>{mode === "giris" ? "Hesabınıza giriş yapın" : "Yeni üyelik"}</H>
        {mode === "kayit" && <>
          <Field label="Ad soyad" value={f.fullName} onChangeText={(v) => setF({ ...f, fullName: v })} autoComplete="name" />
          <Field label="Cep telefonu" keyboardType="phone-pad" value={f.phone} onChangeText={(v) => setF({ ...f, phone: v })} />
        </>}
        <Field label="E-posta" keyboardType="email-address" autoCapitalize="none" value={f.email} onChangeText={(v) => setF({ ...f, email: v })} autoComplete="email" />
        <Field label="Şifre" secureTextEntry value={f.password} onChangeText={(v) => setF({ ...f, password: v })} />
        {mode === "kayit" && <Check checked={kvkk} onToggle={() => setKvkk(!kvkk)}>KVKK Aydınlatma Metni&apos;ni okudum ve kabul ediyorum.</Check>}
        {msg && <Notice kind={msg.kind === "ok" ? "ok" : "err"}>{msg.text}</Notice>}
        <Btn title={mode === "giris" ? "Giriş yap" : "Üye ol"} onPress={submit} loading={busy} style={{ marginTop: 8 }} />
      </Card>
    </ScrollView>
  );
}
