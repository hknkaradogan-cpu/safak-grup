// Animasyonlar: yumuşak giriş, sayarak yükselen fiyat, kutlama, parıltı
import { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Platform, Text, View, type TextStyle, type ViewStyle } from "react-native";
import { C } from "@/lib/theme";

const native = Platform.OS !== "web";

function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled?.().then(setR).catch(() => {}); }, []);
  return r;
}

/** Aşağıdan kayarak beliren kutu */
export function FadeIn({ children, delay = 0, style, from = 18 }: { children: React.ReactNode; delay?: number; style?: ViewStyle; from?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  const reduce = useReducedMotion();
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: reduce ? 0 : 480, delay: reduce ? 0 : delay, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, [v, delay, reduce]);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] }]}>{children}</Animated.View>;
}

/** Sayarak yükselen tutar (ör. 0 → 3.150 TL) */
export function CountUp({ value, style, suffix = " TL", duration = 900 }: { value: number; style?: TextStyle; suffix?: string; duration?: number }) {
  const [shown, setShown] = useState(value);
  const prev = useRef(0);
  useEffect(() => {
    const from = prev.current, to = value, t0 = Date.now();
    let raf: ReturnType<typeof requestAnimationFrame>;
    const tick = () => {
      const p = Math.min(1, (Date.now() - t0) / duration);
      const e = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(from + (to - from) * e));
      if (p < 1) raf = requestAnimationFrame(tick); else prev.current = to;
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <Text style={style} accessibilityLabel={`${value.toLocaleString("tr-TR")}${suffix}`}>{shown.toLocaleString("tr-TR")}{suffix}</Text>;
}

/** Konfeti: "Fiyatınız Hazır" anında bir kez yağar */
export function Confetti({ run, count = 28 }: { run: boolean; count?: number }) {
  const parts = useMemo(() => Array.from({ length: count }, (_, i) => ({
    x: Math.random() * 100, delay: Math.random() * 300, size: 6 + Math.random() * 7, rot: Math.random() * 360,
    color: [C.gold, C.navy700, "#3b82f6", "#16a34a", "#ffffff"][i % 5], drift: (Math.random() - 0.5) * 80,
  })), [count]);
  const v = useRef(new Animated.Value(0)).current;
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!run || reduce) return;
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: native }).start();
  }, [run, v, reduce]);
  if (!run || reduce) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, height: 320, overflow: "hidden" }}>
      {parts.map((p, i) => (
        <Animated.View key={i} style={{
          position: "absolute", left: `${p.x}%`, top: -20, width: p.size, height: p.size * 1.6, borderRadius: 2, backgroundColor: p.color,
          opacity: v.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
          transform: [
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, 300 + p.delay / 2] }) },
            { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] }) },
            { rotate: v.interpolate({ inputRange: [0, 1], outputRange: [`${p.rot}deg`, `${p.rot + 540}deg`] }) },
          ],
        }} />
      ))}
    </View>
  );
}

/** Yanıp sönen altın parıltı (ana sayfa arka planı) */
export function Twinkle({ x, y, size = 18, delay = 0 }: { x: number | `${number}%`; y: number | `${number}%`; size?: number; delay?: number }) {
  const v = useRef(new Animated.Value(0.2)).current;
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
      Animated.timing(v, { toValue: 0.2, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [v, delay, reduce]);
  return (
    <Animated.Text pointerEvents="none" style={{ position: "absolute", left: x, top: y, fontSize: size, color: C.gold, opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0.2, 1], outputRange: [0.7, 1.15] }) }] }}>✦</Animated.Text>
  );
}
