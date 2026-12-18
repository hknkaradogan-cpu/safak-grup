// Sohbet odası: yazılı mesaj + uygulama içi sesli/görüntülü arama + telefonla arama.
// İki tür konuşma: yönetici ↔ personel / canlı yardım (staffId) ve ekip grubu / personel arası özel mesaj (room).
import { useCallback, useEffect, useRef, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Keyboard, Linking, Platform, Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Muted, Notice } from "./ui";
import { useConfirm } from "./confirm";
import { chatMessages, roomMessages, sendChat, sendRoom, watchChat, watchRoom, type ChatMessage } from "@/lib/data";
import { fmtDT } from "@/lib/labels";
import { callBody, newCallId, parseCall } from "@/lib/signal";
import { C } from "@/lib/theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

function Pill({ icon, title, onPress, gold }: { icon: IconName; title: string; onPress: () => void; gold?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress}
      style={({ pressed }) => ({ flex: 1, minHeight: 42, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", borderRadius: 21, paddingHorizontal: 8,
        backgroundColor: gold ? C.gold : C.white, borderWidth: gold ? 0 : 1, borderColor: C.line, opacity: pressed ? 0.75 : 1 })}>
      <Ionicons name={icon} size={18} color={C.navy800} />
      <Text numberOfLines={1} style={{ color: C.navy800, fontWeight: "800", fontSize: 14 }}>{title}</Text>
    </Pressable>
  );
}

export function ChatRoom({ staffId, room, me, phone, peerName, group }: { staffId?: string; room?: string; me: string; phone?: string; peerName?: string; group?: boolean }) {
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [kbPad, setKbPad] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);
  const root = useRef<{ measureInWindow(cb: (x: number, y: number, w: number, h: number) => void): void } | null>(null);
  const insets = useSafeAreaInsets();
  const ask = useConfirm();
  const key = room ?? staffId ?? "";

  const load = useCallback(() => {
    const p = room ? roomMessages(room, me) : chatMessages(staffId!, me);
    p.then((m) => setMsgs((old) => (old.length === m.length && old.at(-1)?.id === m.at(-1)?.id ? old : m))).catch((e) => setErr(e.message));
  }, [room, staffId, me]);
  useEffect(() => { load(); return room ? watchRoom(room, load) : watchChat(staffId!, load); }, [room, staffId, load]);
  useEffect(() => { setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60); }, [msgs.length, kbPad]);

  // Klavye açılınca yazı kutusu klavyenin hemen üstünde kalsın (Android kenardan kenara ekranda da)
  useEffect(() => {
    if (Platform.OS === "web") return;
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", (e) => {
      const top = e.endCoordinates.screenY;
      root.current?.measureInWindow((_x, y, _w, h) => setKbPad(Math.max(0, y + h - top)));
    });
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setKbPad(0));
    return () => { show.remove(); hide.remove(); };
  }, []);

  async function send(body = text, kind: "metin" | "gorusme" = "metin") {
    if (!body.trim()) return;
    try {
      if (room) await sendRoom(room, me, body, kind); else await sendChat(staffId!, me, body, kind);
      if (kind === "metin") setText("");
      load();
    } catch (e) { setErr((e as Error).message); }
  }
  function join(id: string, mode: "ses" | "video", caller = false) {
    router.push({ pathname: "/arama", params: { id, tur: mode, ad: peerName ?? "Görüşme", ...(caller ? { arayan: "1" } : {}) } });
  }
  async function call(mode: "ses" | "video") {
    if (!(await ask(mode === "ses" ? "Sesli arama" : "Görüntülü arama", `${peerName ?? "Karşı taraf"} uygulama içinden aranacak. Karşı taraf mesajdaki "Cevapla" düğmesiyle katılır.`, { ok: "Ara" }))) return;
    const id = newCallId();
    await send(callBody(id, mode), "gorusme");
    join(id, mode, true);
  }

  // Son 60 saniyede karşı taraftan gelen arama: üstte "Cevapla" şeridi
  const lastCall = [...msgs].reverse().find((m) => m.kind === "gorusme" && parseCall(m.body));
  const incoming = lastCall && lastCall.sender_id !== me && Date.now() - Date.parse(lastCall.created_at) < 60_000 ? { m: lastCall, c: parseCall(lastCall.body)! } : null;

  return (
    <View ref={root as never} style={{ flex: 1, backgroundColor: "#eef2f9" }} key={key}>
      {!group ? (
        <View style={{ flexDirection: "row", gap: 8, padding: 10, backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.line }}>
          <Pill gold icon="call" title="Sesli ara" onPress={() => call("ses")} />
          <Pill gold icon="videocam" title="Görüntülü ara" onPress={() => call("video")} />
          {phone ? <Pill icon="keypad" title="Telefon" onPress={() => Linking.openURL(`tel:${phone}`)} /> : null}
        </View>
      ) : null}
      {incoming ? (
        <Pressable onPress={() => join(incoming.c.id, incoming.c.mode)} accessibilityRole="button" accessibilityLabel="Aramayı cevapla"
          style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 12, backgroundColor: "#1f9d55" }}>
          <Ionicons name={incoming.c.mode === "ses" ? "call" : "videocam"} size={22} color={C.white} />
          <Text style={{ flex: 1, color: C.white, fontWeight: "800" }}>{incoming.m.sender_name || peerName || "Karşı taraf"} sizi arıyor</Text>
          <Text style={{ color: C.white, fontWeight: "900", backgroundColor: "rgba(0,0,0,.18)", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 }}>Cevapla</Text>
        </Pressable>
      ) : null}
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 12, gap: 8 }} style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
        {err ? <Notice kind="err">{err}</Notice> : null}
        {msgs.length === 0 && <Muted>Henüz mesaj yok. İlk mesajı siz yazın.</Muted>}
        {msgs.map((m) => {
          const mine = m.sender_id === me;
          const c = m.kind === "gorusme" ? parseCall(m.body) : null;
          const jitsi = m.kind === "gorusme" && !c ? m.body.match(/https:\/\/meet\.jit\.si\/\S+/)?.[0] : undefined;
          const fresh = Date.now() - Date.parse(m.created_at) < 2 * 3600_000;
          return (
            <View key={m.id} style={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "82%", backgroundColor: mine ? C.navy800 : C.white, borderRadius: 16, borderBottomRightRadius: mine ? 4 : 16, borderBottomLeftRadius: mine ? 16 : 4, padding: 10 }}>
              {!mine && m.sender_name ? <Text style={{ color: C.goldDark, fontWeight: "800", fontSize: 12 }}>{m.sender_name}</Text> : null}
              <Text style={{ color: mine ? C.white : C.ink, fontSize: 15 }}>
                {c ? `${c.mode === "ses" ? "📞 Sesli arama" : "📹 Görüntülü arama"}${mine ? " başlattınız" : ""}` : jitsi ? "📹 Görüntülü görüşme (eski bağlantı)" : m.body}
              </Text>
              {c && fresh ? (
                <Pressable onPress={() => join(c.id, c.mode)} style={{ marginTop: 6, backgroundColor: C.gold, borderRadius: 10, padding: 8 }}>
                  <Text style={{ fontWeight: "900", color: C.navy800, textAlign: "center" }}>{mine ? "Aramaya dön" : "Cevapla / katıl"}</Text>
                </Pressable>
              ) : null}
              {jitsi ? <Pressable onPress={() => Linking.openURL(jitsi)} style={{ marginTop: 6, backgroundColor: C.gold, borderRadius: 10, padding: 8 }}><Text style={{ fontWeight: "900", color: C.navy800, textAlign: "center" }}>Bağlantıyı aç</Text></Pressable> : null}
              <Text style={{ color: mine ? "#b9c7ea" : C.muted, fontSize: 11, marginTop: 4, textAlign: "right" }}>{fmtDT(m.created_at)}{mine && !room ? (m.read_at ? " · ✓✓ okundu" : " · ✓") : ""}</Text>
            </View>
          );
        })}
      </ScrollView>
      <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 8 + (kbPad > 0 ? kbPad : insets.bottom), backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line, alignItems: "flex-end" }}>
        <TextInput value={text} onChangeText={setText} placeholder="Mesaj yazın…" placeholderTextColor={C.muted} multiline maxLength={2000} accessibilityLabel="Mesaj"
          style={{ flex: 1, minHeight: 46, maxHeight: 120, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: C.ink }} />
        <Pressable accessibilityRole="button" accessibilityLabel="Gönder" onPress={() => send()} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: text.trim() ? C.gold : C.line, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="send" size={20} color={C.navy800} />
        </Pressable>
      </View>
    </View>
  );
}
