// Ödeme: %X kapora (randevu kesinleşir) veya kalan tutar (müşteri işi onayladıktan sonra).
// Para, müşteri işi fotoğraflarla onaylayana kadar güvencede tutulur; sonra hizmet verenin hesabına geçer.
import { useCallback, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Linking, ScrollView, Text, View } from "react-native";
import { formatTL } from "@safak/pricing";
import { Confetti, CountUp, FadeIn } from "@/components/fx";
import { Btn, Card, H, Muted, Notice } from "@/components/ui";
import { getBooking, payBooking, type BookingView } from "@/lib/data";
import { CATEGORY_LABEL, fmtDay } from "@/lib/labels";
import { useApp } from "@/lib/store";
import { DEMO } from "@/lib/supabase";
import { C } from "@/lib/theme";

function Row({ label, value, strong, color }: { label: string; value: string; strong?: boolean; color?: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: "#eef1f7" }}>
      <Text style={{ color: C.ink, fontWeight: strong ? "900" : "500" }}>{label}</Text>
      <Text style={{ fontWeight: strong ? "900" : "700", color: color ?? C.ink }}>{value}</Text>
    </View>
  );
}

const STEPS = [
  { icon: "card", text: "Kapora ile randevunuz kesinleşir" },
  { icon: "shield-checkmark", text: "Ödemeniz Şafak Grup güvencesinde bekler" },
  { icon: "camera", text: "Ekip işi bitirir, öncesi/sonrası fotoğraf yükler" },
  { icon: "checkmark-done", text: "Fotoğrafları görüp işi siz onaylarsınız" },
  { icon: "wallet", text: "Kalanı ödersiniz; tutar hizmet verene geçer" },
] as const;

export default function Payment() {
  const { id, tur } = useLocalSearchParams<{ id: string; tur: "kapora" | "kalan" }>();
  const { userId } = useApp();
  const [b, setB] = useState<BookingView>();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  const load = useCallback(() => { if (userId && id) getBooking(id, userId).then(setB).catch((e) => setErr(e.message)); }, [id, userId]);
  useFocusEffect(load);

  if (!b) return <View style={{ padding: 16 }}>{err ? <Notice kind="err">{err}</Notice> : <Muted>Yükleniyor…</Muted>}</View>;
  const amount = tur === "kapora" ? b.deposit : Math.max(0, b.total - b.paid);

  async function pay() {
    setBusy(true); setErr("");
    try {
      const r = await payBooking(b!.id, tur);
      if (r.redirectUrl) { await Linking.openURL(r.redirectUrl); setBusy(false); return; }
      setDone(true);
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }

  if (done) {
    return (
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <FadeIn>
          <Card style={{ alignItems: "center", gap: 8, paddingVertical: 26, overflow: "hidden" }}>
            <Confetti run />
            <View style={{ width: 86, height: 86, borderRadius: 43, backgroundColor: "#e9f9ef", alignItems: "center", justifyContent: "center" }}><Ionicons name="checkmark-circle" size={66} color={C.ok} /></View>
            <Text style={{ fontSize: 22, fontWeight: "900", color: C.navy800, textAlign: "center" }}>{tur === "kapora" ? "Kapora alındı" : "Ödeme tamamlandı"}{DEMO ? " (önizleme)" : ""}</Text>
            <CountUp value={amount} style={{ fontSize: 34, fontWeight: "900", color: C.navy800 }} />
            <Muted>{tur === "kapora" ? "Randevunuz onay için ekibimize iletildi. Kapora, iş bitip siz onaylayana kadar güvencede bekler." : "Teşekkürler! İşi onayladığınız için tutarın tamamı hizmet verenin hesabına aktarıldı."}</Muted>
            {DEMO && <Notice kind="warn">Önizleme sürümü: gerçek ödeme alınmadı, para hareketi olmadı.</Notice>}
          </Card>
        </FadeIn>
        <Btn kind="gold" icon="pulse" title="İşimi takip et" onPress={() => router.replace("/islerim")} />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <FadeIn>
        <Card>
          <H icon={tur === "kapora" ? "card" : "wallet"}>{tur === "kapora" ? `%${b.deposit_percent} kapora ödemesi` : "Kalan ödeme"}</H>
          <Muted>{CATEGORY_LABEL[b.category]} · #{b.code} · {fmtDay(b.day)} {b.slot_label}</Muted>
          <View style={{ marginTop: 10 }}>
            <Row label="Hizmet bedeli" value={formatTL(b.total)} />
            <Row label={`Kapora (%${b.deposit_percent})`} value={formatTL(b.deposit)} />
            {b.paid > 0 && <Row label="Ödenen" value={`− ${formatTL(b.paid)}`} color={C.ok} />}
            <Row label="Şimdi ödenecek" value={formatTL(amount)} strong color={C.navy800} />
            {tur === "kapora" && <Row label="İş onayından sonra kalan" value={formatTL(b.total - b.deposit)} />}
          </View>
          {!b.price_published && <Notice kind="warn">Tutar tahminidir; yönetici kesin fiyatı girerse kalan tutar ona göre güncellenir.</Notice>}
        </Card>
      </FadeIn>
      <FadeIn delay={100}>
        <Card>
          <H icon="shield-checkmark">Güvenli ödeme nasıl işler?</H>
          {STEPS.map((s, i) => (
            <View key={s.text} style={{ flexDirection: "row", gap: 12, alignItems: "center", paddingVertical: 6 }}>
              <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: i === (tur === "kapora" ? 0 : 4) ? C.gold : "#eef3ff", alignItems: "center", justifyContent: "center" }}><Ionicons name={s.icon} size={18} color={C.navy800} /></View>
              <Text style={{ flex: 1, color: C.ink }}>{s.text}</Text>
            </View>
          ))}
        </Card>
      </FadeIn>
      {DEMO ? (
        <Notice kind="warn">Önizleme sürümü: kart bilgisi istenmez, gerçek ödeme alınmaz. Gerçek sürümde bu düğme iyzico / PayTR güvenli ödeme sayfasını açar.</Notice>
      ) : (
        <Notice kind="info">Kart bilgileriniz uygulamaya girilmez; ödeme sağlayıcısının güvenli sayfasında alınır.</Notice>
      )}
      {err ? <Notice kind="err">{err}</Notice> : null}
      <Btn kind="gold" icon="lock-closed" title={`${formatTL(amount)} öde${DEMO ? " (önizleme)" : ""}`} onPress={pay} loading={busy} />
      {tur === "kapora" && <Btn kind="outline" title="Daha sonra öde" onPress={() => router.replace("/islerim")} style={{ marginTop: 10 }} />}
    </ScrollView>
  );
}
