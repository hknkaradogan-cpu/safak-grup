// Personel uygulaması: günlük görevler, adres, işe başladım / tamamlandı, fotoğraf, geçmiş, izin
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Alert, Linking, RefreshControl, ScrollView, Text, View } from "react-native";
import { Btn, Card, Chips, Field, H, Muted, Notice } from "@/components/ui";
import { CATEGORY_LABEL, STATUS_LABEL, fmtDay } from "@/lib/labels";
import { useApp } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { C } from "@/lib/theme";

interface T { id: string; code: string; category: string; day: string; status: string; address: string; district: string; city: string; phone: string; note: string | null; time_slots: { label: string } | null; booking_photos: { kind: string }[] }
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });

export default function StaffHome() {
  const { session, profile } = useApp();
  const [tasks, setTasks] = useState<T[]>([]);
  const [tab, setTab] = useState<"bugun" | "yaklasan" | "gecmis" | "izin">("bugun");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string>();
  const [leave, setLeave] = useState({ start: "", end: "", reason: "" });
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    const { data } = await supabase.from("booking_assignments").select("bookings(id, code, category, day, status, address, district, city, phone, note, time_slots(label), booking_photos(kind))").eq("staff_id", session.user.id);
    setTasks(((data ?? []) as unknown as { bookings: T | null }[]).map((x) => x.bookings!).filter(Boolean).sort((a, b) => a.day.localeCompare(b.day)));
    setLoading(false);
  }, [session]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!session || !profile || profile.role === "musteri") return <View style={{ padding: 16 }}><Notice kind="info">Bu bölüm yalnızca personel hesapları içindir.</Notice></View>;

  async function setStatus(id: string, s: "basladi" | "tamamlandi") {
    setBusy(id);
    const { error } = await supabase.rpc("staff_set_status", { p_booking: id, p_status: s });
    setBusy(undefined);
    if (error) Alert.alert("Hata", error.message);
    load();
  }

  async function photo(id: string, kind: "once" | "sonra") {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    const res = perm.granted
      ? await ImagePicker.launchCameraAsync({ quality: 0.6 })
      : await ImagePicker.launchImageLibraryAsync({ quality: 0.6, allowsMultipleSelection: true });
    if (res.canceled) return;
    setBusy(id);
    for (const a of res.assets) {
      const body = await (await fetch(a.uri)).arrayBuffer();
      const path = `${id}/${kind}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const up = await supabase.storage.from("is-fotograflari").upload(path, body, { contentType: a.mimeType ?? "image/jpeg" });
      if (up.error) { Alert.alert("Yükleme hatası", up.error.message); break; }
      await supabase.from("booking_photos").insert({ booking_id: id, staff_id: session!.user.id, kind, storage_path: path });
    }
    setBusy(undefined);
    load();
  }

  async function requestLeave() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(leave.start) || !/^\d{4}-\d{2}-\d{2}$/.test(leave.end)) return setMsg("Tarihleri YYYY-AA-GG biçiminde girin.");
    const { error } = await supabase.from("leave_requests").insert({ start_date: leave.start, end_date: leave.end, reason: leave.reason || null });
    setMsg(error ? error.message : "İzin talebiniz iletildi.");
    if (!error) setLeave({ start: "", end: "", reason: "" });
  }

  const t = today();
  const list = tasks.filter((b) => (tab === "bugun" ? b.day === t && b.status !== "iptal" : tab === "yaklasan" ? b.day > t && b.status !== "iptal" : b.day < t || b.status === "tamamlandi" || b.status === "iptal"));

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>
      <Chips options={[{ code: "bugun", label: "Bugün" }, { code: "yaklasan", label: "Yaklaşan" }, { code: "gecmis", label: "Geçmiş" }, { code: "izin", label: "İzin talebi" }]} value={tab} onChange={setTab} />
      {tab === "izin" ? (
        <Card>
          <H>İzin talebi</H>
          <Field label="Başlangıç (YYYY-AA-GG)" value={leave.start} onChangeText={(v) => setLeave({ ...leave, start: v })} />
          <Field label="Bitiş (YYYY-AA-GG)" value={leave.end} onChangeText={(v) => setLeave({ ...leave, end: v })} />
          <Field label="Açıklama" multiline value={leave.reason} onChangeText={(v) => setLeave({ ...leave, reason: v })} />
          {msg ? <Notice kind="info">{msg}</Notice> : null}
          <Btn title="Talep gönder" onPress={requestLeave} />
        </Card>
      ) : list.length === 0 ? <Muted>Bu bölümde görev yok.</Muted> : list.map((b) => {
        const q = encodeURIComponent(`${b.address}, ${b.district}, ${b.city}`);
        return (
          <Card key={b.id}>
            <Text style={{ fontWeight: "800", color: C.navy800, fontSize: 16 }}>#{b.code} · {CATEGORY_LABEL[b.category]}</Text>
            <Muted>{fmtDay(b.day)} · {b.time_slots?.label} · {STATUS_LABEL[b.status]}</Muted>
            <Text style={{ marginVertical: 8 }}>📍 {b.address}, {b.district}/{b.city}</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Btn kind="outline" title="Harita" onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${q}`)} style={{ flex: 1 }} />
              <Btn kind="outline" title="Ara" onPress={() => Linking.openURL(`tel:${b.phone}`)} style={{ flex: 1 }} />
            </View>
            {b.note ? <Notice kind="info">{b.note}</Notice> : null}
            <View style={{ gap: 8, marginTop: 10 }}>
              {b.status === "onaylandi" && <Btn kind="gold" title="▶ İşe başladım" loading={busy === b.id} onPress={() => setStatus(b.id, "basladi")} />}
              {b.status === "basladi" && <Btn title="✓ İş tamamlandı" loading={busy === b.id} onPress={() => Alert.alert("İş tamamlandı mı?", "", [{ text: "Vazgeç" }, { text: "Evet", onPress: () => setStatus(b.id, "tamamlandi") }])} />}
              {b.status === "beklemede" && <Muted>Yönetici onayı bekleniyor</Muted>}
              {["onaylandi", "basladi", "tamamlandi"].includes(b.status) && (
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Btn kind="outline" title={`📷 Öncesi (${b.booking_photos.filter((p) => p.kind === "once").length})`} onPress={() => photo(b.id, "once")} style={{ flex: 1 }} />
                  <Btn kind="outline" title={`📷 Sonrası (${b.booking_photos.filter((p) => p.kind === "sonra").length})`} onPress={() => photo(b.id, "sonra")} style={{ flex: 1 }} />
                </View>
              )}
            </View>
          </Card>
        );
      })}
    </ScrollView>
  );
}
