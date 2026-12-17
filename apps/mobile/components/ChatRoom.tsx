// Sohbet odası: yazılı mesaj + telefonla arama + görüntülü görüşme bağlantısı
import { useCallback, useEffect, useRef, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from "react-native";
import { Btn, Muted, Notice } from "./ui";
import { useConfirm } from "./confirm";
import { chatMessages, sendChat, watchChat, type ChatMessage } from "@/lib/data";
import { fmtDT } from "@/lib/labels";
import { C } from "@/lib/theme";

/** Görüntülü görüşme odası: her seferinde tahmin edilemez yeni bir oda adı */
function meetingLink() {
  const b = new Uint8Array(9);
  (globalThis.crypto?.getRandomValues ? globalThis.crypto.getRandomValues(b) : b.forEach((_, i) => (b[i] = Math.floor(Math.random() * 256))));
  return `https://meet.jit.si/SafakGrup-${Array.from(b, (x) => x.toString(36).padStart(2, "0")).join("")}`;
}

export function ChatRoom({ staffId, me, phone }: { staffId: string; me: string; phone?: string }) {
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const scroll = useRef<ScrollViewInstance>(null);
  const ask = useConfirm();
  const load = useCallback(() => { chatMessages(staffId, me).then((m) => setMsgs((old) => (old.length === m.length && old.at(-1)?.id === m.at(-1)?.id ? old : m))).catch((e) => setErr(e.message)); }, [staffId, me]);
  useEffect(() => { load(); return watchChat(staffId, load); }, [staffId, load]);
  useEffect(() => { setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60); }, [msgs.length]);

  async function send(body = text, kind: "metin" | "gorusme" = "metin") {
    if (!body.trim()) return;
    try { await sendChat(staffId, me, body, kind); if (kind === "metin") setText(""); load(); } catch (e) { setErr((e as Error).message); }
  }
  async function video() {
    if (!(await ask("Görüntülü görüşme", "Yeni bir görüşme odası açılacak ve bağlantısı karşı tarafa mesajla gönderilecek.", { ok: "Başlat" }))) return;
    const link = meetingLink();
    await send(`📹 Görüntülü görüşmeye katıl: ${link}`, "gorusme");
    Linking.openURL(link);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <View style={{ flexDirection: "row", gap: 8, padding: 10, backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.line }}>
        {phone ? <Btn kind="outline" icon="call" title="Telefonla ara" onPress={() => Linking.openURL(`tel:${phone}`)} style={{ flex: 1 }} /> : null}
        <Btn kind="gold" icon="videocam" title="Görüntülü görüşme" onPress={video} style={{ flex: 1 }} />
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 12, gap: 8 }} style={{ flex: 1, backgroundColor: "#eef2f9" }}>
        {err ? <Notice kind="err">{err}</Notice> : null}
        {msgs.length === 0 && <Muted>Henüz mesaj yok. İlk mesajı siz yazın.</Muted>}
        {msgs.map((m) => {
          const mine = m.sender_id === me;
          const link = m.kind === "gorusme" ? m.body.match(/https:\/\/meet\.jit\.si\/\S+/)?.[0] : undefined;
          return (
            <View key={m.id} style={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "82%", backgroundColor: mine ? C.navy800 : C.white, borderRadius: 16, borderBottomRightRadius: mine ? 4 : 16, borderBottomLeftRadius: mine ? 16 : 4, padding: 10 }}>
              {!mine && m.sender_name ? <Text style={{ color: C.goldDark, fontWeight: "800", fontSize: 12 }}>{m.sender_name}</Text> : null}
              <Text style={{ color: mine ? C.white : C.ink, fontSize: 15 }}>{link ? "📹 Görüntülü görüşme başlatıldı" : m.body}</Text>
              {link ? <Pressable onPress={() => Linking.openURL(link)} style={{ marginTop: 6, backgroundColor: C.gold, borderRadius: 10, padding: 8 }}><Text style={{ fontWeight: "900", color: C.navy800, textAlign: "center" }}>Görüşmeye katıl</Text></Pressable> : null}
              <Text style={{ color: mine ? "#b9c7ea" : C.muted, fontSize: 11, marginTop: 4, textAlign: "right" }}>{fmtDT(m.created_at)}{mine ? (m.read_at ? " · ✓✓ okundu" : " · ✓") : ""}</Text>
            </View>
          );
        })}
      </ScrollView>
      <View style={{ flexDirection: "row", gap: 8, padding: 10, backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line, alignItems: "flex-end" }}>
        <TextInput value={text} onChangeText={setText} placeholder="Mesaj yazın…" placeholderTextColor={C.muted} multiline maxLength={2000} accessibilityLabel="Mesaj"
          style={{ flex: 1, minHeight: 46, maxHeight: 120, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: C.ink }} />
        <Pressable accessibilityRole="button" accessibilityLabel="Gönder" onPress={() => send()} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: text.trim() ? C.gold : C.line, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="send" size={20} color={C.navy800} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
