import { useEffect, useMemo, useState } from "react";
import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { calculateQuote, formatTL } from "@safak/pricing";
import { Btn, Card, Chips, Field, H, Muted, Notice } from "@/components/ui";
import { ApiError, api } from "@/lib/api";
import { fmtDay } from "@/lib/labels";
import { useApp } from "@/lib/store";
import { C } from "@/lib/theme";

interface Slot { slot_id: number; label: string; available: boolean }

const days = () => Array.from({ length: 30 }, (_, i) => {
  const d = new Date(); d.setDate(d.getDate() + i + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
});

export default function Booking() {
  const { draft, config, session, profile, setDraft } = useApp();
  const [day, setDay] = useState<string>();
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slotId, setSlotId] = useState<number>();
  const [f, setF] = useState({ city: "", district: "", address: "", phone: "", note: "" });
  const [kvkk, setKvkk] = useState(false);
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string>();
  const list = useMemo(days, []);
  const quote = useMemo(() => (draft && config ? calculateQuote(draft, config.prices, config.published) : null), [draft, config]);

  useEffect(() => { if (profile?.phone && !f.phone) setF((x) => ({ ...x, phone: profile.phone ?? "" })); }, [profile]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!day) return;
    setSlots(null); setSlotId(undefined);
    api<{ slots: Slot[] }>(`/api/availability?gun=${day}`).then((d) => setSlots(d.slots)).catch(() => setSlots([]));
  }, [day]);

  if (!draft || !quote) return <View style={{ padding: 16 }}><Muted>Önce fiyat hesaplayın.</Muted><Btn title="Fiyat Hesapla" onPress={() => router.replace("/fiyat")} style={{ marginTop: 12 }} /></View>;
  if (!session) return <View style={{ padding: 16, gap: 12 }}><Notice kind="info">Randevu oluşturmak ve işinizi takip etmek için giriş yapın.</Notice><Btn title="Giriş yap / Üye ol" onPress={() => router.push("/giris")} /></View>;
  if (done) return (
    <View style={{ padding: 24, alignItems: "center", gap: 10 }}>
      <Text style={{ fontSize: 48 }}>✅</Text><H>Randevu talebiniz alındı</H><Text>Takip kodu: <Text style={{ fontWeight: "900" }}>{done}</Text></Text>
      <Muted>Ekibimiz onayladığında bildirim alacaksınız. Online ödeme alınmadı.</Muted>
      <Btn title="İşlerim" onPress={() => router.replace("/islerim")} style={{ alignSelf: "stretch" }} />
    </View>
  );

  async function submit() {
    const local: Record<string, string> = {};
    if (!day) local.day = "Tarih seçin.";
    if (!slotId) local.slotId = "Saat aralığı seçin.";
    if (!f.city.trim()) local.city = "Şehir girin.";
    if (!f.district.trim()) local.district = "İlçe girin.";
    if (f.address.trim().length < 10) local.address = "Açık adresinizi girin.";
    if (!kvkk) local.kvkk = "KVKK aydınlatma metnini onaylamalısınız.";
    setIssues(local); setError("");
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      const r = await api<{ booking: { code: string } }>("/api/bookings", { method: "POST", body: JSON.stringify({ quote: draft, day, slotId, ...f, kvkkConsent: kvkk }) });
      setDraft(null);
      setDone(r.booking.code);
    } catch (e) {
      const a = e as ApiError;
      setError(a.message); setIssues(a.issues ?? {});
      if (a.status === 409 && day) { const d = day; setDay(undefined); setTimeout(() => setDay(d), 0); }
    } finally { setBusy(false); }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Card>
        <Muted>{quote.quoteOnly ? "Keşif randevusu" : config!.published ? "Toplam fiyat" : "Tahmini tutar"}</Muted>
        {!quote.quoteOnly && <Text style={{ fontSize: 30, fontWeight: "900", color: C.navy800 }}>{formatTL(quote.total)}</Text>}
      </Card>
      <Card>
        <H>Tarih</H>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {list.map((d) => (
              <Pressable key={d} onPress={() => setDay(d)} style={{ paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1.5, borderColor: day === d ? C.navy800 : C.line, backgroundColor: day === d ? C.navy800 : C.white }}>
                <Text style={{ color: day === d ? C.white : C.ink, fontWeight: "700" }}>{fmtDay(d)}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
        {issues.day && <Text style={{ color: C.err }}>{issues.day}</Text>}
        {day && (
          <>
            <H>Saat aralığı</H>
            {slots === null ? <Muted>Müsaitlik kontrol ediliyor…</Muted> : slots.length === 0 ? <Muted>Bu gün için uygun saat yok.</Muted> : (
              <Chips options={slots.map((s) => ({ code: String(s.slot_id), label: s.available ? s.label : `${s.label} (dolu)` }))} value={slotId ? String(slotId) : undefined} onChange={(v) => setSlotId(Number(v))} disabled={(c) => !slots.find((s) => String(s.slot_id) === c)?.available} />
            )}
            {issues.slotId && <Text style={{ color: C.err }}>{issues.slotId}</Text>}
          </>
        )}
      </Card>
      <Card>
        <H>Adres ve iletişim</H>
        <Field label="Şehir" value={f.city} onChangeText={(v) => setF({ ...f, city: v })} error={issues.city} />
        <Field label="İlçe" value={f.district} onChangeText={(v) => setF({ ...f, district: v })} error={issues.district} />
        <Field label="Açık adres" multiline value={f.address} onChangeText={(v) => setF({ ...f, address: v })} error={issues.address} />
        <Field label="Cep telefonu" keyboardType="phone-pad" placeholder="05xx xxx xx xx" value={f.phone} onChangeText={(v) => setF({ ...f, phone: v })} error={issues.phone} />
        <Field label="Özel açıklama" multiline value={f.note} onChangeText={(v) => setF({ ...f, note: v })} placeholder="Evcil hayvan, anahtar, park yeri..." />
        <Pressable onPress={() => setKvkk(!kvkk)} style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }} accessibilityRole="checkbox" accessibilityState={{ checked: kvkk }}>
          <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: C.navy800, backgroundColor: kvkk ? C.navy800 : C.white, alignItems: "center", justifyContent: "center" }}>{kvkk && <Text style={{ color: C.white, fontWeight: "900" }}>✓</Text>}</View>
          <Text style={{ flex: 1 }}>KVKK Aydınlatma Metni&apos;ni okudum; adres ve iletişim bilgilerimin hizmet için işlenmesini kabul ediyorum.</Text>
        </Pressable>
        {issues.kvkk && <Text style={{ color: C.err }}>{issues.kvkk}</Text>}
      </Card>
      {error ? <Notice kind="err">{error}</Notice> : null}
      <Btn kind="gold" title="Randevuyu oluştur" onPress={submit} loading={busy} />
    </ScrollView>
  );
}
