// Bildirimler: yeni randevu, atanan iş, durum değişiklikleri, mesajlar
import { useCallback, useState } from "react";
import { router, useFocusEffect, type Href } from "expo-router";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Btn, Card, H, Muted, Notice } from "@/components/ui";
import { fmtDT } from "@/lib/labels";
import { listNotices, markAllRead, setupNotifications, type AppNotice } from "@/lib/notify";
import { useApp } from "@/lib/store";
import { C } from "@/lib/theme";

export default function Notices() {
  const { userId } = useApp();
  const [list, setList] = useState<AppNotice[]>([]);
  const [perm, setPerm] = useState<boolean | null>(null);
  useFocusEffect(useCallback(() => {
    if (!userId) return;
    listNotices(userId).then((l) => { setList(l); markAllRead(userId); });
    setupNotifications().then(setPerm);
  }, [userId]));
  if (!userId) return <View style={{ padding: 16 }}><Notice kind="info">Bildirimleri görmek için giriş yapın.</Notice><Btn icon="log-in" title="Giriş yap" onPress={() => router.push("/giris")} /></View>;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {perm === false && Platform.OS !== "web" && <Notice kind="warn">Telefon bildirimleri kapalı. Telefonun Ayarlar → Uygulamalar → May Şafak Grup → Bildirimler bölümünden açabilirsiniz.</Notice>}
      {list.length === 0 && <Card><H icon="notifications">Henüz bildirim yok</H><Muted>Randevu, görev ve mesaj bildirimleri burada görünür.</Muted></Card>}
      {list.map((n) => (
        <Pressable key={n.id} onPress={() => n.link && router.push(n.link as Href)} style={{ flexDirection: "row", gap: 12, backgroundColor: n.read ? C.white : "#fff8e1", borderRadius: 16, padding: 14, marginBottom: 10 }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.navy800, alignItems: "center", justifyContent: "center" }}><Ionicons name="notifications" size={20} color={C.gold} /></View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: "900", color: C.navy800 }}>{n.title}</Text>
            <Text style={{ color: C.ink }}>{n.body}</Text>
            <Muted>{fmtDT(n.at)}</Muted>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}
