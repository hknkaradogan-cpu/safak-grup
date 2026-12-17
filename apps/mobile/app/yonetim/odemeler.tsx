// Yönetici: ödemeler (güvencede bekleyen, hizmet verene aktarılan, bekleyen) ve kapora oranı
import { KScroll } from "@/components/KScroll";
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { RefreshControl, Text, TextInput, View } from "react-native";
import { formatTL } from "@safak/pricing";
import { CountUp, FadeIn } from "@/components/fx";
import { Badge, Btn, Card, DemoBanner, H, Muted, Notice } from "@/components/ui";
import { adminBookings, getDepositPercent, paymentSummary, setDepositPercent, type BookingView } from "@/lib/data";
import { PAY_KIND, PAY_LABEL, fmtDT } from "@/lib/labels";
import { useApp } from "@/lib/store";
import { DEMO } from "@/lib/supabase";
import { C } from "@/lib/theme";

type Summary = Awaited<ReturnType<typeof paymentSummary>>;

function Stat({ label, value, color, sub }: { label: string; value: number; color: string; sub: string }) {
  return (
    <View style={{ width: "48%", backgroundColor: C.white, borderRadius: 16, padding: 14, gap: 2, shadowColor: C.navy900, shadowOpacity: 0.08, shadowRadius: 10, elevation: 2 }}>
      <Text style={{ color: C.muted, fontSize: 12, fontWeight: "700" }}>{label}</Text>
      <CountUp value={value} style={{ fontSize: 20, fontWeight: "900", color }} />
      <Text style={{ color: C.muted, fontSize: 11 }}>{sub}</Text>
    </View>
  );
}

export default function Payments() {
  const { reloadConfig } = useApp();
  const [sum, setSum] = useState<Summary>();
  const [rows, setRows] = useState<BookingView[]>([]);
  const [pct, setPct] = useState("");
  const [saved, setSaved] = useState("");
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    const [s, b, p] = await Promise.all([paymentSummary(), adminBookings("hepsi"), getDepositPercent()]);
    setSum(s); setRows(b); setPct(String(p)); setLoading(false);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const ledger = rows.flatMap((b) => b.payments.map((p) => ({ ...p, code: b.code }))).sort((a, b) => b.at.localeCompare(a.at));

  return (
    <KScroll contentContainerStyle={{ padding: 16, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>
      {DEMO && <DemoBanner />}
      {sum && (
        <FadeIn>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, justifyContent: "space-between", marginBottom: 14 }}>
            <Stat label="Güvencede bekleyen" value={sum.escrow} color={C.navy800} sub="Müşteri onayı bekleniyor" />
            <Stat label="Firmaya aktarılan" value={sum.released} color={C.ok} sub="Müşterinin onayladığı işler" />
            <Stat label="Ödeme bekleyen" value={sum.waitingDeposit} color={C.goldDark} sub="Henüz randevu sayılmaz" />
            <Stat label="Tahsil edilecek kalan" value={sum.waitingRest} color={C.muted} sub="İş sonrası ödemeler" />
          </View>
          {sum.refunds > 0 && <Notice kind="warn">İade edilecek: {formatTL(sum.refunds)} (iptal edilen randevular)</Notice>}
        </FadeIn>
      )}
      <Card>
        <H icon="options">Önce alınacak ödeme oranı</H>
        <Muted>Randevu oluşmadan önce müşteriden alınan oran. %100 = ödemenin tamamı önce alınır (önerilen). Para müşteri onaylayana kadar güvenli havuzda bekler.</Muted>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 }}>
          <Text style={{ fontSize: 22, fontWeight: "900", color: C.navy800 }}>%</Text>
          <TextInput value={pct} onChangeText={setPct} keyboardType="number-pad" accessibilityLabel="Ön ödeme oranı" style={{ width: 80, borderWidth: 1.5, borderColor: C.line, borderRadius: 10, padding: 10, fontSize: 18, fontWeight: "800", textAlign: "center", color: C.ink }} />
          <Btn kind="gold" icon="save" title="Kaydet" onPress={async () => { const v = await setDepositPercent(Number(pct)); setPct(String(v)); setSaved(`Ön ödeme oranı %${v} olarak kaydedildi.`); reloadConfig(); }} style={{ flex: 1 }} />
        </View>
        {saved ? <Notice kind="ok">{saved}</Notice> : null}
      </Card>
      <Card>
        <H icon="receipt">Randevu bazında</H>
        {rows.length === 0 && <Muted>Henüz randevu yok.</Muted>}
        {rows.map((b) => (
          <View key={b.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#eef1f7", gap: 3 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
              <Text style={{ fontWeight: "800", color: C.navy800 }}>#{b.code}</Text>
              <Badge text={PAY_LABEL[b.payment_state] ?? b.payment_state} kind={b.payment_state === "aktarildi" ? "ok" : b.payment_state === "iade" ? "err" : b.payment_state === "kapora_bekliyor" ? "warn" : "navy"} />
            </View>
            <Muted>Toplam {formatTL(b.total)} · Ödenen {formatTL(b.paid)} · Kalan {formatTL(Math.max(0, b.total - b.paid))}</Muted>
          </View>
        ))}
      </Card>
      <Card>
        <H icon="list">Ödeme hareketleri</H>
        {ledger.length === 0 && <Muted>Henüz ödeme hareketi yok.</Muted>}
        {ledger.map((p, i) => (
          <View key={i} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: "#eef1f7" }}>
            <View><Text style={{ fontWeight: "700", color: C.ink }}>{PAY_KIND[p.kind] ?? p.kind} · #{p.code}</Text><Muted>{fmtDT(p.at)}</Muted></View>
            <Text style={{ fontWeight: "900", color: p.kind === "aktarim" ? C.ok : p.kind === "iade" ? C.err : C.navy800 }}>{formatTL(p.amount)}</Text>
          </View>
        ))}
        {DEMO && <Muted>Önizleme: hareketler simülasyondur, gerçek para hareketi yoktur.</Muted>}
      </Card>
    </KScroll>
  );
}
