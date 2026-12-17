// Klavye açılınca yazılan kutuyu klavyenin üstüne kaydıran kaydırma alanı.
// Ek kütüphane gerektirmez: klavye yüksekliği kadar boşluk ekler ve odaklanan kutuyu görünür yapar.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Dimensions, Keyboard, Platform, ScrollView, TextInput, View, type ScrollViewInstance, type ScrollViewProps } from "react-native";

const Ctx = createContext<(() => void) | null>(null);
/** Field odaklanınca çağırır (klavye zaten açıksa bile kutuyu görünür yapar) */
export const useEnsureVisible = () => useContext(Ctx);

export function KScroll({ children, onScroll, ...p }: ScrollViewProps) {
  const ref = useRef<ScrollViewInstance>(null);
  const y = useRef(0);
  const kbTop = useRef<number | null>(null);
  const [kbH, setKbH] = useState(0);

  const ensure = useCallback(() => {
    setTimeout(() => {
      const input = TextInput.State.currentlyFocusedInput?.() as unknown as { measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void } | null;
      if (!input?.measureInWindow || kbTop.current === null || !ref.current) return;
      input.measureInWindow((_x, iy, _w, h) => {
        const overlap = iy + h + 28 - (kbTop.current ?? Dimensions.get("window").height);
        if (overlap > 0) ref.current?.scrollTo({ y: y.current + overlap, animated: true });
      });
    }, 120);
  }, []);

  useEffect(() => {
    if (Platform.OS === "web") return;
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", (e) => {
      kbTop.current = e.endCoordinates.screenY; setKbH(e.endCoordinates.height); ensure();
    });
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => { kbTop.current = null; setKbH(0); });
    return () => { show.remove(); hide.remove(); };
  }, [ensure]);

  return (
    <Ctx.Provider value={ensure}>
      <ScrollView ref={ref} keyboardShouldPersistTaps="handled" scrollEventThrottle={32} {...p}
        onScroll={(e) => { y.current = e.nativeEvent.contentOffset.y; onScroll?.(e); }}>
        {children}
        <View style={{ height: kbH }} />
      </ScrollView>
    </Ctx.Provider>
  );
}
