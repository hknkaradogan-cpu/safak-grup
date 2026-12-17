// Personel: Sigorta (SGK işe giriş) bilgilerim. Yalnızca personelin kendisi ve yönetici görür.
import { KScroll } from "@/components/KScroll";
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Text, View } from "react-native";
import { Badge, Btn, Card, Check, Chips, DemoBanner, Field, H, Muted, Notice } from "@/components/ui";
import { FormError, myInsurance, saveInsurance, type InsuranceView } from "@/lib/data";
import { useApp } from "@/lib/store";
import { DEMO } from "@/lib/supabase";
import { C } from "@/lib/theme";

const EDU = ["İlkokul", "Ortaokul", "Lise", "Ön lisans", "Lisans"];
const EMPTY = { tc_no: "", birth_date: "", birth_place: "", father_name: "", mother_name: "", address: "", education: "", iban: "", emergency_name: "", emergency_phone: "" };

export default function Insurance() {
  const { userId, profile } = useApp();
  const [cur, setCur] = useState<InsuranceView | null>(null);
  const [f, setF] = useState(EMPTY);
  const [edit, setEdit] = useState(false);
  const [ok, setOk] = useState(false);
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    if (!userId) return;
    myInsurance(userId).then((r) => { setCur(r); if (r) setF({ ...EMPTY, ...r, education: r.education ?? "", iban: r.iban ?? "" }); setEdit(!r); }).catch(() => setEdit(true));
  }, [userId]);
  useFocusEffect(load);
  if (!userId || (profile?.role !== "personel" && profile?.role !== "ekip_sefi")) return <View style={{ padding: 16 }}><Notice kind="err">Bu bölüm personel hesapları içindir.</Notice></View>;
  const set = (k: keyof typeof EMPTY) => (v: string) => setF((o) => ({ ...o, [k]: v }));

  async function send() {
    if (!ok) return setMsg({ kind: "err", text: "Devam etmek için açık rıza onayını işaretleyin." });
    setBusy(true); setMsg(null); setIssues({});
    try { await saveInsurance(userId!, f); setMsg({ kind: "ok", text: "Bilgileriniz yöneticiye gönderildi. Sigorta girişiniz yapılınca burada görünecek." }); load(); }
    catch (e) { setIssues((e as FormError).issues ?? {}); setMsg({ kind: "err", text: (e as Error).message }); }
    setBusy(false);
  }

  return (
    <KScroll contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
      {DEMO && <DemoBanner />}
      {cur && (
        <Card style={{ backgroundColor: cur.sgk_status === "giris_yapildi" ? "#eaf8ef" : "#fff8e1" }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontWeight: "900", color: C.navy800, fontSize: 16 }}>Sigorta durumu</Text>
            <Badge text={cur.sgk_status === "giris_yapildi" ? "SGK girişi yapıldı" : "Yöneticide bekliyor"} kind={cur.sgk_status === "giris_yapildi" ? "ok" : "gold"} />
          </View>
          {cur.sgk_status === "giris_yapildi" && cur.sgk_entry_date ? <Muted>İşe giriş tarihi: {cur.sgk_entry_date}. e-Devlet → "SGK Tescil ve Hizmet Dökümü"nden kontrol edebilirsiniz.</Muted> : <Muted>Bilgileriniz yöneticiye ulaştı.</Muted>}
          {!edit && <Btn kind="outline" icon="create-outline" title="Bilgilerimi düzelt" onPress={() => setEdit(true)} style={{ marginTop: 8 }} />}
        </Card>
      )}
      {edit && (
        <Card>
          <H icon="shield-checkmark">Sigorta girişi için bilgilerim</H>
          <Muted>Bu bilgiler yalnızca SGK işe giriş bildirgesi ve maaş ödemesi için kullanılır. Sizden ve yöneticiden başkası göremez.</Muted>
          <Field label="T.C. kimlik no" keyboardType="number-pad" maxLength={11} value={f.tc_no} onChangeText={set("tc_no")} error={issues.tc_no} />
          <Field label="Doğum tarihi (GG.AA.YYYY)" keyboardType="numbers-and-punctuation" placeholder="15.04.1992" value={f.birth_date} onChangeText={set("birth_date")} error={issues.birth_date} />
          <Field label="Doğum yeri" value={f.birth_place} onChangeText={set("birth_place")} error={issues.birth_place} />
          <Field label="Baba adı" value={f.father_name} onChangeText={set("father_name")} error={issues.father_name} />
          <Field label="Anne adı" value={f.mother_name} onChangeText={set("mother_name")} error={issues.mother_name} />
          <Field label="İkamet adresi" multiline value={f.address} onChangeText={set("address")} error={issues.address} />
          <Text style={{ fontWeight: "800", color: C.navy800, marginTop: 4 }}>Öğrenim durumu</Text>
          <Chips options={EDU.map((e) => ({ code: e, label: e }))} value={f.education} onChange={set("education")} />
          <Field label="Maaş için IBAN (isteğe bağlı)" autoCapitalize="characters" placeholder="TR00 0000 0000 0000 0000 0000 00" value={f.iban} onChangeText={set("iban")} error={issues.iban} />
          <Text style={{ fontWeight: "800", color: C.navy800, marginTop: 4 }}>Acil durumda aranacak kişi</Text>
          <Field label="Ad soyad (yakınlık)" placeholder="Fatma Demir (eşi)" value={f.emergency_name} onChangeText={set("emergency_name")} error={issues.emergency_name} />
          <Field label="Telefonu" keyboardType="phone-pad" value={f.emergency_phone} onChangeText={set("emergency_phone")} error={issues.emergency_phone} />
          <Check checked={ok} onToggle={() => setOk(!ok)}>Kimlik ve iletişim bilgilerimin SGK işe giriş bildirgesi, bordro ve maaş ödemesi amacıyla işlenmesine ve SGK&apos;ya bildirilmesine açık rıza veriyorum (KVKK).</Check>
          {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
          <Btn kind="gold" icon="paper-plane" title="Bilgilerimi yöneticiye gönder" onPress={send} loading={busy} />
        </Card>
      )}
      {!edit && msg ? <Notice kind={msg.kind}>{msg.text}</Notice> : null}
    </KScroll>
  );
}
