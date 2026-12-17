// İş Takip: Talep alındı → Teklif/onay → Temizlik başladı → Tamamlandı + öncesi/sonrası fotoğraflar
import { useCallback, useEffect, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Alert, Image, RefreshControl, ScrollView, Text, View } from "react-native";
import { formatTL } from "@safak/pricing";
import { Btn, Card, H, Muted } from "@/components/ui";
import { CATEGORY_LABEL, FLOW, STATUS_LABEL, fmtDT, fmtDay } from "@/lib/labels";
import { useApp } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { C } from "@/lib/theme";

interface B {
  id: string; code: string; category: string; total: number; price_published: boolean; day: string; status: string;
  time_slots: { label: string } | null; booking_events: { status: string; created_at: string }[]; booking_photos: { kind: string; storage_path: string }[];
}

function Timeline({ b }: { b: B }) {
  if (b.status === "iptal") return <Text style={{ color: C.err, fontWeight: "800" }}>İptal edildi</Text>;
  const idx = FLOW.indexOf(b.status);
  return (
    <View style={{ marginVertical: 8 }}>
      {FLOW.map((s, i) => {
        const ev = [...b.booking_events].reverse().find((e) => e.status === s);
        const done = i < idx || (i === idx && s === "tamamlandi");
        const cur = i === idx && !done;
        return (
          <View key={s} style={{ flexDirection: "row", gap: 12, paddingBottom: 12 }}>
            <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: done ? C.ok : cur ? C.navy700 : C.line, alignItems: "center", justifyContent: "center" }}>
              {done && <Text style={{ color: C.white, fontSize: 12, fontWeight: "900" }}>✓</Text>}
            </View>
            <View><Text style={{ fontWeight: "700" }}>{STATUS_LABEL[s]}</Text><Muted>{ev ? fmtDT(ev.created_at) : i > idx ? "Bekleniyor…" : ""}</Muted></View>
          </View>
        );
      })}
    </View>
  );
}

function Photos({ b }: { b: B }) {
  const [urls, setUrls] = useState<{ kind: string; url: string }[]>([]);
  useEffect(() => {
    (async () => {
      const out: { kind: string; url: string }[] = [];
      for (const p of b.booking_photos.slice(0, 6)) {
        const { data } = await supabase.storage.from("is-fotograflari").createSignedUrl(p.storage_path, 600);
        if (data) out.push({ kind: p.kind, url: data.signedUrl });
      }
      setUrls(out);
    })();
  }, [b.booking_photos]);
  if (!urls.length) return null;
  return (
    <>
      <H>Öncesi – Sonrası</H>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {urls.map((u) => <View key={u.url}><Image source={{ uri: u.url }} style={{ width: 140, height: 105, borderRadius: 10 }} /><Muted>{u.kind === "once" ? "Öncesi" : "Sonrası"}</Muted></View>)}
      </View>
    </>
  );
}

export default function MyJobs() {
  const { session } = useApp();
  const [rows, setRows] = useState<B[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    const { data } = await supabase.from("bookings").select("id, code, category, total, price_published, day, status, time_slots(label), booking_events(status, created_at), booking_photos(kind, storage_path)").eq("customer_id", session.user.id).order("created_at", { ascending: false });
    setRows((data as unknown as B[]) ?? []);
    setLoading(false);
  }, [session]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => {
    if (!session) return;
    const ch = supabase.channel("my-jobs").on("postgres_changes", { event: "*", schema: "public", table: "bookings", filter: `customer_id=eq.${session.user.id}` }, load).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [session, load]);

  if (!session) return <View style={{ padding: 16 }}><Muted>İşlerinizi görmek için giriş yapın.</Muted><Btn title="Giriş yap" onPress={() => router.push("/giris")} style={{ marginTop: 12 }} /></View>;

  async function cancel(id: string) {
    Alert.alert("Randevu iptali", "Bu randevuyu iptal etmek istiyor musunuz?", [
      { text: "Vazgeç", style: "cancel" },
      { text: "İptal et", style: "destructive", onPress: async () => { const { error } = await supabase.rpc("customer_cancel_booking", { p_booking: id }); if (error) Alert.alert("Hata", error.message); load(); } },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>
      {rows.length === 0 && !loading && <Card><Muted>Henüz randevunuz yok.</Muted><Btn kind="gold" title="Fiyat hesapla" onPress={() => router.push("/fiyat")} style={{ marginTop: 12 }} /></Card>}
      {rows.map((b) => (
        <Card key={b.id}>
          <Text style={{ fontWeight: "800", fontSize: 16, color: C.navy800 }}>{CATEGORY_LABEL[b.category]} · #{b.code}</Text>
          <Muted>{fmtDay(b.day)} · {b.time_slots?.label}</Muted>
          <Text style={{ marginTop: 6, fontWeight: "800" }}>{formatTL(Number(b.total))}{!b.price_published ? "  (tahmini)" : ""}</Text>
          <Timeline b={b} />
          <Photos b={b} />
          {(b.status === "beklemede" || b.status === "onaylandi") && <Btn kind="outline" title="İptal et" onPress={() => cancel(b.id)} style={{ marginTop: 8 }} />}
        </Card>
      ))}
    </ScrollView>
  );
}
