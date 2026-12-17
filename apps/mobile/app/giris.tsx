import { useState } from "react";
import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { isValidTrPhone } from "@safak/pricing";
import { Btn, Card, Chips, Field, Notice } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import { C } from "@/lib/theme";

export default function Login() {
  const [mode, setMode] = useState<"giris" | "kayit">("giris");
  const [f, setF] = useState({ email: "", password: "", fullName: "", phone: "" });
  const [kvkk, setKvkk] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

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
        {mode === "kayit" && <>
          <Field label="Ad soyad" value={f.fullName} onChangeText={(v) => setF({ ...f, fullName: v })} autoComplete="name" />
          <Field label="Cep telefonu" keyboardType="phone-pad" value={f.phone} onChangeText={(v) => setF({ ...f, phone: v })} />
        </>}
        <Field label="E-posta" keyboardType="email-address" autoCapitalize="none" value={f.email} onChangeText={(v) => setF({ ...f, email: v })} autoComplete="email" />
        <Field label="Şifre" secureTextEntry value={f.password} onChangeText={(v) => setF({ ...f, password: v })} />
        {mode === "kayit" && (
          <Pressable onPress={() => setKvkk(!kvkk)} style={{ flexDirection: "row", gap: 10, marginBottom: 12 }}>
            <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: C.navy800, backgroundColor: kvkk ? C.navy800 : C.white }} />
            <Text style={{ flex: 1 }}>KVKK Aydınlatma Metni&apos;ni okudum ve kabul ediyorum.</Text>
          </Pressable>
        )}
        {msg && <Notice kind={msg.kind === "ok" ? "ok" : "err"}>{msg.text}</Notice>}
        <Btn title={mode === "giris" ? "Giriş yap" : "Üye ol"} onPress={submit} loading={busy} />
      </Card>
    </ScrollView>
  );
}
