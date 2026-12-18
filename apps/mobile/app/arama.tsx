// Uygulama içi sesli / görüntülü arama ekranı. Başka uygulamaya yönlendirmez.
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { CallFrame, type CallFrameHandle } from "@/components/CallFrame";
import { Btn } from "@/components/ui";
import { callsAvailable, iceServers, openSignal, type Signal } from "@/lib/signal";
import { C } from "@/lib/theme";

export default function CallScreen() {
  const { id, tur, ad, arayan } = useLocalSearchParams<{ id: string; tur?: string; ad?: string; arayan?: string }>();
  const mode = tur === "video" ? "video" : "ses";
  const frame = useRef<CallFrameHandle>(null);
  const sig = useRef<Signal | null>(null);
  const [ended, setEnded] = useState(false);
  const ok = !!id && /^[a-z0-9]{8,32}$/.test(id) && callsAvailable();

  useEffect(() => () => { frame.current?.post({ t: "hangup" }); sig.current?.close(); }, []);

  function onMessage(m: Record<string, any>) { // eslint-disable-line @typescript-eslint/no-explicit-any
    if (m.t === "ready") {
      sig.current?.close();
      sig.current = openSignal(id!, (d) => frame.current?.post({ t: "sig", d }));
      frame.current?.post({ t: "start", mode, name: ad || "Görüşme", caller: arayan === "1", ice: iceServers() });
    } else if (m.t === "sig") sig.current?.send(m.d);
    else if (m.t === "end") { setEnded(true); setTimeout(() => (router.canGoBack() ? router.back() : router.replace("/")), 1500); }
  }

  if (!ok) return (
    <View style={{ flex: 1, padding: 20, justifyContent: "center", backgroundColor: C.navy900 }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Text style={{ color: C.white, fontSize: 18, fontWeight: "800", textAlign: "center" }}>Arama başlatılamadı</Text>
      <Text style={{ color: "#c9d6f2", textAlign: "center", marginTop: 8 }}>
        {id ? "Bu önizleme sürümünde veriler yalnız bu cihazda tutulduğu için telefonlar arası arama yapılamaz. Sunucu bağlandığında arama çalışır." : "Geçersiz arama bağlantısı."}
      </Text>
      <Btn kind="gold" title="Geri dön" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={{ marginTop: 18 }} />
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: C.navy900 }}>
      <Stack.Screen options={{ headerShown: false }} />
      <CallFrame ref={frame} onMessage={onMessage} />
      {ended ? null : null}
    </View>
  );
}
