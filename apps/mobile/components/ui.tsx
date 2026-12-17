// Ortak arayüz bileşenleri (lacivert / beyaz / altın)
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from "react-native";
import { C, R } from "@/lib/theme";

export function Btn({ title, onPress, kind = "navy", disabled, loading, style, icon }: {
  title: string; onPress?: () => void; kind?: "navy" | "gold" | "outline"; disabled?: boolean; loading?: boolean; style?: ViewStyle; icon?: React.ReactNode;
}) {
  const bg = kind === "gold" ? C.gold : kind === "navy" ? C.navy800 : C.white;
  const fg = kind === "navy" ? C.white : C.navy800;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled || loading}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, borderColor: kind === "outline" ? C.line : bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : <>{icon}<Text style={[s.btnText, { color: fg }]}>{title}</Text></>}
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Stepper({ label, value, onChange, min = 0, max = 99, step = 1, suffix = "", error }: {
  label: string; value?: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; suffix?: string; error?: string;
}) {
  const v = value ?? 0;
  return (
    <View style={s.stepRow}>
      <View style={{ flex: 1 }}>
        <Text style={[s.label, error ? { color: C.err } : null]}>{label}</Text>
        {error ? <Text style={s.error}>{error}</Text> : null}
      </View>
      <Pressable accessibilityLabel={`${label} azalt`} style={s.round} onPress={() => onChange(Math.max(min, v - step))}><Text style={s.roundText}>−</Text></Pressable>
      <Text style={s.value}>{value === undefined ? "–" : `${v}${suffix}`}</Text>
      <Pressable accessibilityLabel={`${label} artır`} style={s.round} onPress={() => onChange(Math.min(max, (value === undefined ? min - step : v) + step))}><Text style={s.roundText}>+</Text></Pressable>
    </View>
  );
}

export function Chips<T extends string>({ options, value, onChange, disabled }: { options: { code: T; label: string }[]; value?: T; onChange: (v: T) => void; disabled?: (c: T) => boolean }) {
  return (
    <View style={s.chips}>
      {options.map((o) => {
        const on = value === o.code;
        const off = disabled?.(o.code);
        return (
          <Pressable key={o.code} disabled={off} onPress={() => onChange(o.code)} accessibilityState={{ selected: on, disabled: off }}
            style={[s.chip, on && { backgroundColor: C.navy800, borderColor: C.navy800 }, off && { opacity: 0.35 }]}>
            <Text style={[s.chipText, on && { color: C.white }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({ label, error, ...p }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={{ gap: 6, marginBottom: 12 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor={C.muted} {...p} style={[s.input, p.multiline && { minHeight: 80, textAlignVertical: "top" }, error ? { borderColor: C.err } : null]} />
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

export function Notice({ kind = "warn", children }: { kind?: "warn" | "err" | "ok" | "info"; children: React.ReactNode }) {
  const map = { warn: [C.warnBg, C.warnInk], err: ["#fdecec", "#7f1d1d"], ok: ["#e9f9ef", "#14532d"], info: ["#eef3ff", C.navy800] } as const;
  return <View style={[s.notice, { backgroundColor: map[kind][0] }]}><Text style={{ color: map[kind][1], fontSize: 14 }}>{children}</Text></View>;
}

export const H = ({ children }: { children: React.ReactNode }) => <Text style={s.h}>{children}</Text>;
export const Muted = ({ children }: { children: React.ReactNode }) => <Text style={{ color: C.muted, fontSize: 14 }}>{children}</Text>;

export const s = StyleSheet.create({
  btn: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingVertical: 14, paddingHorizontal: 18, borderRadius: 999, borderWidth: 2 },
  btnText: { fontWeight: "800", fontSize: 16 },
  card: { backgroundColor: C.white, borderRadius: R, padding: 16, borderWidth: 1, borderColor: C.line, marginBottom: 12 },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  label: { fontWeight: "600", fontSize: 15, color: C.ink },
  error: { color: C.err, fontSize: 12, fontWeight: "600" },
  round: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: C.line, alignItems: "center", justifyContent: "center", backgroundColor: C.white },
  roundText: { fontSize: 20, fontWeight: "800", color: C.navy800 },
  value: { minWidth: 56, textAlign: "center", fontWeight: "800", fontSize: 15, color: C.ink },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 6 },
  chip: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.white },
  chipText: { fontWeight: "700", color: C.ink },
  input: { borderWidth: 1.5, borderColor: C.line, borderRadius: 10, padding: 12, fontSize: 16, backgroundColor: C.white, color: C.ink },
  notice: { padding: 12, borderRadius: 10, marginVertical: 8 },
  h: { fontSize: 18, fontWeight: "800", color: C.navy800, marginTop: 8, marginBottom: 8 },
});
