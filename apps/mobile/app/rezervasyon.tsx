import { KScroll } from "@/components/KScroll";
import { imageForQuote } from "@/lib/catalog16";
import { consumePendingCartItem } from "@/lib/cart";
import { useEffect, useMemo, useState } from "react";
import { router } from "expo-router";
import { Pressable, ScrollView, Text, View, Image } from "react-native";
import { calculateQuote, formatTL } from "@safak/pricing";
import { Btn, Card, Check, Chips, Field, H, Muted, Notice } from "@/components/ui";
import { CountUp, FadeIn } from "@/components/fx";
import { Ionicons } from "@expo/vector-icons";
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
  const { draft, config, userId, profile, setDraft } = useApp();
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

  const [editAddr, setEditAddr] = useState(false);
  // Üyelikte girilen adres ve telefon otomatik gelir
  useEffect(() => {
    if (!profile) return;
    setF((x) => ({ ...x, phone: x.phone || profile.phone || "", city: x.city || profile.city, district: x.district || profile.district, address: x.address || profile.address }));
  }, [profile]);
  const hasSaved = Boolean(profile?.address && profile.city && profile.district);
  useEffect(() => {
    if (!day) return;
    setSlots(null); setSlotId(undefined);
    api<{ slots: Slot[] }>(`/api/availability?gun=${day}`).then((d) => setSlots(d.slots)).catch(() => setSlots([]));
  }, [day]);

  if (done) return (
    <View style={{ padding: 24, alignItems: "center", gap: 10 }}>
      <FadeIn><View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: "#e9f9ef", alignItems: "center", justifyContent: "center" }}><Ionicons name="checkmark-circle" size={64} color={C.ok} /></View></FadeIn><H>Randevu talebiniz alındı</H><Text>Takip kodu: <Text style={{ fontWeight: "900" }}>{done}</Text></Text>
      <Muted>Ekibimiz onayladığında bildirim alacaksınız. Online ödeme alınmadı.</Muted>
      <Btn icon="pulse" title="İşimi takip et" onPress={() => router.replace("/islerim")} style={{ alignSelf: "stretch" }} />
    </View>
  );
  if (!draft || !quote) return <View style={{ padding: 16 }}><Muted>Önce fiyat hesaplayın.</Muted><Btn title="Fiyat Hesapla" onPress={() => router.replace("/fiyat")} style={{ marginTop: 12 }} /></View>;
  if (!userId) return (
    <View style={{ padding: 16, gap: 12 }}>
      <Notice kind="info">Randevu için üye olun: adres ve telefonunuzu bir kez girersiniz, sonraki randevularda otomatik gelir.</Notice>
      <Btn kind="gold" icon="person-add" title="Üye ol / Giriş yap" onPress={() => router.push({ pathname: "/giris", params: { tur: "musteri", sonra: "/rezervasyon" } })} />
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
      const r = await api<{ booking: { id: string; code: string; deposit?: number } }>("/api/bookings", { method: "POST", body: JSON.stringify({ quote: draft, day, slotId, ...f, kvkkConsent: kvkk }) });
      setDraft(null);
      consumePendingCartItem();
      if (r.booking.deposit && r.booking.deposit > 0) { router.replace({ pathname: "/odeme", params: { id: r.booking.id, tur: "kapora" } }); return; }
      setDone(r.booking.code);
    } catch (e) {
      const a = e as ApiError;
      setError(a.message); setIssues(a.issues ?? {});
      if (a.status === 409 && day) { const d = day; setDay(undefined); setTimeout(() => setDay(d), 0); }
    } finally { setBusy(false); }
  }

  return (
    <KScroll contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      {imageForQuote(draft) ? <Image source={imageForQuote(draft)!} style={{ width: "100%", height: 150, borderRadius: 18, marginBottom: 12 }} resizeMode="cover" /> : null}
      <Card>
        <Muted>{quote.quoteOnly ? "Keşif randevusu" : config!.published ? "Toplam fiyat" : "Tahmini tutar"}</Muted>
        {!quote.quoteOnly && config?.depositPercent ? <Text style={{ color: C.muted, marginTop: 4 }}>{config.depositPercent >= 100 ? "Randevu, ödemenin tamamı yapılınca oluşur. Ödenecek:" : `Randevu, %${config.depositPercent} ön ödeme yapılınca oluşur. Ön ödeme:`} <Text style={{ fontWeight: "900", color: C.navy800 }}>{formatTL(Math.round((quote.total * config.depositPercent) / 100))}</Text></Text> : null}
        {!quote.quoteOnly && <CountUp value={quote.total} duration={500} style={{ fontSize: 30, fontWeight: "900", color: C.navy800 }} />}
      </Card>
      <Card>
        <H icon="calendar">Tarih</H>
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
            <H icon="time">Saat aralığı</H>
            {slots === null ? <Muted>Müsaitlik kontrol ediliyor…</Muted> : slots.length === 0 ? <Muted>Bu gün için uygun saat yok.</Muted> : (
              <Chips options={slots.map((s) => ({ code: String(s.slot_id), label: s.available ? s.label : `${s.label} (dolu)` }))} value={slotId ? String(slotId) : undefined} onChange={(v) => setSlotId(Number(v))} disabled={(c) => !slots.find((s) => String(s.slot_id) === c)?.available} />
            )}
            {issues.slotId && <Text style={{ color: C.err }}>{issues.slotId}</Text>}
          </>
        )}
      </Card>
      <Card>
        <H icon="location">Adres ve iletişim</H>
        {hasSaved && !editAddr ? (
          <View style={{ backgroundColor: "#f4f7fd", borderRadius: 14, padding: 14, gap: 4, marginBottom: 12 }}>
            <Text style={{ fontWeight: "800", color: C.navy800 }}>Kayıtlı adresiniz</Text>
            <Text style={{ color: C.ink }}>{f.address}</Text>
            <Text style={{ color: C.ink }}>{f.district} / {f.city}</Text>
            <Text style={{ color: C.muted }}>☎ {f.phone}</Text>
            <Btn kind="outline" icon="create-outline" title="Bu randevu için değiştir" onPress={() => setEditAddr(true)} style={{ marginTop: 8, minHeight: 42, paddingVertical: 8 }} />
          </View>
        ) : (
          <>
            <Field label="Şehir" value={f.city} onChangeText={(v) => setF({ ...f, city: v })} error={issues.city} />
            <Field label="İlçe" value={f.district} onChangeText={(v) => setF({ ...f, district: v })} error={issues.district} />
            <Field label="Açık adres" multiline value={f.address} onChangeText={(v) => setF({ ...f, address: v })} error={issues.address} />
            <Field label="Cep telefonu" keyboardType="phone-pad" placeholder="05xx xxx xx xx" value={f.phone} onChangeText={(v) => setF({ ...f, phone: v })} error={issues.phone} />
          </>
        )}
        <Field label="Özel açıklama" multiline value={f.note} onChangeText={(v) => setF({ ...f, note: v })} placeholder="Evcil hayvan, anahtar, park yeri..." />
        <Check checked={kvkk} onToggle={() => setKvkk(!kvkk)}>KVKK Aydınlatma Metni&apos;ni okudum; adres ve iletişim bilgilerimin hizmet için işlenmesini kabul ediyorum.</Check>
        {issues.kvkk && <Text style={{ color: C.err }}>{issues.kvkk}</Text>}
      </Card>
      {error ? <Notice kind="err">{error}</Notice> : null}
      <Btn kind="gold" icon="checkmark-done" title={config?.depositPercent && !quote.quoteOnly ? "Devam: güvenli ödeme" : "Randevuyu oluştur"} onPress={submit} loading={busy} />
    </KScroll>
  );
}
