// Yönetici: personel kayıtlarını onaylama, pasife alma, izin talepleri
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Linking, ScrollView, Text, View } from "react-native";
import { FadeIn } from "@/components/fx";
import { Badge, Btn, Card, DemoBanner, Field, H, Muted, Notice } from "@/components/ui";
import { allLeaves, createStaff, listStaff, setLeave, setStaffApproved, type StaffAccount } from "@/lib/data";
import { sendVia, staffInvite } from "@/lib/share";
import { staffEmail } from "@safak/pricing";
import { useApp } from "@/lib/store";
import { DEMO } from "@/lib/supabase";
import { C } from "@/lib/theme";

export default function StaffAdmin() {
  const [staff, setStaff] = useState<StaffAccount[]>([]);
  const [leaves, setLeaves] = useState<Awaited<ReturnType<typeof allLeaves>>>([]);
  const load = useCallback(async () => { setStaff(await listStaff(true)); setLeaves(await allLeaves()); }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const pending = staff.filter((s) => !s.approved);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {DEMO && <DemoBanner />}
      <AddStaff onDone={load} />
      <Card>
        <H icon="person-add">Onay bekleyen kayıtlar ({pending.length})</H>
        {pending.length === 0 && <Muted>Onay bekleyen personel kaydı yok.</Muted>}
        {pending.map((s, i) => (
          <FadeIn key={s.id} delay={i * 50}>
            <View style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#eef1f7", gap: 6 }}>
              <Text style={{ fontWeight: "800", color: C.navy800, fontSize: 16 }}>{s.full_name}</Text>
              <Text style={{ color: C.navy700 }} onPress={() => Linking.openURL(`tel:${s.phone}`)}>☎ {s.phone}</Text>
              <Btn kind="gold" icon="checkmark-circle" title="Onayla, giriş yapabilsin" onPress={async () => { await setStaffApproved(s.id, true); load(); }} />
            </View>
          </FadeIn>
        ))}
      </Card>
      <Card>
        <H icon="people">Aktif personel</H>
        {staff.filter((s) => s.approved).map((s) => (
          <View key={s.id} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#eef1f7", gap: 8 }}>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: "800", color: C.ink }}>{s.full_name}</Text><Muted>{s.phone}</Muted></View>
            <Btn kind="outline" title="Pasife al" onPress={async () => { await setStaffApproved(s.id, false); load(); }} style={{ minHeight: 40, paddingVertical: 6 }} />
          </View>
        ))}
      </Card>
      <Card>
        <H icon="airplane">İzin talepleri</H>
        {leaves.length === 0 && <Muted>İzin talebi yok.</Muted>}
        {leaves.map((l) => (
          <View key={l.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#eef1f7", gap: 6 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={{ fontWeight: "800" }}>{l.name}</Text><Badge text={l.status} kind={l.status === "onaylandi" ? "ok" : l.status === "reddedildi" ? "err" : "warn"} /></View>
            <Muted>{l.start_date} – {l.end_date}{l.reason ? ` · ${l.reason}` : ""}</Muted>
            {l.status === "beklemede" && (
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Btn icon="checkmark" title="Onayla" onPress={async () => { await setLeave(l.id, "onaylandi"); load(); }} style={{ flex: 1, minHeight: 42, paddingVertical: 8 }} />
                <Btn kind="danger" title="Reddet" onPress={async () => { await setLeave(l.id, "reddedildi"); load(); }} style={{ flex: 1, minHeight: 42, paddingVertical: 8 }} />
              </View>
            )}
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}

/** Geçici şifre: karışmayan harf ve rakamlarla 10 karakter */
function tempPassword() {
  const abc = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const b = new Uint8Array(10);
  (globalThis.crypto?.getRandomValues ? globalThis.crypto.getRandomValues(b) : b.forEach((_, i) => (b[i] = Math.floor(Math.random() * 256))));
  return Array.from(b, (x) => abc[x % abc.length]).join("");
}

function AddStaff({ onDone }: { onDone: () => void }) {
  const { config } = useApp();
  const domain = config?.company.staffEmailDomain || "maysafak.com";
  const empty = () => ({ full_name: "", phone: "", email: "", password: tempPassword() });
  const [f, setF] = useState(empty);
  const [emailEdited, setEmailEdited] = useState(false);
  const [sent, setSent] = useState<ReturnType<typeof empty> | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: "phone" | "password") => (v: string) => setF((o) => ({ ...o, [k]: v }));
  // Ad yazıldıkça giriş e-postası kendiliğinden oluşur (elle değiştirilmediyse)
  const setName = (v: string) => setF((o) => ({ ...o, full_name: v, email: emailEdited || !v.trim() ? (v.trim() ? o.email : "") : staffEmail(v, domain) }));

  async function create() {
    setBusy(true); setErr("");
    try { const r = await createStaff(f); setSent({ ...f, email: r?.email ?? f.email }); setF(empty()); setEmailEdited(false); onDone(); }
    catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }

  if (sent) {
    const text = staffInvite(config?.company, sent);
    return (
      <Card style={{ borderWidth: 2, borderColor: C.gold }}>
        <H icon="paper-plane">Uygulamayı {sent.full_name} kişisine gönderin</H>
        <Muted>Hesap açıldı. Aşağıdaki mesajı personelin telefonuna veya e-postasına gönderin.</Muted>
        <View style={{ backgroundColor: "#f6f8fc", borderRadius: 12, padding: 12, marginVertical: 10 }}><Text style={{ color: C.ink, lineHeight: 21 }}>{text}</Text></View>
        <View style={{ gap: 8 }}>
          <Btn kind="gold" icon="logo-whatsapp" title="WhatsApp ile gönder" onPress={() => sendVia("whatsapp", text, sent)} />
          <Btn icon="chatbubble" title="SMS ile gönder" onPress={() => sendVia("sms", text, sent)} />
          <Btn kind="outline" icon="mail" title="E-posta ile gönder" onPress={() => sendVia("email", text)} />
          <Btn kind="outline" icon="share-social" title="Başka uygulamayla paylaş" onPress={() => sendVia("share", text)} />
          <Btn kind="outline" icon="checkmark" title="Tamam" onPress={() => setSent(null)} />
        </View>
        <Notice kind="info">Personel ilk girişte geçici şifresini değiştirmeli. Personel uygulamada sadece kendine atanan işleri görür.</Notice>
      </Card>
    );
  }
  return (
    <Card>
      <H icon="person-add">Personel ekle ve uygulamayı gönder</H>
      <Muted>Hesabı siz açarsınız; personel kayıt olmadan, gönderdiğiniz e-posta ve şifreyle giriş yapar.</Muted>
      <Field label="Ad soyad" value={f.full_name} onChangeText={setName} placeholder="Ayşe Kaya" />
      <Field label="Cep telefonu" keyboardType="phone-pad" value={f.phone} onChangeText={set("phone")} placeholder="05xx xxx xx xx" />
      <Field label="Giriş e-postası (otomatik)" keyboardType="email-address" autoCapitalize="none" value={f.email} onChangeText={(v) => { setEmailEdited(true); setF((o) => ({ ...o, email: v })); }} placeholder={`ad.soyad@${domain}`} />
      <Field label="Şifre (otomatik)" autoCapitalize="none" value={f.password} onChangeText={set("password")} placeholder="en az 8 karakter" />
      <Btn kind="outline" icon="refresh" title="Yeni şifre üret" onPress={() => set("password")(tempPassword())} style={{ marginBottom: 8 }} />
      <Muted>Bu e-posta yalnızca uygulamaya giriş adıdır; ayrı bir posta kutusu açmaz. Uzantıyı (maysafak.com / safakgrup.com) "İletişim ve uygulama" bölümünden değiştirebilirsiniz.</Muted>
      {err ? <Notice kind="err">{err}</Notice> : null}
      <Btn kind="gold" icon="person-add" title="Hesabı aç" onPress={create} loading={busy} />
    </Card>
  );
}
