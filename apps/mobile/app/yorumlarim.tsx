// Yorumlarım: tamamlanan işlere puan ve yorum. Yönetici onayladıktan sonra "Referanslar"da yayınlanır.
import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { KScroll } from "@/components/KScroll";
import { Btn, Card, Field, H, Muted, Notice } from "@/components/ui";
import { addReview, myReviews, type MyReview } from "@/lib/data";
import { CATEGORY_LABEL, fmtDay } from "@/lib/labels";
import { useApp } from "@/lib/store";
import { C } from "@/lib/theme";

function Stars({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  return (
    <View style={{ flexDirection: "row", gap: 4 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} disabled={!onChange} accessibilityRole="button" accessibilityLabel={`${n} yıldız`} onPress={() => onChange?.(n)}>
          <Ionicons name={n <= value ? "star" : "star-outline"} size={onChange ? 32 : 20} color={C.gold} />
        </Pressable>
      ))}
    </View>
  );
}

export default function MyReviews() {
  const { userId, profile } = useApp();
  const [rows, setRows] = useState<MyReview[]>([]);
  const [draft, setDraft] = useState<Record<string, { r: number; t: string }>>({});
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const load = useCallback(() => { if (userId) myReviews(userId).then(setRows).catch(() => {}); }, [userId]);
  useFocusEffect(load);
  if (!userId || profile?.role !== "musteri") return (
    <View style={{ padding: 16 }}><Notice kind="info">Yorum yazmak için müşteri girişi yapın.</Notice><Btn icon="log-in" title="Giriş yap" onPress={() => router.push({ pathname: "/giris", params: { tur: "musteri" } })} /></View>
  );
  return (
    <KScroll contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {rows.length === 0 && <Card><H icon="chatbubble-ellipses">Henüz tamamlanan işiniz yok</H><Muted>İşiniz tamamlanınca buradan puan ve yorum yazabilirsiniz.</Muted></Card>}
      {rows.map(({ booking: b, review }) => {
        const d = draft[b.id] ?? { r: 5, t: "" };
        return (
          <Card key={b.id}>
            <Text style={{ fontWeight: "900", color: C.navy800 }}>#{b.code} · {CATEGORY_LABEL[b.category]}</Text>
            <Muted>{fmtDay(b.day)} · {b.slot_label}</Muted>
            {review ? (
              <View style={{ marginTop: 8, gap: 4 }}>
                <Stars value={review.rating} />
                {review.comment ? <Text style={{ color: C.ink }}>“{review.comment}”</Text> : null}
                <Muted>{review.approved ? "✓ Yayında (Referanslar)" : "Yönetici onayı bekliyor"}</Muted>
              </View>
            ) : (
              <View style={{ marginTop: 8 }}>
                <Stars value={d.r} onChange={(r) => setDraft({ ...draft, [b.id]: { ...d, r } })} />
                <Field label="Yorumunuz (isteğe bağlı)" multiline value={d.t} onChangeText={(t) => setDraft({ ...draft, [b.id]: { ...d, t } })} />
                <Btn kind="gold" icon="send" title="Yorumu gönder" onPress={async () => {
                  setMsg(null);
                  try { await addReview(userId, b.id, d.r, d.t, (profile.full_name ?? "Müşteri").split(" ").map((x, i) => (i ? `${x[0]}.` : x)).join(" ")); setMsg({ kind: "ok", text: "Teşekkürler! Yorumunuz onaylanınca yayınlanacak." }); load(); }
                  catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
                }} />
              </View>
            )}
          </Card>
        );
      })}
    </KScroll>
  );
}
