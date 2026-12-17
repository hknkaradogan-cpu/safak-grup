import { formatTL } from "@safak/pricing";
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Linking, ScrollView, Text, View } from "react-native";
import { STAFF_POSITIONS } from "@safak/pricing";
import { FadeIn } from "@/components/fx";
import { Badge, Btn, Card, DemoBanner, Muted } from "@/components/ui";
import { adminStaffRequests, setStaffRequestStatus } from "@/lib/data";
import { DEMO } from "@/lib/supabase";
import { C } from "@/lib/theme";

const POS = Object.fromEntries(STAFF_POSITIONS.map((p) => [p.code, p.label]));
const ST: Record<string, string> = { yeni: "Yeni", teklif_verildi: "Teklif verildi", onaylandi: "Onaylandı", reddedildi: "Reddedildi", tamamlandi: "Tamamlandı" };

export default function Requests() {
  const [rows, setRows] = useState<Awaited<ReturnType<typeof adminStaffRequests>>>([]);
  const load = useCallback(() => { adminStaffRequests().then(setRows).catch(() => {}); }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {DEMO && <DemoBanner />}
      {rows.length === 0 && <Card><Muted>Henüz personel talebi yok.</Muted></Card>}
      {rows.map((r, i) => (
        <FadeIn key={r.id} delay={i * 50}>
          <Card>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}><Text style={{ fontWeight: "900", color: C.navy800, fontSize: 16, flex: 1 }}>{r.companyName}</Text><Badge text={ST[r.status] ?? r.status} kind={r.status === "yeni" ? "warn" : "navy"} /></View>
            <Muted>{r.contactName} · {r.district}/{r.city}</Muted>
            <Text style={{ marginVertical: 6, color: C.ink }}>{(r.positions ?? []).map((p) => `${p.count} × ${POS[p.position] ?? p.position}`).join(", ")}</Text>
            <Muted>Başlangıç {r.startDate} · {r.durationValue} {r.durationUnit === "ay" ? "ay" : "gün"} · {r.shift === "manuel" ? `günde ${r.dailyHours} saat` : "tam gün (8 saat)"}</Muted>
            {r.overtimeHours ? <Text style={{ color: C.goldDark, fontWeight: "800" }}>Ek mesai: günde {r.overtimeHours} saat / kişi</Text> : null}
            {r.materials?.length || r.materialsNote ? (
              <View style={{ backgroundColor: "#f6f8fc", borderRadius: 10, padding: 8, marginTop: 6 }}>
                <Text style={{ fontWeight: "800", color: C.navy800 }}>🧴 Malzeme talebi</Text>
                {r.materials?.length ? <Text style={{ color: C.ink }}>{r.materials.join(" · ")}</Text> : null}
                {r.materialsNote ? <Muted>Diğer: {r.materialsNote}</Muted> : null}
              </View>
            ) : null}
            {typeof r.estimate === "number" ? <Text style={{ fontWeight: "900", color: C.navy800, marginTop: 6 }}>Tahmini tutar: {formatTL(r.estimate)}</Text> : null}
            <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
              <Btn kind="outline" icon="call" title="Ara" onPress={() => Linking.openURL(`tel:${r.phone}`)} style={{ flex: 1 }} />
              {r.status === "yeni" && <Btn icon="document-text" title="Teklif verildi" onPress={async () => { await setStaffRequestStatus(r.id, "teklif_verildi"); load(); }} style={{ flex: 1 }} />}
            </View>
          </Card>
        </FadeIn>
      ))}
    </ScrollView>
  );
}
