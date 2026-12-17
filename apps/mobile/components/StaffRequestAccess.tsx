// Mağazadan indiren personel: şifresiz hesap talebi. Yönetici hesabı açıp e-posta + şifreyi WhatsApp/SMS ile gönderir.
import { useState } from "react";
import { View } from "react-native";
import { Btn, Check, Field, Muted, Notice } from "./ui";
import { FormError, requestStaffAccess } from "@/lib/data";

export function StaffRequestAccess({ onBack }: { onBack: () => void }) {
  const [f, setF] = useState({ full_name: "", phone: "", city: "", district: "", note: "" });
  const [kvkk, setKvkk] = useState(false);
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));
  async function send() {
    setBusy(true); setMsg(null); setIssues({});
    try { await requestStaffAccess({ ...f, kvkk }); setDone(true); }
    catch (e) { setIssues((e as FormError).issues ?? {}); setMsg({ kind: "err", text: (e as Error).message }); }
    setBusy(false);
  }
  if (done) return (
    <View style={{ marginTop: 10, gap: 10 }}>
      <Notice kind="ok">Talebiniz yöneticiye iletildi. Hesabınız açılınca giriş e-postanız ve şifreniz telefonunuza (WhatsApp / SMS) gönderilecek.</Notice>
      <Btn icon="log-in" title="Bilgilerim geldi, giriş yap" onPress={onBack} />
    </View>
  );
  return (
    <View style={{ marginTop: 10 }}>
      <Muted>Şifre belirlemenize gerek yok. Yönetici hesabınızı açar ve giriş bilgilerinizi size gönderir.</Muted>
      <Field label="Ad soyad" value={f.full_name} onChangeText={set("full_name")} error={issues.full_name} autoComplete="name" />
      <Field label="Cep telefonu" keyboardType="phone-pad" placeholder="05xx xxx xx xx" value={f.phone} onChangeText={set("phone")} error={issues.phone} />
      <Field label="Şehir" value={f.city} onChangeText={set("city")} />
      <Field label="İlçe" value={f.district} onChangeText={set("district")} />
      <Field label="Not (isteğe bağlı)" multiline value={f.note} onChangeText={set("note")} placeholder="ör. Daha önce May Şafak Grup'ta çalıştım / ekip şefi Ayşe Hanım yönlendirdi" />
      <Check checked={kvkk} onToggle={() => setKvkk(!kvkk)}>KVKK Aydınlatma Metni&apos;ni okudum; adımın ve telefonumun işe alım için işlenmesini kabul ediyorum.</Check>
      {issues.kvkk ? <Notice kind="err">{issues.kvkk}</Notice> : null}
      {msg ? <Notice kind={msg.kind}>{msg.text}</Notice> : null}
      <Btn kind="gold" icon="paper-plane" title="Hesap talep et" onPress={send} loading={busy} style={{ marginTop: 8 }} />
      <Btn kind="outline" title="Zaten hesabım var, giriş yap" onPress={onBack} style={{ marginTop: 10 }} />
    </View>
  );
}
