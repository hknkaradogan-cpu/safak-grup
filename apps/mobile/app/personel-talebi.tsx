import { KScroll } from "@/components/KScroll";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { MATERIAL_OPTIONS, STAFF_POSITIONS, formatTL, quoteStaffHire, validateStaffRequest, type StaffPositionCode } from "@safak/pricing";
import { useApp } from "@/lib/store";
import { Btn, Card, Chips, Field, H, Muted, Notice, Stepper } from "@/components/ui";
import { ApiError, api } from "@/lib/api";
import { C } from "@/lib/theme";

export default function StaffRequest() {
  const [counts, setCounts] = useState<Partial<Record<StaffPositionCode, number>>>({});
  const [f, setF] = useState({ companyName: "", contactName: "", phone: "", email: "", city: "", district: "", startDate: "", note: "" });
  const [durationValue, setDV] = useState(1);
  const [durationUnit, setDU] = useState<"gun" | "ay">("ay");
  const [dailyHours, setDH] = useState(10);
  const [shift, setShift] = useState<"tam_gun" | "manuel">("tam_gun");
  const [mats, setMats] = useState<string[]>([]);
  const [matsNote, setMatsNote] = useState("");
  const { config } = useApp();
  const [accommodation, setAcc] = useState(false);
  const [meals, setMeals] = useState(false);
  const [kvkk, setKvkk] = useState(false);
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit() {
    const p = { ...f, durationValue, durationUnit, dailyHours: shift === "tam_gun" ? 8 : dailyHours, shift, materials: mats, materialsNote: matsNote, accommodation, meals, kvkkConsent: kvkk, positions: STAFF_POSITIONS.map((x) => ({ position: x.code, count: counts[x.code] ?? 0 })).filter((x) => x.count > 0) };
    const local = Object.fromEntries(validateStaffRequest(p).map((i) => [i.field, i.message]));
    setIssues(local); setError("");
    if (Object.keys(local).length) return;
    setBusy(true);
    try { await api("/api/staff-requests", { method: "POST", body: JSON.stringify(p) }); setDone(true); }
    catch (e) { setError((e as ApiError).message); setIssues((e as ApiError).issues ?? {}); }
    finally { setBusy(false); }
  }

  const positions = STAFF_POSITIONS.map((x) => ({ position: x.code, count: counts[x.code] ?? 0 })).filter((x) => x.count > 0);
  const est = config ? quoteStaffHire({ positions, durationValue, durationUnit, dailyHours: shift === "tam_gun" ? 8 : dailyHours }, config.prices) : null;
  if (done) return <View style={{ padding: 24, alignItems: "center", gap: 8 }}><Text style={{ fontSize: 56, color: C.ok }}>✓</Text><H>Talebiniz alındı</H><Muted>Ekibimiz size fiyat teklifiyle dönecek.</Muted></View>;
  const E = ({ k }: { k: string }) => (issues[k] ? <Text style={{ color: C.err }}>{issues[k]}</Text> : null);

  return (
    <KScroll contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Card>
        <H icon="people">Hangi pozisyonda kaç kişi?</H>
        {STAFF_POSITIONS.map((p) => <Stepper key={p.code} label={p.label} value={counts[p.code] ?? 0} max={500} onChange={(v) => setCounts({ ...counts, [p.code]: v })} />)}
        <E k="positions" />
      </Card>
      <Card>
        <H icon="briefcase">İş bilgileri</H>
        <Field label="Şehir" value={f.city} onChangeText={(v) => setF({ ...f, city: v })} error={issues.city} />
        <Field label="İlçe" value={f.district} onChangeText={(v) => setF({ ...f, district: v })} error={issues.district} />
        <Field label="Başlangıç tarihi (YYYY-AA-GG)" placeholder="2027-01-15" value={f.startDate} onChangeText={(v) => setF({ ...f, startDate: v })} error={issues.startDate} />
        <Stepper label="Çalışma süresi" value={durationValue} min={1} max={365} onChange={setDV} />
        <Chips options={[{ code: "gun", label: "Gün" }, { code: "ay", label: "Ay" }]} value={durationUnit} onChange={setDU} />
        <Text style={{ fontWeight: "800", color: C.navy800, marginTop: 6 }}>Günlük çalışma</Text>
        <Chips options={[{ code: "tam_gun", label: "Tam gün (8 saat)" }, { code: "manuel", label: "Saati ben gireyim" }]} value={shift} onChange={setShift} />
        {shift === "manuel" && <Stepper label="Günlük çalışma saati" value={dailyHours} min={1} max={16} onChange={setDH} />}
        {shift === "manuel" && dailyHours > 8 ? (
          <Notice kind="warn">8 saati aşan {dailyHours - 8} saat ek mesaidir: kişi başı saatlik {config?.prices["staffhire.overtime"] !== undefined ? formatTL(config.prices["staffhire.overtime"]) : "ek ücret"} eklenir.</Notice>
        ) : null}
        <Text style={{ fontWeight: "600", marginTop: 8 }}>Konaklama işletme tarafından</Text>
        <Chips options={[{ code: "e", label: "Evet" }, { code: "h", label: "Hayır" }]} value={accommodation ? "e" : "h"} onChange={(v) => setAcc(v === "e")} />
        <Text style={{ fontWeight: "600" }}>Yemek işletme tarafından</Text>
        <Chips options={[{ code: "e", label: "Evet" }, { code: "h", label: "Hayır" }]} value={meals ? "e" : "h"} onChange={(v) => setMeals(v === "e")} />
        <Field label="Özel açıklamalar" multiline value={f.note} onChangeText={(v) => setF({ ...f, note: v })} />
      </Card>
      <Card>
        <H icon="flask">Malzeme talebi (isteğe bağlı)</H>
        <Muted>Personelle birlikte getirmemizi istediğiniz temizlik malzemelerini seçin. Malzeme ücreti teklifte ayrıca bildirilir.</Muted>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 8 }}>
          {MATERIAL_OPTIONS.map((m) => {
            const on = mats.includes(m);
            return (
              <Pressable key={m} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => setMats(on ? mats.filter((x) => x !== m) : [...mats, m])}
                style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1.5, borderColor: on ? C.navy800 : C.line, backgroundColor: on ? C.navy800 : C.white }}>
                <Text style={{ color: on ? C.white : C.ink, fontWeight: "700" }}>{on ? "✓ " : ""}{m}</Text>
              </Pressable>
            );
          })}
        </View>
        <Field label="Listede olmayan malzeme (elle yazın)" multiline value={matsNote} onChangeText={setMatsNote} placeholder="ör. Halı yıkama makinesi, 20 rulo çöp poşeti (büyük boy)" />
      </Card>
      {est && positions.length > 0 ? (
        <Card style={{ backgroundColor: C.navy800 }}>
          <Text style={{ color: "#c7d6fb", fontWeight: "700" }}>Tahmini personel ücreti</Text>
          {est.lines.map((l) => <Text key={l.key} style={{ color: C.white }}>{l.label}: {formatTL(l.amount)}</Text>)}
          {est.overtimeTotal > 0 ? <Text style={{ color: C.gold, fontWeight: "800" }}>Ek mesai dahil: {formatTL(est.overtimeTotal)} (günde {est.overtimeHours} saat)</Text> : null}
          <Text style={{ color: C.white, fontSize: 28, fontWeight: "900", marginTop: 4 }}>{est.missing.length ? "Teklifle bildirilecek" : formatTL(est.total)}</Text>
          <Text style={{ color: "#c7d6fb" }}>{config?.published ? "Güncel tarife" : "Tahmini · kesin fiyat teklifte"}{durationUnit === "ay" ? ` · 1 ay = ${est.days / durationValue} iş günü` : ""}</Text>
        </Card>
      ) : null}
      <Card>
        <H icon="call">İletişim</H>
        <Field label="İşletme adı" value={f.companyName} onChangeText={(v) => setF({ ...f, companyName: v })} error={issues.companyName} />
        <Field label="Yetkili kişi" value={f.contactName} onChangeText={(v) => setF({ ...f, contactName: v })} error={issues.contactName} />
        <Field label="Cep telefonu" keyboardType="phone-pad" value={f.phone} onChangeText={(v) => setF({ ...f, phone: v })} error={issues.phone} />
        <Field label="E-posta (isteğe bağlı)" keyboardType="email-address" autoCapitalize="none" value={f.email} onChangeText={(v) => setF({ ...f, email: v })} />
        <Pressable onPress={() => setKvkk(!kvkk)} style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: C.navy800, backgroundColor: kvkk ? C.navy800 : C.white }} />
          <Text style={{ flex: 1 }}>KVKK Aydınlatma Metni&apos;ni okudum, kabul ediyorum.</Text>
        </Pressable>
        <E k="kvkkConsent" />
      </Card>
      {error ? <Notice kind="err">{error}</Notice> : null}
      <Btn kind="gold" icon="send" title="Personel talebini gönder" onPress={submit} loading={busy} />
    </KScroll>
  );
}
