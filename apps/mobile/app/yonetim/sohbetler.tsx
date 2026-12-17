// Yönetici: personel sohbetleri listesi (okunmamış sayısıyla)
import { useCallback, useEffect, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ScrollView, Text, View } from "react-native";
import { FadeIn } from "@/components/fx";
import { Card, DemoBanner, Muted, Notice, PressScale } from "@/components/ui";
import { chatThreads, watchChat, type ChatThread } from "@/lib/data";
import { fmtDT } from "@/lib/labels";
import { useApp } from "@/lib/store";
import { DEMO } from "@/lib/supabase";
import { C } from "@/lib/theme";

export default function Threads() {
  const { profile } = useApp();
  const [rows, setRows] = useState<ChatThread[]>([]);
  const load = useCallback(() => { chatThreads().then(setRows).catch(() => {}); }, []);
  useFocusEffect(load);
  useEffect(() => watchChat(null, load), [load]);
  if (profile?.role !== "yonetici") return <View style={{ padding: 16 }}><Notice kind="err">Bu bölüm yalnızca yönetici hesabı içindir.</Notice></View>;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 10 }}>
      {DEMO && <DemoBanner />}
      {rows.length === 0 && <Card><Muted>Henüz aktif personel yok. Personeller bölümünden personel ekleyin.</Muted></Card>}
      {rows.map((t, i) => (
        <FadeIn key={t.staff_id} delay={i * 40}>
          <PressScale label={`${t.full_name} sohbeti`} onPress={() => router.push({ pathname: "/yonetim/sohbet/[id]", params: { id: t.staff_id, ad: t.full_name, tel: t.phone } })}
            style={{ backgroundColor: C.white, borderRadius: 16, padding: 14, flexDirection: "row", gap: 12, alignItems: "center", elevation: 2, shadowColor: C.navy900, shadowOpacity: 0.07, shadowRadius: 8 }}>
            <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.navy800, alignItems: "center", justifyContent: "center" }}><Text style={{ color: C.gold, fontWeight: "900", fontSize: 18 }}>{t.full_name.slice(0, 1)}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "800", color: C.navy800, fontSize: 16 }}>{t.full_name}{t.customer ? <Text style={{ color: C.goldDark, fontSize: 12 }}>  · Müşteri (canlı yardım)</Text> : null}</Text>
              <Text style={{ color: C.muted }} numberOfLines={1}>{t.last ? (t.last.kind === "gorusme" ? "📹 Görüntülü görüşme" : t.last.body) : "Mesaj yok"}</Text>
            </View>
            <View style={{ alignItems: "flex-end", gap: 4 }}>
              {t.last && <Text style={{ color: C.muted, fontSize: 11 }}>{fmtDT(t.last.created_at)}</Text>}
              {t.unread ? <View style={{ minWidth: 24, height: 24, borderRadius: 12, backgroundColor: C.err, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 }}><Text style={{ color: C.white, fontWeight: "900" }}>{t.unread}</Text></View> : <Ionicons name="chevron-forward" size={20} color={C.muted} />}
            </View>
          </PressScale>
        </FadeIn>
      ))}
    </ScrollView>
  );
}
