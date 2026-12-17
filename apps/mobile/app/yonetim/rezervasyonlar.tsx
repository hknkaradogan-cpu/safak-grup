// Yönetici: rezervasyonları onaylama, kesin fiyat girme, personel atama
import { KScroll } from "@/components/KScroll";
import { useCallback, useEffect, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Linking, RefreshControl, Text, TextInput, View } from "react-native";
import { formatTL } from "@safak/pricing";
import { FadeIn } from "@/components/fx";
import { Badge, Btn, Card, Chips, DemoBanner, Muted, Notice } from "@/components/ui";
import { adminBookings, adminCancel, approveBooking, assignStaff, listStaff, setFinalTotal, type BookingView } from "@/lib/data";
import { CATEGORY_LABEL, PAY_LABEL, STATUS_LABEL, fmtDay } from "@/lib/labels";
import { DEMO } from "@/lib/supabase";
import { useConfirm } from "@/components/confirm";
import { C } from "@/lib/theme";

const FILTERS = ["beklemede", "onaylandi", "basladi", "tamamlandi", "iptal", "hepsi"] as const;

export default function AdminBookings() {
  const ask = useConfirm();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("beklemede");
  const [rows, setRows] = useState<BookingView[]>([]);
  const [staff, setStaff] = useState<{ id: string; full_name: string | null }[]>([]);
  const [totals, setTotals] = useState<Record<string, string>>({});
  const [pick, setPick] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try { setRows(await adminBookings(filter)); setErr(""); } catch (e) { setErr((e as Error).message); }
    setLoading(false);
  }, [filter]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { listStaff().then(setStaff).catch(() => {}); }, []);

  const run = async (fn: () => Promise<unknown>) => { try { await fn(); } catch (e) { await ask("Hata", (e as Error).message, { cancel: null }); } load(); };

  return (
    <KScroll contentContainerStyle={{ padding: 16, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>
      {DEMO && <DemoBanner />}
      <Chips options={FILTERS.map((f) => ({ code: f, label: f === "hepsi" ? "Hepsi" : STATUS_LABEL[f] }))} value={filter} onChange={setFilter} />
      {err ? <Notice kind="err">{err}</Notice> : null}
      {rows.length === 0 && !loading && <Card><Muted>Bu durumda rezervasyon yok.{DEMO ? " Müşteri olarak giriş yapıp bir randevu oluşturabilirsiniz." : ""}</Muted></Card>}
      {rows.map((b, i) => (
        <FadeIn key={b.id} delay={i * 50}>
          <Card>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
              <Text style={{ fontWeight: "900", color: C.navy800, fontSize: 16, flex: 1 }}>#{b.code} · {CATEGORY_LABEL[b.category]}</Text>
              <Badge text={STATUS_LABEL[b.status]} kind={b.status === "beklemede" ? "warn" : b.status === "tamamlandi" ? "ok" : b.status === "iptal" ? "err" : "navy"} />
            </View>
            <Muted>{fmtDay(b.day)} · {b.slot_label}{b.details ? ` · ${b.details}` : ""}</Muted>
            <Text style={{ marginTop: 6, color: C.ink }}>📍 {b.address}, {b.district}/{b.city}</Text>
            <Text style={{ color: C.navy700, fontWeight: "700" }} onPress={() => Linking.openURL(`tel:${b.phone}`)}>☎ {b.phone}</Text>
            {b.note ? <Notice kind="info">{b.note}</Notice> : null}
            <View style={{ marginTop: 8 }}>
              {b.price_lines.map((l, k) => <View key={k} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 }}><Text style={{ color: C.muted, flex: 1, fontSize: 13 }}>{l.label}</Text><Text style={{ fontSize: 13, fontWeight: "700" }}>{formatTL(l.amount)}</Text></View>)}
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 }}>
              <Text style={{ fontWeight: "900", fontSize: 18, color: C.navy800, flex: 1 }}>{formatTL(b.total)}{!b.price_published ? <Text style={{ fontSize: 12, color: C.muted }}>  tahmini</Text> : null}</Text>
              <TextInput value={totals[b.id] ?? ""} onChangeText={(v) => setTotals({ ...totals, [b.id]: v })} placeholder="Kesin fiyat" keyboardType="decimal-pad" placeholderTextColor={C.muted}
                style={{ width: 110, borderWidth: 1.5, borderColor: C.line, borderRadius: 10, padding: 8, textAlign: "right", color: C.ink }} />
              <Btn kind="outline" title="Kaydet" disabled={!(Number(totals[b.id]) > 0)} onPress={() => run(async () => { await setFinalTotal(b.id, Number(totals[b.id])); setTotals({ ...totals, [b.id]: "" }); })} style={{ paddingVertical: 8, minHeight: 40 }} />
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8, backgroundColor: "#f4f7fd", borderRadius: 12, padding: 10 }}>
              <Text style={{ color: C.ink }}>Ödenen <Text style={{ fontWeight: "900" }}>{formatTL(b.paid)}</Text> / {formatTL(b.total)}</Text>
              <Badge text={PAY_LABEL[b.payment_state] ?? b.payment_state} kind={b.payment_state === "aktarildi" ? "ok" : b.payment_state === "kapora_bekliyor" ? "warn" : "navy"} />
            </View>
            {["beklemede", "onaylandi"].includes(b.status) && staff.length > 0 && (
              <View style={{ marginTop: 8 }}>
                <Muted>Personel:</Muted>
                <Chips options={staff.map((s) => ({ code: s.id, label: s.full_name ?? s.id.slice(0, 6) }))} value={pick[b.id] ?? b.assigned[0]} onChange={(sid) => b.status === "beklemede" ? setPick({ ...pick, [b.id]: sid }) : run(() => assignStaff(b.id, sid))} />
              </View>
            )}
            <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
              {b.status === "beklemede" && <Btn icon="checkmark-circle" title={b.payment_state === "kapora_bekliyor" ? "Ödeme bekleniyor" : "Onayla ve ata"} disabled={b.payment_state === "kapora_bekliyor"} onPress={() => run(() => approveBooking(b.id, pick[b.id] ?? staff[0]?.id))} style={{ flex: 1 }} />}
              {["beklemede", "onaylandi"].includes(b.status) && <Btn kind="danger" icon="close" title="İptal" onPress={async () => { if (await ask("İptal", b.paid > 0 ? `Rezervasyon iptal edilecek; ${formatTL(b.paid)} iade listesine düşecek.` : "Rezervasyon iptal edilsin mi?", { ok: "İptal et", destructive: true })) run(() => adminCancel(b.id)); }} style={{ flex: 1 }} />}
            </View>
            {b.status === "tamamlandi" && !b.customer_approved_at && <Notice kind="info">Müşterinin fotoğraf onayı bekleniyor. Ödeme onaydan sonra hizmet verene geçer.</Notice>}
          </Card>
        </FadeIn>
      ))}
    </KScroll>
  );
}
