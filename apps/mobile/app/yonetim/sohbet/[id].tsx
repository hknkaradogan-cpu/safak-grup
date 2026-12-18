// Yönetici: bir personelle sohbet
import { Stack, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { ChatRoom } from "@/components/ChatRoom";
import { Notice } from "@/components/ui";
import { useApp } from "@/lib/store";

export default function AdminChat() {
  const { id, ad, tel } = useLocalSearchParams<{ id: string; ad?: string; tel?: string }>();
  const { profile, userId } = useApp();
  if (profile?.role !== "yonetici" || !userId) return <View style={{ padding: 16 }}><Notice kind="err">Bu bölüm yalnızca yönetici hesabı içindir.</Notice></View>;
  return (
    <>
      <Stack.Screen options={{ title: ad || "Sohbet" }} />
      <ChatRoom staffId={id} me={userId} phone={tel} peerName={ad} />
    </>
  );
}
