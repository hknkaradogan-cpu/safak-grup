// Ekip mesajları: grup sohbeti, yönetici ile konuşma ve personel arası özel mesajlar
import { Ionicons } from "@expo/vector-icons";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Muted, Notice } from "@/components/ui";
import { chatUnread, dmRoom, roomSummary, teamMembers, type RoomSummary, type TeamMember } from "@/lib/data";
import { fmtDT } from "@/lib/labels";
import { useApp } from "@/lib/store";
import { C } from "@/lib/theme";

const ROLE: Record<string, string> = { yonetici: "Yönetici", ekip_sefi: "Ekip şefi", personel: "Personel" };

function Row({ icon, title, sub, badge, onPress }: { icon: React.ComponentProps<typeof Ionicons>["name"]; title: string; sub?: string; badge?: number; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, padding: 14, backgroundColor: C.white, borderRadius: 16, marginBottom: 8, opacity: pressed ? 0.8 : 1 })}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: "#e8eefb", alignItems: "center", justifyContent: "center" }}><Ionicons name={icon} size={22} color={C.navy700} /></View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: "800", color: C.navy800, fontSize: 16 }} numberOfLines={1}>{title}</Text>
        {sub ? <Text style={{ color: C.muted, fontSize: 13 }} numberOfLines={1}>{sub}</Text> : null}
      </View>
      {badge ? <View style={{ minWidth: 24, height: 24, borderRadius: 12, backgroundColor: C.gold, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 }}><Text style={{ fontWeight: "900", color: C.navy800 }}>{badge}</Text></View> : null}
      <Ionicons name="chevron-forward" size={18} color={C.muted} />
    </Pressable>
  );
}

export default function Messages() {
  const { userId, profile } = useApp();
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [direct, setDirect] = useState(0);
  const [err, setErr] = useState("");
  const role = profile?.role;
  const isTeam = role === "personel" || role === "ekip_sefi" || role === "yonetici";
  useFocusEffect(useCallback(() => {
    if (!userId || !isTeam) return;
    let on = true;
    const load = () => Promise.all([teamMembers(), roomSummary(userId), chatUnread(userId, role === "yonetici")])
      .then(([t, r, d]) => { if (on) { setTeam(t); setRooms(r); setDirect(d); setErr(""); } }).catch((e) => on && setErr(e.message));
    load(); const t = setInterval(load, 5000);
    return () => { on = false; clearInterval(t); };
  }, [userId, isTeam, role]));

  if (!userId || !isTeam) return <View style={{ padding: 16 }}><Notice kind="err">Mesajlar personel ve yönetici hesapları içindir.</Notice></View>;
  const sum = (room: string) => rooms.find((r) => r.room === room);
  const g = sum("ekip");
  // Yönetici ↔ personel yazışması ayrı satırda; özel mesaj listesi personel arası (yöneticide: diğer yöneticiler)
  const others = team.filter((m) => m.id !== userId && (role === "yonetici" ? m.role === "yonetici" : m.role !== "yonetici"));
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} style={{ backgroundColor: "#eef2f9" }}>
      <Stack.Screen options={{ title: "Mesajlar" }} />
      {err ? <Notice kind="err">{err}</Notice> : null}
      <Text style={{ fontWeight: "900", color: C.navy800, fontSize: 15, marginBottom: 8 }}>Grup</Text>
      <Row icon="people" title="Tüm ekip" sub={g?.last ? `${g.last.body.replace(/\[arama:[^\]]+\]/, "").trim()} · ${fmtDT(g.last.created_at)}` : `${team.length} kişi · personel ve yöneticiler`} badge={g?.unread}
        onPress={() => router.push({ pathname: "/oda/[room]", params: { room: "ekip", ad: "Tüm ekip" } })} />
      {role === "yonetici"
        ? <Row icon="chatbubbles" title="Personel ve müşteri konuşmaları" sub="Her personelle ayrı yazışma, canlı yardım" badge={direct} onPress={() => router.push("/yonetim/sohbetler")} />
        : <Row icon="shield-checkmark" title="Yönetici" sub="Yönetimle yazışma, sesli ve görüntülü arama" badge={direct} onPress={() => router.push("/sohbet")} />}
      <Text style={{ fontWeight: "900", color: C.navy800, fontSize: 15, marginTop: 14, marginBottom: 8 }}>Özel mesaj</Text>
      {others.length === 0 ? <Muted>{role === "yonetici" ? "Personelle özel yazışma için yukarıdaki \"Personel ve müşteri konuşmaları\" bölümünü kullanın." : "Henüz başka personel yok. Yönetici yeni personel ekleyince burada görünür."}</Muted> : null}
      {others.map((m) => {
        const room = dmRoom(userId, m.id); const s = sum(room);
        return <Row key={m.id} icon="person" title={m.full_name || "İsimsiz"} sub={s?.last ? `${s.last.body.replace(/\[arama:[^\]]+\]/, "").trim()} · ${fmtDT(s.last.created_at)}` : ROLE[m.role] ?? ""} badge={s?.unread}
          onPress={() => router.push({ pathname: "/oda/[room]", params: { room, ad: m.full_name || "Özel mesaj" } })} />;
      })}
    </ScrollView>
  );
}
