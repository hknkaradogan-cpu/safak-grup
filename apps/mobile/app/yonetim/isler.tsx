// Yönetici: İşler — onaylanan, süren ve tamamlanan işler; personel, ödeme durumu, alan alan bütün fotoğraflar.
// Yalnızca yönetici görür.
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { formatTL } from "@safak/pricing";
import { AreaPhotos } from "@/components/AreaPhotos";
import { FadeIn } from "@/components/fx";
import { Badge, Card, Chips, DemoBanner, Muted, Notice } from "@/components/ui";
import { adminJobs, type BookingView } from "@/lib/data";
import { CATEGORY_LABEL, PAY_LABEL, STATUS_LABEL, fmtDT, fmtDay } from "@/lib/labels";
import { useApp } from "@/lib/store";
import { DEMO } from "@/lib/supabase";
import { C } from "@/lib/theme";

export default function Jobs() {
  const { profile } = useApp();
  const [rows, setRows] = useState<BookingView[]>([]);
  const [tab, setTab] = useState<"hepsi" | "basladi" | "tamamlandi" | "onay">("hepsi");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try { setRows(await adminJobs()); setErr(""); } catch (e) { setErr((e as Error).message); }
    setLoading(false);
  }, []);
  useFocusEffect(useCallback(() => { if (profile?.role === "yonetici") load(); }, [profile, load]));
  if (profile?.role !== "yonetici") return <View style={{ padding: 16 }}><Notice kind="err">Bu bölüm yalnızca yönetici hesabı içindir.</Notice></View>;

  const list = rows.filter((b) => tab === "hepsi" || (tab === "onay" ? b.status === "tamamlandi" && !b.customer_approved_at : b.status === tab));
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>
      {DEMO && <DemoBanner />}
      <Chips options={[{ code: "hepsi", label: `Hepsi (${rows.length})` }, { code: "basladi", label: "Sürüyor" }, { code: "tamamlandi", label: "Tamamlanan" }, { code: "onay", label: "Müşteri onayı bekleyen" }]} value={tab} onChange={setTab} />
      {err ? <Notice kind="err">{err}</Notice> : null}
      {list.length === 0 && !loading && <Card><Muted>Bu bölümde iş yok.</Muted></Card>}
      {list.map((b, i) => {
        const done = b.areas.filter((a) => b.photos.some((p) => p.area === a && p.kind === "sonra")).length;
        const finished = [...b.events].reverse().find((e) => e.status === "tamamlandi");
        return (
          <FadeIn key={b.id} delay={i * 50}>
            <Card>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                <Text style={{ fontWeight: "900", color: C.navy800, fontSize: 16, flex: 1 }}>#{b.code} · {CATEGORY_LABEL[b.category]}</Text>
                <Badge text={STATUS_LABEL[b.status]} kind={b.status === "tamamlandi" ? "ok" : b.status === "basladi" ? "gold" : "navy"} />
              </View>
              <Muted>{fmtDay(b.day)} · {b.slot_label}{b.details ? ` · ${b.details}` : ""}</Muted>
              <Text style={{ color: C.ink, marginTop: 4 }}>📍 {b.address}, {b.district}/{b.city}</Text>
              <Text style={{ color: C.ink }}>👷 {b.staff_names?.filter(Boolean).join(", ") || "Personel atanmadı"}</Text>
              {finished && <Muted>Tamamlanma: {fmtDT(finished.created_at)}</Muted>}
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 6 }}>
                <Text style={{ fontWeight: "900", color: C.navy800 }}>{formatTL(b.total)}</Text>
                <Badge text={PAY_LABEL[b.payment_state] ?? b.payment_state} kind={b.payment_state === "aktarildi" ? "ok" : "navy"} />
              </View>
              <Text style={{ marginTop: 6, fontWeight: "800", color: done === b.areas.length ? C.ok : C.goldDark }}>Fotoğraflanan alan: {done}/{b.areas.length}</Text>
              {b.status === "tamamlandi" && !b.customer_approved_at && <Notice kind="warn">Müşterinin "işi ve ödemeyi onaylıyorum" demesi bekleniyor.</Notice>}
              <AreaPhotos areas={b.areas} photos={b.photos} />
            </Card>
          </FadeIn>
        );
      })}
    </ScrollView>
  );
}
