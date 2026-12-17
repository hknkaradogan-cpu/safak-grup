// Her platformda çalışan onay / bilgi penceresi (tarayıcıda Alert çalışmadığı için)
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { C } from "@/lib/theme";

interface Opts { ok?: string; cancel?: string | null; destructive?: boolean }
type Ask = (title: string, message?: string, o?: Opts) => Promise<boolean>;
const Ctx = createContext<Ask>(async () => true);
export const useConfirm = () => useContext(Ctx);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [st, setSt] = useState<{ title: string; message?: string; o: Opts } | null>(null);
  const res = useRef<(v: boolean) => void>(() => {});
  const ask = useCallback<Ask>((title, message, o = {}) => new Promise((r) => { res.current = r; setSt({ title, message, o }); }), []);
  const close = (v: boolean) => { setSt(null); res.current(v); };
  return (
    <Ctx.Provider value={ask}>
      {children}
      <Modal transparent visible={!!st} animationType="fade" onRequestClose={() => close(false)}>
        <View style={{ flex: 1, backgroundColor: "rgba(6,26,58,0.55)", alignItems: "center", justifyContent: "center", padding: 28 }}>
          <View style={{ backgroundColor: C.white, borderRadius: 20, padding: 20, width: "100%", maxWidth: 380, gap: 10 }}>
            <Text style={{ fontSize: 18, fontWeight: "900", color: C.navy800 }}>{st?.title}</Text>
            {st?.message ? <Text style={{ color: C.muted, fontSize: 15, lineHeight: 21 }}>{st.message}</Text> : null}
            <View style={{ flexDirection: "row", gap: 10, marginTop: 8 }}>
              {st?.o.cancel !== null && (
                <Pressable accessibilityRole="button" onPress={() => close(false)} style={{ flex: 1, padding: 13, borderRadius: 999, borderWidth: 2, borderColor: C.line, alignItems: "center" }}>
                  <Text style={{ fontWeight: "800", color: C.navy800 }}>{st?.o.cancel ?? "Vazgeç"}</Text>
                </Pressable>
              )}
              <Pressable accessibilityRole="button" onPress={() => close(true)} style={{ flex: 1, padding: 13, borderRadius: 999, backgroundColor: st?.o.destructive ? C.err : C.navy800, alignItems: "center" }}>
                <Text style={{ fontWeight: "800", color: C.white }}>{st?.o.ok ?? "Tamam"}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </Ctx.Provider>
  );
}
