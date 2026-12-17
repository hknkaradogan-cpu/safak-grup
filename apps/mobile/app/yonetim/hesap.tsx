// Yönetici hesabı: kullanıcı adı ve şifreyi değiştirme
import { KScroll } from "@/components/KScroll";
import { useState } from "react";
import { ScrollView } from "react-native";
import { Btn, Card, DemoBanner, Field, H, Muted, Notice } from "@/components/ui";
import { AuthError, useApp } from "@/lib/store";
import { DEMO } from "@/lib/supabase";

export default function AdminAccount() {
  const { profile, changeCredentials } = useApp();
  const [f, setF] = useState({ current: "", username: profile?.username ?? "", p1: "", p2: "" });
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function save() {
    setMsg(null);
    if (!f.current) return setMsg({ kind: "err", text: "Mevcut şifrenizi girin." });
    if (f.p1 && f.p1 !== f.p2) return setMsg({ kind: "err", text: "Yeni şifreler aynı değil." });
    setBusy(true);
    try {
      await changeCredentials(f.current, { username: profile?.role === "yonetici" ? f.username : undefined, password: f.p1 || undefined });
      setF({ ...f, current: "", p1: "", p2: "" });
      setMsg({ kind: "ok", text: "Hesap bilgileriniz güncellendi. Bir sonraki girişte yenilerini kullanın." });
    } catch (e) { setMsg({ kind: "err", text: (e as AuthError).message }); }
    setBusy(false);
  }
  return (
    <KScroll contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      {DEMO && <DemoBanner />}
      {profile?.mustChange && <Notice kind="warn">Varsayılan şifreyi kullanıyorsunuz. Güvenliğiniz için lütfen değiştirin.</Notice>}
      <Card>
        <H icon="person-circle">{DEMO ? "Kullanıcı adı" : "Giriş e-postası"}</H>
        {profile?.role === "yonetici" && <Field label={DEMO ? "Kullanıcı adı" : "E-posta"} autoCapitalize="none" value={f.username} onChangeText={(v) => setF({ ...f, username: v })} />}
        <H icon="key">Yeni şifre</H>
        <Field label="Yeni şifre (en az 8 karakter)" secureTextEntry value={f.p1} onChangeText={(v) => setF({ ...f, p1: v })} />
        <Field label="Yeni şifre (tekrar)" secureTextEntry value={f.p2} onChangeText={(v) => setF({ ...f, p2: v })} />
        <H icon="lock-closed">Onay</H>
        <Field label="Mevcut şifre" secureTextEntry value={f.current} onChangeText={(v) => setF({ ...f, current: v })} />
        {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
        <Btn kind="gold" icon="save" title="Kaydet" onPress={save} loading={busy} />
        <Muted>Şifreler cihazda açık metin olarak saklanmaz.</Muted>
      </Card>
    </KScroll>
  );
}
