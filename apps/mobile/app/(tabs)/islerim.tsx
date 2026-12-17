// İş Takip: Talep alındı → Onaylandı → Başladı → Tamamlandı + öncesi/sonrası fotoğraflar
import { useCallback, useEffect, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Image, RefreshControl, ScrollView, Text, View } from "react-native";
import { formatTL } from "@safak/pricing";
import { FadeIn } from "@/components/fx";
import { Badge, Btn, Card, DemoBanner, H, Muted, Notice } from "@/components/ui";
import { cancelBooking, myBookings, type BookingView } from "@/lib/data";
import { CATEGORY_LABEL, FLOW, STATUS_LABEL, fmtDT, fmtDay } from "@/lib/labels";
import { useApp } from "@/lib/store";
import { useConfirm } from "@/components/confirm";
import { DEMO, supabase } from "@/lib/supabase";
import { C } from "@/lib/theme";

export function Timeline({ b }: { b: BookingView }) {
  if (b.status === "iptal") return <Badge text="İptal edildi" kind="err" />;
  const idx = FLOW.indexOf(b.status);
  return (
    <View style={{ marginVertical: 10 }}>
      {FLOW.map((st, i) => {
        const ev = [...b.events].reverse().find((e) => e.status === st);
        const done = i < idx || (i === idx && st === "tamamlandi");
        const cur = i === idx && !done;
        return (
          <View key={st} style={{ flexDirection: "row", gap: 12, minHeight: 50 }}>
            <View style={{ alignItems: "center" }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: done ? C.ok : cur ? C.navy700 : C.line, alignItems: "center", justifyContent: "center", borderWidth: cur ? 4 : 0, borderColor: "#c7d6fb" }}>
                {done && <Ionicons name="checkmark" size={16} color={C.white} />}
              </View>
              {i < FLOW.length - 1 && <View style={{ width: 2, flex: 1, backgroundColor: done ? C.ok : C.line, marginVertical: 2 }} />}
            </View>
            <View style={{ paddingBottom: 10 }}><Text style={{ fontWeight: "800", color: i <= idx ? C.ink : C.muted }}>{STATUS_LABEL[st]}</Text><Muted>{ev ? fmtDT(ev.created_at) : i > idx ? "Bekleniyor…" : ""}</Muted></View>
          </View>
        );
      })}
    </View>
  );
}

function Photos({ b }: { b: BookingView }) {
  const list = b.photos.filter((p) => p.uri);
  if (!list.length) return null;
  return (
    <>
      <H icon="images">Öncesi – Sonrası</H>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {list.map((u, i) => <View key={i} style={{ width: "48%" }}><Image source={{ uri: u.uri }} style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: 12 }} /><Muted>{u.kind === "once" ? "Öncesi" : "Sonrası"}</Muted></View>)}
      </View>
    </>
  );
}

export default function MyJobs() {
  const { userId } = useApp();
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

  if (!userId) return <View style={{ padding: 16 }}><Card><H icon="pulse">İşinizi adım adım takip edin</H><Muted>Randevularınızı görmek için giriş yapın.</Muted><Btn icon="log-in" title="Giriş yap" onPress={() => router.push("/giris")} style={{ marginTop: 12 }} /></Card></View>;

  async function cancel(id: string) {
    if (!(await ask("Randevu iptali", "Bu randevuyu iptal etmek istiyor musunuz?", { ok: "İptal et", destructive: true }))) return;
    try { await cancelBooking(id); } catch (e) { await ask("Hata", (e as Error).message, { cancel: null }); }
    load();
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>
      {DEMO && <DemoBanner />}
      {err ? <Notice kind="err">{err}</Notice> : null}
      {rows.length === 0 && !loading && <Card><H icon="calendar-outline">Henüz randevunuz yok</H><Btn kind="gold" icon="calculator" title="Fiyat hesapla" onPress={() => router.push("/fiyat")} /></Card>}
      {rows.map((b, i) => (
        <FadeIn key={b.id} delay={i * 60}>
          <Card>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <Text style={{ fontWeight: "900", fontSize: 16, color: C.navy800, flex: 1 }}>{CATEGORY_LABEL[b.category]} · #{b.code}</Text>
              <Badge text={STATUS_LABEL[b.status]} kind={b.status === "tamamlandi" ? "ok" : b.status === "iptal" ? "err" : b.status === "beklemede" ? "warn" : "navy"} />
            </View>
            <Muted>{fmtDay(b.day)} · {b.slot_label}{b.details ? ` · ${b.details}` : ""}</Muted>
            <Text style={{ marginTop: 6, fontWeight: "900", fontSize: 18, color: C.navy800 }}>{formatTL(b.total)}{!b.price_published ? <Text style={{ fontSize: 13, color: C.muted, fontWeight: "600" }}>  (tahmini)</Text> : null}</Text>
            <Timeline b={b} />
            <Photos b={b} />
            {(b.status === "beklemede" || b.status === "onaylandi") && <Btn kind="outline" icon="close-circle-outline" title="İptal et" onPress={() => cancel(b.id)} style={{ marginTop: 8 }} />}
          </Card>
        </FadeIn>
      ))}
    </ScrollView>
  );
}
