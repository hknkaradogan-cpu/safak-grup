// Yönetici: personel kayıtlarını onaylama, pasife alma, izin talepleri
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Linking, ScrollView, Text, View } from "react-native";
import { FadeIn } from "@/components/fx";
import { Badge, Btn, Card, DemoBanner, H, Muted } from "@/components/ui";
import { allLeaves, listStaff, setLeave, setStaffApproved, type StaffAccount } from "@/lib/data";
import { DEMO } from "@/lib/supabase";
import { C } from "@/lib/theme";

export default function StaffAdmin() {
  const [staff, setStaff] = useState<StaffAccount[]>([]);
  const [leaves, setLeaves] = useState<Awaited<ReturnType<typeof allLeaves>>>([]);
  const load = useCallback(async () => { setStaff(await listStaff(true)); setLeaves(await allLeaves()); }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const pending = staff.filter((s) => !s.approved);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {DEMO && <DemoBanner />}
      <Card>
        <H icon="person-add">Onay bekleyen kayıtlar ({pending.length})</H>
        {pending.length === 0 && <Muted>Onay bekleyen personel kaydı yok.</Muted>}
        {pending.map((s, i) => (
          <FadeIn key={s.id} delay={i * 50}>
            <View style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#eef1f7", gap: 6 }}>
              <Text style={{ fontWeight: "800", color: C.navy800, fontSize: 16 }}>{s.full_name}</Text>
              <Text style={{ color: C.navy700 }} onPress={() => Linking.openURL(`tel:${s.phone}`)}>☎ {s.phone}</Text>
              <Btn kind="gold" icon="checkmark-circle" title="Onayla, giriş yapabilsin" onPress={async () => { await setStaffApproved(s.id, true); load(); }} />
            </View>
          </FadeIn>
        ))}
      </Card>
      <Card>
        <H icon="people">Aktif personel</H>
        {staff.filter((s) => s.approved).map((s) => (
          <View key={s.id} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#eef1f7", gap: 8 }}>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: "800", color: C.ink }}>{s.full_name}</Text><Muted>{s.phone}</Muted></View>
            <Btn kind="outline" title="Pasife al" onPress={async () => { await setStaffApproved(s.id, false); load(); }} style={{ minHeight: 40, paddingVertical: 6 }} />
          </View>
        ))}
      </Card>
      <Card>
        <H icon="airplane">İzin talepleri</H>
        {leaves.length === 0 && <Muted>İzin talebi yok.</Muted>}
        {leaves.map((l) => (
          <View key={l.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#eef1f7", gap: 6 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={{ fontWeight: "800" }}>{l.name}</Text><Badge text={l.status} kind={l.status === "onaylandi" ? "ok" : l.status === "reddedildi" ? "err" : "warn"} /></View>
            <Muted>{l.start_date} – {l.end_date}{l.reason ? ` · ${l.reason}` : ""}</Muted>
            {l.status === "beklemede" && (
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Btn icon="checkmark" title="Onayla" onPress={async () => { await setLeave(l.id, "onaylandi"); load(); }} style={{ flex: 1, minHeight: 42, paddingVertical: 8 }} />
                <Btn kind="danger" title="Reddet" onPress={async () => { await setLeave(l.id, "reddedildi"); load(); }} style={{ flex: 1, minHeight: 42, paddingVertical: 8 }} />
              </View>
            )}
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}
