// Açılış ekranı: lacivert-altın kurumsal görsel + gerçek (dönen) yükleme göstergesi.
// Fiyatlar ve ayarlar yüklenince kendiliğinden kapanır (en az 1,2 sn, en çok 4 sn).
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, ImageBackground, StyleSheet, Text, View } from "react-native";
import { useApp } from "@/lib/store";

const BG = require("../assets/images/splash-bg.jpg"); // eslint-disable-line @typescript-eslint/no-require-imports
const MIN_MS = 1200, MAX_MS = 4000;

export function Splash() {
  const { config, configError } = useApp();
  const [gone, setGone] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const start = useRef(Date.now());
  const spin = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    const t = setTimeout(() => setTimeUp(true), MAX_MS);
    return () => { loop.stop(); clearTimeout(t); };
  }, [spin]);

  const ready = Boolean(config || configError) || timeUp;
  useEffect(() => {
    if (!ready) return;
    const wait = Math.max(0, MIN_MS - (Date.now() - start.current));
    const t = setTimeout(() => Animated.timing(fade, { toValue: 0, duration: 450, useNativeDriver: true }).start(() => setGone(true)), wait);
    return () => clearTimeout(t);
  }, [ready, fade]);

  if (gone) return null;
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  return (
    <Animated.View pointerEvents={ready ? "none" : "auto"} style={[StyleSheet.absoluteFill, { opacity: fade, zIndex: 999, backgroundColor: "#071b47" }]} accessibilityLabel="May Şafak Grup yükleniyor">
      <ImageBackground source={BG} resizeMode="cover" style={{ width: "100%", height: "100%" }} imageStyle={{ width: "100%", height: "100%" }}>
        <View style={{ position: "absolute", top: "69.6%", left: 0, right: 0, alignItems: "center", marginTop: -30 }}>
          <Animated.View style={{ width: 60, height: 60, borderRadius: 30, borderWidth: 5, borderColor: "rgba(245,183,10,0.18)", borderTopColor: "#f5c542", borderRightColor: "#d9a10a", transform: [{ rotate }] }} />
          <Text style={{ color: "rgba(255,255,255,0.7)", marginTop: 14, fontSize: 13, letterSpacing: 1 }}>{ready ? "Hazır" : "Yükleniyor…"}</Text>
        </View>
      </ImageBackground>
    </Animated.View>
  );
}
