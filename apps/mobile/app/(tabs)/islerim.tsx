// İş Takip: talep → kapora → onay → temizlik → tamamlandı → fotoğraf onayı → ödeme hizmet verene
import { useCallback, useEffect, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { formatTL } from "@safak/pricing";
import { useConfirm } from "@/components/confirm";
import { FadeIn } from "@/components/fx";
import { Badge, Btn, Card, DemoBanner, H, Muted, Notice } from "@/components/ui";
import { AreaPhotos } from "@/components/AreaPhotos";
import { approveCompletion, cancelBooking, myBookings, type BookingView } from "@/lib/data";
import { CATEGORY_LABEL, PAY_LABEL, STATUS_LABEL, TRACK, fmtDT, fmtDay } from "@/lib/labels";
import { useApp } from "@/lib/store";
import { DEMO, supabase } from "@/lib/supabase";
import { C } from "@/lib/theme";

export function Timeline({ b }: { b: BookingView }) {
  if (b.status === "iptal") return <View style={{ marginVertical: 8, gap: 6 }}><Badge text="İptal edildi" kind="err" />{b.payment_state === "iade" && <Muted>Ödediğiniz {formatTL(b.paid)} iade edilecek.</Muted>}</View>;
  const steps = TRACK.filter((t) => t.key !== "kapora_odendi" || b.deposit > 0);
  const doneKeys = new Set(b.events.map((e) => e.status));
  const curIdx = steps.findIndex((t) => !doneKeys.has(t.key));
  return (
    <View style={{ marginVertical: 10 }}>
      {steps.map((t, i) => {
        const ev = [...b.events].reverse().find((e) => e.status === t.key);
        const done = doneKeys.has(t.key);
        const cur = i === curIdx;
        return (
          <View key={t.key} style={{ flexDirection: "row", gap: 12, minHeight: 46 }}>
            <View style={{ alignItems: "center" }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: done ? C.ok : cur ? C.navy700 : C.line, alignItems: "center", justifyContent: "center", borderWidth: cur ? 4 : 0, borderColor: "#c7d6fb" }}>
                {done && <Ionicons name="checkmark" size={16} color={C.white} />}
              </View>
              {i < steps.length - 1 && <View style={{ width: 2, flex: 1, backgroundColor: done ? C.ok : C.line, marginVertical: 2 }} />}
            </View>
            <View style={{ paddingBottom: 8, flex: 1 }}><Text style={{ fontWeight: "800", color: done || cur ? C.ink : C.muted }}>{t.label}</Text><Muted>{ev ? fmtDT(ev.created_at) : cur ? "Sırada" : "Bekleniyor…"}</Muted></View>
          </View>
        );
      })}
    </View>
  );
}

function PaymentBox({ b }: { b: BookingView }) {
  const rest = Math.max(0, b.total - b.paid);
  return (
    <View style={{ backgroundColor: "#f4f7fd", borderRadius: 14, padding: 12, marginTop: 8, gap: 4 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ fontWeight: "800", color: C.navy800 }}>Ödeme</Text>
        <Badge text={PAY_LABEL[b.payment_state] ?? b.payment_state} kind={b.payment_state === "aktarildi" ? "ok" : b.payment_state === "kapora_bekliyor" || b.payment_state === "kalan_bekliyor" ? "warn" : "navy"} />
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Muted>Ödenen</Muted><Text style={{ fontWeight: "800", color: C.ok }}>{formatTL(b.paid)}</Text></View>
      {b.payment_state !== "aktarildi" && b.status !== "iptal" && <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Muted>Kalan</Muted><Text style={{ fontWeight: "800" }}>{formatTL(rest)}</Text></View>}
      {b.payment_state === "kapora_odendi" && <Muted>🔒 Ödemeniz güvenli ödeme havuzunda bekliyor. Siz "işi ve ödemeyi onaylıyorum" demeden firmaya geçmez.</Muted>}
    </View>
  );
}

export default function MyJobs() {
  const { userId, profile } = useApp();
  const ask = useConfirm();
  const [rows, setRows] = useState<BookingView[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try { setRows(await myBookings(userId)); setErr(""); } catch (e) { setErr((e as Error).message); }
    setLoading(false);
  }, [userId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => {
    if (!userId || DEMO) return;
    const ch = supabase.channel("my-jobs").on("postgres_changes", { event: "*", schema: "public", table: "bookings", filter: `customer_id=eq.${userId}` }, load).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [userId, load]);

  if (!userId || profile?.role !== "musteri") return <View style={{ padding: 16 }}><Card><H icon="pulse">İşinizi adım adım takip edin</H><Muted>Randevularınızı görmek için müşteri hesabınızla giriş yapın.</Muted><Btn icon="log-in" title="Giriş yap / Üye ol" onPress={() => router.push({ pathname: "/giris", params: { tur: "musteri" } })} style={{ marginTop: 12 }} /></Card></View>;

  async function cancel(b: BookingView) {
    if (!(await ask("Randevu iptali", b.paid > 0 ? `Randevu iptal edilecek ve ödediğiniz ${formatTL(b.paid)} ödediğiniz yere (kart veya cüzdan) iade edilecek.` : "Bu randevuyu iptal etmek istiyor musunuz?", { ok: "İptal et", destructive: true }))) return;
    try { await cancelBooking(b.id); } catch (e) { await ask("Hata", (e as Error).message, { cancel: null }); }
    load();
  }
  async function approve(b: BookingView) {
    const rest = b.total - b.paid;
    if (!(await ask("İşi ve ödemeyi onaylıyor musunuz?", rest > 0 ? `Fotoğrafları gördüm, iş tamamlandı. Kalan ${formatTL(rest)} ödendikten sonra tutar firmanın hesabına geçecek.` : `Fotoğrafları gördüm, iş tamamlandı. Güvencede bekleyen ${formatTL(b.paid)} firmanın hesabına aktarılacak. Bu işlem geri alınamaz.`, { ok: "Evet, onaylıyorum" }))) return;
    try { await approveCompletion(b.id); } catch (e) { await ask("Hata", (e as Error).message, { cancel: null }); return; }
    if (b.total - b.paid > 0) router.push({ pathname: "/odeme", params: { id: b.id, tur: "kalan" } });
    else load();
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>
      {DEMO && <DemoBanner />}
      {err ? <Notice kind="err">{err}</Notice> : null}
      {rows.length === 0 && !loading && <Card><H icon="calendar-outline">Henüz randevunuz yok</H><Btn kind="gold" icon="calculator" title="Fiyat hesapla" onPress={() => router.push("/fiyat")} /></Card>}
      {rows.map((b, i) => {
        const needApproval = b.status === "tamamlandi" && !b.customer_approved_at;
        return (
          <FadeIn key={b.id} delay={i * 60}>
            <Card style={needApproval ? { borderWidth: 2, borderColor: C.gold } : undefined}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <Text style={{ fontWeight: "900", fontSize: 16, color: C.navy800, flex: 1 }}>{CATEGORY_LABEL[b.category]} · #{b.code}</Text>
                <Badge text={STATUS_LABEL[b.status]} kind={b.status === "tamamlandi" ? "ok" : b.status === "iptal" ? "err" : b.status === "beklemede" ? "warn" : "navy"} />
              </View>
              <Muted>{fmtDay(b.day)} · {b.slot_label}{b.details ? ` · ${b.details}` : ""}</Muted>
              <Text style={{ marginTop: 6, fontWeight: "900", fontSize: 18, color: C.navy800 }}>{formatTL(b.total)}{!b.price_published ? <Text style={{ fontSize: 13, color: C.muted, fontWeight: "600" }}>  (tahmini)</Text> : null}</Text>
              <PaymentBox b={b} />
              {needApproval && <Notice kind="warn">Ekibimiz işi tamamladı. Lütfen aşağıdaki fotoğrafları inceleyip işi onaylayın.</Notice>}
              <AreaPhotos areas={b.areas} photos={b.photos} />
              {b.payment_state === "kapora_bekliyor" && b.status !== "iptal" && (
                <>
                  <Notice kind="warn">Ödeme yapılmadan randevunuz oluşmaz. Saatiniz 30 dakika sizin için tutulur.</Notice>
                  <Btn kind="gold" icon="card" title={`Ödemeyi tamamla (${formatTL(b.deposit)})`} onPress={() => router.push({ pathname: "/odeme", params: { id: b.id, tur: "kapora" } })} style={{ marginTop: 6 }} />
                </>
              )}
              {needApproval && <Btn kind="gold" icon="checkmark-done" title="Evet, işi ve ödemeyi onaylıyorum" onPress={() => approve(b)} style={{ marginTop: 10 }} />}
              {b.payment_state === "kalan_bekliyor" && <Btn kind="gold" icon="wallet" title={`Kalanı öde (${formatTL(b.total - b.paid)})`} onPress={() => router.push({ pathname: "/odeme", params: { id: b.id, tur: "kalan" } })} style={{ marginTop: 10 }} />}
              <Timeline b={b} />
              {(b.status === "beklemede" || b.status === "onaylandi") && b.payment_state !== "kapora_bekliyor" && <Btn kind="outline" icon="close-circle-outline" title="İptal et" onPress={() => cancel(b)} />}
            </Card>
          </FadeIn>
        );
      })}
    </ScrollView>
  );
}
