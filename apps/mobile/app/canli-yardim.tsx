// Canlı yardım: müşteri temsilcisiyle (yönetici) yazışma, telefon ve WhatsApp
import { router, Stack } from "expo-router";
import { Linking, View } from "react-native";
import { ChatRoom } from "@/components/ChatRoom";
import { Btn, Card, H, Muted } from "@/components/ui";
import { phoneLabel } from "@/lib/api";
import { useApp } from "@/lib/store";

export default function LiveHelp() {
  const { userId, profile, config } = useApp();
  const c = config?.company;
  if (!userId || profile?.role !== "musteri") return (
    <View style={{ padding: 16 }}>
      <Card>
        <H icon="headset">Canlı yardım</H>
        <Muted>Yazışarak destek almak için müşteri girişi yapın. Hemen ulaşmak isterseniz arayabilirsiniz.</Muted>
        {c?.phones.map((p, i) => <Btn key={p} kind="gold" icon="call" title={phoneLabel(c, i)} onPress={() => Linking.openURL(`tel:${p}`)} style={{ marginTop: 8 }} />)}
        {c?.whatsapp ? <Btn kind="outline" icon="logo-whatsapp" title="WhatsApp ile yazın" onPress={() => Linking.openURL(`https://wa.me/${c.whatsapp.replace(/\D/g, "")}`)} style={{ marginTop: 8 }} /> : null}
        <Btn icon="log-in" title="Giriş yap" onPress={() => router.push({ pathname: "/giris", params: { tur: "musteri" } })} style={{ marginTop: 8 }} />
      </Card>
    </View>
  );
  return (
    <>
      <Stack.Screen options={{ title: "Canlı Yardım" }} />
      <ChatRoom staffId={userId} me={userId} phone={c?.phones?.[0]} peerName="Müşteri temsilcisi" />
    </>
  );
}
