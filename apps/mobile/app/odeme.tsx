// Ödeme: ödeme yapılmadan randevu oluşmaz. Kart veya cüzdan bakiyesiyle ödenir.
// Para ne müşteride ne firmada durur: ödeme kuruluşunun güvenli havuzunda bekler,
// müşteri "işi ve ödemeyi onaylıyorum" deyince firmanın hesabına geçer.
import { KScroll } from "@/components/KScroll";
import { useCallback, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Linking, Pressable, Text, View } from "react-native";
import { formatTL } from "@safak/pricing";
import { Confetti, CountUp, FadeIn } from "@/components/fx";
import { Btn, Card, H, Muted, Notice } from "@/components/ui";
import { cancelBooking, getBooking, getWallet, payBooking, type BookingView } from "@/lib/data";
import { useConfirm } from "@/components/confirm";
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
  { icon: "card", text: "Kart veya cüzdan bakiyesiyle ödersiniz; randevunuz bu anda oluşur" },
  { icon: "shield-checkmark", text: "Para lisanslı ödeme kuruluşunun güvenli havuzunda bekler: ne sizde ne firmada" },
  { icon: "camera", text: "Ekip her alanın öncesi / sonrası fotoğrafını yükler" },
  { icon: "checkmark-done", text: "Fotoğrafları görüp \"işi ve ödemeyi onaylıyorum\" dersiniz" },
  { icon: "business", text: "Tutar ancak o zaman firmanın hesabına geçer" },
] as const;

export default function Payment() {
  const { id, tur } = useLocalSearchParams<{ id: string; tur: "kapora" | "kalan" }>();
  const { userId } = useApp();
  const [b, setB] = useState<BookingView>();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const [method, setMethod] = useState<"kart" | "cuzdan">("kart");
  const [wallet, setWallet] = useState<number | null>(null);
  const ask = useConfirm();

  const load = useCallback(() => {
    if (userId && id) getBooking(id, userId).then(setB).catch((e) => setErr(e.message));
    getWallet().then((w) => setWallet(w.enabled ? w.balance : null)).catch(() => {});
  }, [id, userId]);
  useFocusEffect(load);

  if (!b) return <View style={{ padding: 16 }}>{err ? <Notice kind="err">{err}</Notice> : <Muted>Yükleniyor…</Muted>}</View>;
  const amount = tur === "kapora" ? b.deposit : Math.max(0, b.total - b.paid);

  async function pay() {
    setBusy(true); setErr("");
    try {
      const r = await payBooking(b!.id, tur, method);
      if (r.redirectUrl) { await Linking.openURL(r.redirectUrl); setBusy(false); return; }
      setDone(true);
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }

  if (done) {
    return (
      <KScroll contentContainerStyle={{ padding: 16 }}>
        <FadeIn>
          <Card style={{ alignItems: "center", gap: 8, paddingVertical: 26, overflow: "hidden" }}>
            <Confetti run />
            <View style={{ width: 86, height: 86, borderRadius: 43, backgroundColor: "#e9f9ef", alignItems: "center", justifyContent: "center" }}><Ionicons name="checkmark-circle" size={66} color={C.ok} /></View>
            <Text style={{ fontSize: 22, fontWeight: "900", color: C.navy800, textAlign: "center" }}>{tur === "kapora" ? "Ödeme alındı, randevunuz oluştu" : "Ödeme tamamlandı"}{DEMO ? " (önizleme)" : ""}</Text>
            <CountUp value={amount} style={{ fontSize: 34, fontWeight: "900", color: C.navy800 }} />
            <Muted>{tur === "kapora" ? "Randevunuz ekibimize iletildi. Ödemeniz, iş bitip siz onaylayana kadar güvenli ödeme havuzunda bekler; firmaya geçmez." : "Teşekkürler! İşi onayladığınız için tutarın tamamı firmanın hesabına aktarıldı."}</Muted>
            {DEMO && <Notice kind="warn">Önizleme sürümü: gerçek ödeme alınmadı, para hareketi olmadı.</Notice>}
          </Card>
        </FadeIn>
        <Btn kind="gold" icon="pulse" title="İşimi takip et" onPress={() => router.replace("/islerim")} />
      </KScroll>
    );
  }

  return (
    <KScroll contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <FadeIn>
        <Card>
          <H icon={tur === "kapora" ? "card" : "wallet"}>{tur === "kapora" ? (b.deposit_percent >= 100 ? "Güvenli ödeme" : `%${b.deposit_percent} ön ödeme`) : "Kalan ödeme"}</H>
          <Muted>{CATEGORY_LABEL[b.category]} · #{b.code} · {fmtDay(b.day)} {b.slot_label}</Muted>
          <View style={{ marginTop: 10 }}>
            <Row label="Hizmet bedeli" value={formatTL(b.total)} />
            {b.deposit_percent < 100 && <Row label={`Ön ödeme (%${b.deposit_percent})`} value={formatTL(b.deposit)} />}
            {b.paid > 0 && <Row label="Ödenen" value={`− ${formatTL(b.paid)}`} color={C.ok} />}
            <Row label="Şimdi ödenecek" value={formatTL(amount)} strong color={C.navy800} />
            {tur === "kapora" && b.total > b.deposit && <Row label="İş onayından sonra kalan" value={formatTL(b.total - b.deposit)} />}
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
      <FadeIn delay={150}>
        <Card>
          <H icon="options">Ödeme yöntemi</H>
          {([
            { code: "kart", icon: "card", title: "Kredi / banka kartı", sub: "Kart bilgileri ödeme kuruluşunun güvenli sayfasında girilir (3D Secure)" },
            { code: "cuzdan", icon: "wallet", title: "Cüzdan bakiyesi", sub: wallet === null ? "Cüzdan ödeme kuruluşu anlaşmasından sonra açılır" : `Bakiyeniz: ${formatTL(wallet)}${wallet < amount ? " · yetersiz" : ""}` },
          ] as const).map((m) => {
            const off = m.code === "cuzdan" && wallet === null;
            const on = method === m.code;
            return (
              <Pressable key={m.code} disabled={off} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: off }} onPress={() => setMethod(m.code)}
                style={{ flexDirection: "row", gap: 12, alignItems: "center", padding: 12, borderRadius: 14, borderWidth: 2, borderColor: on ? C.gold : C.line, marginTop: 8, opacity: off ? 0.5 : 1, backgroundColor: on ? "#fffaf0" : C.white }}>
                <Ionicons name={on ? "radio-button-on" : "radio-button-off"} size={22} color={on ? C.navy800 : C.muted} />
                <Ionicons name={m.icon} size={22} color={C.navy800} />
                <View style={{ flex: 1 }}><Text style={{ fontWeight: "800", color: C.ink }}>{m.title}</Text><Muted>{m.sub}</Muted></View>
              </Pressable>
            );
          })}
          {method === "cuzdan" && wallet !== null && wallet < amount && <Btn kind="outline" icon="add-circle" title="Bakiye yükle" onPress={() => router.push({ pathname: "/cuzdan", params: { gerekli: String(amount - wallet) } })} style={{ marginTop: 10 }} />}
        </Card>
      </FadeIn>
      {DEMO ? (
        <Notice kind="warn">Önizleme sürümü: kart bilgisi istenmez, gerçek ödeme alınmaz, bakiye de sanaldır. Gerçek sürümde bu düğme iyzico / PayTR güvenli ödeme sayfasını açar.</Notice>
      ) : (
        <Notice kind="info">Kart bilgileriniz uygulamaya girilmez; ödeme sağlayıcısının güvenli sayfasında alınır.</Notice>
      )}
      {err ? <Notice kind="err">{err}</Notice> : null}
      <Btn kind="gold" icon="lock-closed" title={`${formatTL(amount)} ${method === "cuzdan" ? "cüzdandan " : ""}öde${DEMO ? " (önizleme)" : ""}`} onPress={pay} loading={busy} />
      {tur === "kapora" && (
        <Btn kind="outline" title="Vazgeç (randevu oluşturulmaz)" style={{ marginTop: 10 }} onPress={async () => {
          if (!(await ask("Vazgeçiyor musunuz?", "Ödeme yapılmadığı için randevu oluşturulmayacak ve saat başkalarına açılacak.", { ok: "Vazgeç", destructive: true }))) return;
          try { await cancelBooking(b!.id); } catch { /* süresi dolmuş olabilir */ }
          router.replace("/fiyat");
        }} />
      )}
    </KScroll>
  );
}
