// Personel: yönetici ile sohbet
import { Stack } from "expo-router";
import { View } from "react-native";
import { ChatRoom } from "@/components/ChatRoom";
import { Notice } from "@/components/ui";
import { useApp } from "@/lib/store";

export default function StaffChat() {
  const { profile, userId, config } = useApp();
  if (!userId || (profile?.role !== "personel" && profile?.role !== "ekip_sefi")) return <View style={{ padding: 16 }}><Notice kind="err">Sohbet personel hesapları içindir.</Notice></View>;
  return (
    <>
      <Stack.Screen options={{ title: "Yönetici ile sohbet" }} />
      <ChatRoom staffId={userId} me={userId} phone={config?.company.phones?.[0]} peerName="Yönetici" />
    </>
  );
}
