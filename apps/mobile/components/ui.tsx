// Ortak arayüz bileşenleri (lacivert / beyaz / altın)
import { useEnsureVisible } from "./KScroll";
import { useRef } from "react";
import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Animated, Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from "react-native";
import { C, R } from "@/lib/theme";

export type IconName = keyof typeof Ionicons.glyphMap;
const native = Platform.OS !== "web";

/** Basınca hafifçe küçülen dokunma alanı */
export function PressScale({ children, onPress, style, disabled, label }: { children: React.ReactNode; onPress?: () => void; style?: ViewStyle | ViewStyle[]; disabled?: boolean; label?: string }) {
  const v = useRef(new Animated.Value(1)).current;
  const to = (n: number) => Animated.spring(v, { toValue: n, useNativeDriver: native, speed: 40, bounciness: 6 }).start();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled} onPressIn={() => to(0.97)} onPressOut={() => to(1)}>
      <Animated.View style={[style as ViewStyle, { transform: [{ scale: v }], opacity: disabled ? 0.5 : 1 }]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Btn({ title, onPress, kind = "navy", disabled, loading, style, icon }: {
  title: string; onPress?: () => void; kind?: "navy" | "gold" | "outline" | "danger"; disabled?: boolean; loading?: boolean; style?: ViewStyle; icon?: IconName;
}) {
  const bg = kind === "gold" ? C.gold : kind === "navy" ? C.navy800 : kind === "danger" ? "#fdecec" : C.white;
  const fg = kind === "navy" ? C.white : kind === "danger" ? C.err : C.navy800;
  return (
    <PressScale onPress={onPress} disabled={disabled || loading} label={title}
      style={[s.btn, { backgroundColor: bg, borderColor: kind === "outline" ? C.line : bg }, kind === "gold" ? s.goldShadow : {}, style ?? {}]}>
      {loading ? <ActivityIndicator color={fg} /> : <>{icon ? <Ionicons name={icon} size={19} color={fg} /> : null}<Text style={[s.btnText, { color: fg }]}>{title}</Text></>}
    </PressScale>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Stepper({ label, value, onChange, min = 0, max = 99, step = 1, suffix = "", error, icon }: {
  label: string; value?: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; suffix?: string; error?: string; icon?: IconName;
}) {
  const v = value ?? 0;
  return (
    <View style={s.stepRow}>
      {icon ? <View style={s.stepIcon}><Ionicons name={icon} size={17} color={C.navy700} /></View> : null}
      <View style={{ flex: 1 }}>
        <Text style={[s.label, error ? { color: C.err } : null]}>{label}</Text>
        {error ? <Text style={s.error}>{error}</Text> : null}
      </View>
      <Pressable accessibilityLabel={`${label} azalt`} style={({ pressed }) => [s.round, pressed && s.roundOn]} onPress={() => onChange(Math.max(min, v - step))}><Ionicons name="remove" size={20} color={C.navy800} /></Pressable>
      <Text style={s.value}>{value === undefined ? "–" : `${v}${suffix}`}</Text>
      <Pressable accessibilityLabel={`${label} artır`} style={({ pressed }) => [s.round, s.roundPlus, pressed && s.roundOn]} onPress={() => onChange(Math.min(max, (value === undefined ? min - step : v) + step))}><Ionicons name="add" size={20} color={C.white} /></Pressable>
    </View>
  );
}

export function Chips<T extends string>({ options, value, onChange, disabled }: { options: { code: T; label: string; icon?: IconName }[]; value?: T; onChange: (v: T) => void; disabled?: (c: T) => boolean }) {
  return (
    <View style={s.chips}>
      {options.map((o) => {
        const on = value === o.code;
        const off = disabled?.(o.code);
        return (
          <Pressable key={o.code} disabled={off} onPress={() => onChange(o.code)} accessibilityRole="button" accessibilityLabel={o.label} accessibilityState={{ selected: on, disabled: off }}
            style={({ pressed }) => [s.chip, on && s.chipOn, off && { opacity: 0.35 }, pressed && !on && { backgroundColor: "#eef3ff" }]}>
            {o.icon ? <Ionicons name={o.icon} size={15} color={on ? C.white : C.navy700} /> : null}
            <Text style={[s.chipText, on && { color: C.white }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({ label, error, ...p }: TextInputProps & { label: string; error?: string }) {
  const ensure = useEnsureVisible();
  return (
    <View style={{ gap: 6, marginBottom: 12 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor="#94a0b8" {...p} onFocus={(e) => { p.onFocus?.(e); ensure?.(); }} style={[s.input, p.multiline && { minHeight: 84, textAlignVertical: "top" }, error ? { borderColor: C.err } : null]} />
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

export function Check({ checked, onToggle, children }: { checked: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <Pressable onPress={onToggle} style={{ flexDirection: "row", gap: 10, alignItems: "flex-start", paddingVertical: 4 }} accessibilityRole="checkbox" accessibilityState={{ checked }}>
      <View style={[s.box, checked && { backgroundColor: C.navy800 }]}>{checked && <Ionicons name="checkmark" size={16} color={C.white} />}</View>
      <Text style={{ flex: 1, color: C.ink, lineHeight: 20 }}>{children}</Text>
    </Pressable>
  );
}

const NOTICE = { warn: [C.warnBg, C.warnInk, "alert-circle"], err: ["#fdecec", "#7f1d1d", "close-circle"], ok: ["#e9f9ef", "#14532d", "checkmark-circle"], info: ["#eef3ff", C.navy800, "information-circle"] } as const;
export function Notice({ kind = "warn", children }: { kind?: keyof typeof NOTICE; children: React.ReactNode }) {
  const [bg, fg, ic] = NOTICE[kind];
  return (
    <View style={[s.notice, { backgroundColor: bg }]}>
      <Ionicons name={ic} size={18} color={fg} style={{ marginTop: 1 }} />
      <Text style={{ color: fg, fontSize: 14, flex: 1, lineHeight: 20 }}>{children}</Text>
    </View>
  );
}

export function Badge({ text, kind = "navy" }: { text: string; kind?: "navy" | "gold" | "ok" | "warn" | "err" }) {
  const m = { navy: ["#eef2fa", C.navy700], gold: ["#fff4d1", "#8a5a00"], ok: ["#dcfce7", "#166534"], warn: ["#fef3c7", "#92400e"], err: ["#fee2e2", "#991b1b"] }[kind];
  return <View style={{ backgroundColor: m[0], borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, alignSelf: "flex-start" }}><Text style={{ color: m[1], fontWeight: "800", fontSize: 12 }}>{text}</Text></View>;
}

export const H = ({ children, icon }: { children: React.ReactNode; icon?: IconName }) => (
  <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6, marginBottom: 10 }}>
    {icon ? <Ionicons name={icon} size={20} color={C.goldDark} /> : null}
    <Text style={s.h}>{children}</Text>
  </View>
);
export const Muted = ({ children }: { children: React.ReactNode }) => <Text style={{ color: C.muted, fontSize: 14, lineHeight: 20 }}>{children}</Text>;

/** Önizleme sürümü şeridi */
export function DemoBanner() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#fff4d1", paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, marginBottom: 12 }}>
      <Ionicons name="flask" size={16} color="#8a5a00" />
      <Text style={{ color: "#8a5a00", fontSize: 13, flex: 1 }}>Önizleme sürümü: örnek fiyatlar, veriler yalnızca bu cihazda.</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  btn: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingVertical: 14, paddingHorizontal: 18, borderRadius: 999, borderWidth: 2, minHeight: 50 },
  goldShadow: { shadowColor: C.gold, shadowOpacity: 0.45, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  btnText: { fontWeight: "800", fontSize: 16 },
  card: { backgroundColor: C.white, borderRadius: R + 4, padding: 16, marginBottom: 14, shadowColor: C.navy900, shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#eef1f7" },
  stepIcon: { width: 30, height: 30, borderRadius: 9, backgroundColor: "#eef3ff", alignItems: "center", justifyContent: "center" },
  label: { fontWeight: "600", fontSize: 15, color: C.ink },
  error: { color: C.err, fontSize: 12, fontWeight: "600", marginTop: 2 },
  round: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: C.line, alignItems: "center", justifyContent: "center", backgroundColor: C.white },
  roundPlus: { backgroundColor: C.navy800, borderColor: C.navy800 },
  roundOn: { transform: [{ scale: 0.92 }] },
  value: { minWidth: 58, textAlign: "center", fontWeight: "800", fontSize: 16, color: C.ink },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 6 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.white },
  chipOn: { backgroundColor: C.navy800, borderColor: C.navy800 },
  chipText: { fontWeight: "700", color: C.ink },
  input: { borderWidth: 1.5, borderColor: C.line, borderRadius: 12, padding: 13, fontSize: 16, backgroundColor: "#fbfcfe", color: C.ink },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: C.navy800, alignItems: "center", justifyContent: "center", backgroundColor: C.white },
  notice: { flexDirection: "row", gap: 8, padding: 12, borderRadius: 12, marginVertical: 8 },
  h: { fontSize: 18, fontWeight: "800", color: C.navy800 },
});
