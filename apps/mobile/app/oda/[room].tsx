// Ekip grubu veya iki kişilik özel mesaj odası
import { Stack, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { ChatRoom } from "@/components/ChatRoom";
import { Notice } from "@/components/ui";
import { useApp } from "@/lib/store";

export default function RoomScreen() {
  const { room, ad } = useLocalSearchParams<{ room: string; ad?: string }>();
  const { userId, profile } = useApp();
  const ok = !!userId && !!room && ["personel", "ekip_sefi", "yonetici"].includes(profile?.role ?? "") && (room === "ekip" || room.split(":").slice(1).includes(userId));
  if (!ok) return <View style={{ padding: 16 }}><Notice kind="err">Bu konuşmaya erişiminiz yok.</Notice></View>;
  return (
    <>
      <Stack.Screen options={{ title: ad || (room === "ekip" ? "Tüm ekip" : "Özel mesaj") }} />
      <ChatRoom room={room} me={userId!} peerName={ad} group={room === "ekip"} />
    </>
  );
}
