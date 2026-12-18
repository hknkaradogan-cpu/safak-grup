// Giriş: Müşteri / Personel sekmeleri. Yönetici girişi ayrıdır (giris?tur=yonetici); müşteri ekranında görünmez.
import { BrandBar } from "@/components/BrandBar";
import { KScroll } from "@/components/KScroll";
import { useEffect, useState } from "react";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";
import { FadeIn } from "@/components/fx";
import { Btn, Card, Check, Chips, DemoBanner, Field, H, Muted, Notice } from "@/components/ui";
import { DEMO_LOGINS } from "@/lib/demo";
import { StaffRequestAccess } from "@/components/StaffRequestAccess";
import { AuthError, useApp, type LoginKind } from "@/lib/store";
import { DEMO } from "@/lib/supabase";
import { rememberedId, setRemember } from "@/lib/remember";
import { ADMIN_APP, ADMIN_LOGIN_ALLOWED } from "@/lib/variant";
import { C } from "@/lib/theme";

const KINDS = [
  { code: "musteri", label: "Müşteri", icon: "person" },
  { code: "personel", label: "Personel", icon: "briefcase" },
] as const;

export default function Login() {
  const p = useLocalSearchParams<{ tur?: LoginKind; sonra?: string }>();
  const { login, register } = useApp();
  // Yönetim uygulamasında yalnız yönetici girişi; müşteri uygulamasında yönetici girişi yok
  const [kind, setKind] = useState<LoginKind>(ADMIN_APP ? "yonetici" : p.tur === "yonetici" && !ADMIN_LOGIN_ALLOWED ? "musteri" : p.tur ?? "musteri");
  const [mode, setMode] = useState<"giris" | "kayit">("giris");
  const [f, setF] = useState({ identifier: "", password: "", full_name: "", phone: "", email: "", city: "", district: "", address: "" });
  const [kvkk, setKvkk] = useState(false);
  const [remember, setRem] = useState(true);
  // Son girilen telefon / kullanıcı adı hazır gelsin
  useEffect(() => { let on = true; rememberedId(kind).then((v) => on && setF((o) => ({ ...o, identifier: v || "" }))); return () => { on = false; }; }, [kind]);
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });

  const after = (k: LoginKind) => {
    if (k === "yonetici") router.replace("/yonetim");
    else if (k === "personel") router.replace("/personel");
    else if (p.sonra) router.replace(p.sonra as "/rezervasyon");
    else router.back();
  };

  async function submit() {
    setMsg(null); setIssues({});
    setBusy(true);
    try {
      if (mode === "giris") {
        if (!f.identifier.trim() || !f.password) throw new AuthError("Bilgilerinizi ve şifrenizi girin.");
        await login(kind, f.identifier, f.password);
        await setRemember(remember, kind, f.identifier).catch(() => {});
        after(kind);
      } else {
        if (!kvkk) throw new AuthError("KVKK aydınlatma metnini onaylamalısınız.");
        const r = await register(kind === "personel" ? "personel" : "musteri", f);
        if (r === "onay_bekliyor") { setMode("giris"); setMsg({ kind: "ok", text: "Personel kaydınız alındı. Yönetici onayladıktan sonra telefonunuz ve şifrenizle giriş yapabilirsiniz." }); }
        else after("musteri");
      }
    } catch (e) {
      const a = e as AuthError;
      setIssues(a.issues ?? {}); setMsg({ kind: "err", text: a.message });
    }
    setBusy(false);
  }

  const idLabel = kind === "yonetici" ? (DEMO ? "Kullanıcı adı" : "E-posta") : DEMO ? "Cep telefonu" : "E-posta";

  return (
    <KScroll contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      {kind === "yonetici" ? <Stack.Screen options={{ title: "Yönetici Girişi" }} /> : null}
      <BrandBar sub={kind === "yonetici" ? "Yönetim Uygulaması" : undefined} />
      {DEMO && <DemoBanner />}
      {kind === "yonetici" ? null : <Chips options={KINDS.map((k) => ({ ...k }))} value={kind} onChange={(k) => { setKind(k); setMode("giris"); setMsg(null); setIssues({}); }} />}
      <FadeIn key={`${kind}-${mode}`}>
        <Card>
          <H icon={kind === "yonetici" ? "shield-checkmark" : kind === "personel" ? "briefcase" : mode === "giris" ? "log-in" : "person-add"}>
            {kind === "yonetici" ? "Yönetici girişi" : kind === "personel" ? (mode === "giris" ? "Personel girişi" : "Personel hesap talebi") : mode === "giris" ? "Müşteri girişi" : "Müşteri üyeliği"}
          </H>
          {kind === "personel" && mode === "kayit" ? <StaffRequestAccess onBack={() => { setMode("giris"); setMsg(null); }} /> : <>
          {kind === "musteri" && mode === "kayit" && <Muted>Adresinizi bir kez girin; randevularda otomatik gelsin.</Muted>}

          {mode === "giris" ? (
            <View style={{ marginTop: 10 }}>
              <Field label={idLabel} value={f.identifier} onChangeText={set("identifier")} autoCapitalize="none" keyboardType={kind !== "yonetici" && DEMO ? "phone-pad" : "email-address"} placeholder={kind === "yonetici" ? "" : DEMO ? "05xx xxx xx xx" : "ornek@eposta.com"} />
              <Field label="Şifre" secureTextEntry value={f.password} onChangeText={set("password")} />
              <Check checked={remember} onToggle={() => setRem(!remember)}>Beni hatırla</Check>
            </View>
          ) : (
            <View style={{ marginTop: 10 }}>
              <Field label="Ad soyad" value={f.full_name} onChangeText={set("full_name")} error={issues.full_name} autoComplete="name" />
              <Field label="Cep telefonu" keyboardType="phone-pad" placeholder="05xx xxx xx xx" value={f.phone} onChangeText={set("phone")} error={issues.phone} />
              {!DEMO && <Field label="E-posta" keyboardType="email-address" autoCapitalize="none" value={f.email} onChangeText={set("email")} error={issues.email} />}
              <Field label="Şifre (en az 6 karakter)" secureTextEntry value={f.password} onChangeText={set("password")} error={issues.password} />
              {kind === "musteri" && <>
                <Text style={{ fontWeight: "800", color: C.navy800, marginVertical: 6 }}>Adresiniz</Text>
                <Field label="Şehir" value={f.city} onChangeText={set("city")} error={issues.city} />
                <Field label="İlçe" value={f.district} onChangeText={set("district")} error={issues.district} />
                <Field label="Açık adres" multiline value={f.address} onChangeText={set("address")} error={issues.address} placeholder="Mahalle, sokak, bina no, daire no" />
              </>}
              <Check checked={kvkk} onToggle={() => setKvkk(!kvkk)}>KVKK Aydınlatma Metni&apos;ni okudum; bilgilerimin hizmet için işlenmesini kabul ediyorum.</Check>
            </View>
          )}
          {msg && <Notice kind={msg.kind === "ok" ? "ok" : "err"}>{msg.text}</Notice>}
          <Btn icon={mode === "giris" ? "log-in" : "checkmark-circle"} title={mode === "giris" ? "Giriş yap" : kind === "personel" ? "Kaydımı gönder" : "Üye ol ve devam et"} onPress={submit} loading={busy} style={{ marginTop: 8 }} />
          {kind !== "yonetici" && (
            <Btn kind="outline" title={mode === "giris" ? (kind === "personel" ? "Hesabınız yok mu? Hesap talep edin" : "Hesabınız yok mu? Üye olun") : "Zaten hesabım var, giriş yap"} onPress={() => { setMode(mode === "giris" ? "kayit" : "giris"); setMsg(null); setIssues({}); }} style={{ marginTop: 10 }} />
          )}
          </>}
        </Card>
      </FadeIn>
      {kind === "musteri" && mode === "giris" && <Btn kind="outline" icon="arrow-forward" title="Üye olmadan devam et (fiyat bak)" onPress={() => router.replace("/")} />}
      {DEMO && kind === "personel" && (
        <Notice kind="info">{`Önizleme personel hesabı: telefon ${DEMO_LOGINS.personel.phone}, şifre "${DEMO_LOGINS.personel.password}". Hesabı olmayan personel "Hesap talep edin" ile yöneticiden ister.`}</Notice>
      )}
    </KScroll>
  );
}
