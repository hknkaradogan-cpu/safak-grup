// Personel uygulaması: günlük görevler, adres, işe başladım / tamamlandı, fotoğraf, geçmiş, izin
import { BrandBar } from "@/components/BrandBar";
import { KScroll } from "@/components/KScroll";
import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Linking, Platform, RefreshControl, Text, View } from "react-native";
import { FadeIn } from "@/components/fx";
import { Badge, Btn, Card, Chips, DemoBanner, Field, H, Muted, Notice } from "@/components/ui";
import { addJobPhoto, myLeaves, requestLeave, staffSetStatus, staffTasks, type BookingView, chatUnread } from "@/lib/data";
import { CATEGORY_LABEL, STATUS_LABEL, fmtDay } from "@/lib/labels";
import { useApp } from "@/lib/store";
import { useConfirm } from "@/components/confirm";
import { DEMO } from "@/lib/supabase";
import { C } from "@/lib/theme";

const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });

export default function StaffHome() {
  const { userId, profile } = useApp();
  const ask = useConfirm();
  const [tasks, setTasks] = useState<BookingView[]>([]);
  const [tab, setTab] = useState<"bugun" | "yaklasan" | "gecmis" | "izin">(DEMO ? "yaklasan" : "bugun");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string>();
  const [leave, setLeave] = useState({ start: "", end: "", reason: "" });
  const [leaves, setLeaves] = useState<{ id: string | number; start_date: string; end_date: string; status: string }[]>([]);
  const [msg, setMsg] = useState("");
  const [unread, setUnread] = useState(0);
  useFocusEffect(useCallback(() => { if (userId) chatUnread(userId, false).then(setUnread).catch(() => {}); }, [userId]));

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try { setTasks(await staffTasks(userId)); setLeaves(await myLeaves(userId)); } catch (e) { setMsg((e as Error).message); }
    setLoading(false);
  }, [userId]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!userId || !profile || profile.role === "musteri") return <View style={{ padding: 16 }}><Notice kind="info">Bu bölüm yalnızca personel hesapları içindir.</Notice></View>;

  async function setStatus(id: string, st: "basladi" | "tamamlandi") {
    setBusy(id);
    try { await staffSetStatus(id, st); } catch (e) { await ask("Hata", (e as Error).message, { cancel: null }); }
    setBusy(undefined);
    load();
  }

  async function photo(id: string, area: string, kind: "once" | "sonra") {
    let res: ImagePicker.ImagePickerResult;
    if (Platform.OS === "web") res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.6 });
    else {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      res = perm.granted ? await ImagePicker.launchCameraAsync({ quality: 0.6 }) : await ImagePicker.launchImageLibraryAsync({ quality: 0.6, mediaTypes: ["images"] });
    }
    if (res.canceled) return;
    setBusy(id);
    try { for (const a of res.assets) await addJobPhoto(id, userId!, area, kind, a); } catch (e) { await ask("Yükleme hatası", (e as Error).message, { cancel: null }); }
    setBusy(undefined);
    load();
  }

  async function sendLeave() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(leave.start) || !/^\d{4}-\d{2}-\d{2}$/.test(leave.end)) return setMsg("Tarihleri YYYY-AA-GG biçiminde girin.");
    try { await requestLeave(leave.start, leave.end, leave.reason || null); setMsg("İzin talebiniz iletildi."); setLeave({ start: "", end: "", reason: "" }); load(); }
    catch (e) { setMsg((e as Error).message); }
  }

  const t = today();
  const list = tasks.filter((b) => (tab === "bugun" ? b.day === t && b.status !== "iptal" : tab === "yaklasan" ? b.day >= t && !["tamamlandi", "iptal"].includes(b.status) : b.day < t || ["tamamlandi", "iptal"].includes(b.status)));

  return (
    <KScroll contentContainerStyle={{ padding: 16, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>
      <BrandBar sub="Personel Paneli" />
      {DEMO && <DemoBanner />}
      <Btn kind="outline" icon="notifications" title="Bildirimler" onPress={() => router.push("/bildirimler")} style={{ marginBottom: 10 }} />
      <Btn kind="gold" icon="chatbubbles" title={unread ? `Yönetici ile sohbet (${unread} yeni)` : "Yönetici ile sohbet"} onPress={() => router.push("/sohbet")} style={{ marginBottom: 10 }} />
      <Btn kind="outline" icon="shield-checkmark" title="Sigorta bilgilerim (SGK girişi için)" onPress={() => router.push("/bilgilerim")} style={{ marginBottom: 10 }} />
      {profile?.mustChange ? <Notice kind="warn">Yöneticinin verdiği geçici şifreyi kullanıyorsunuz. Lütfen şimdi değiştirin.</Notice> : null}
      {profile?.mustChange ? <Btn kind="outline" icon="key" title="Şifremi değiştir" onPress={() => router.push("/yonetim/hesap")} style={{ marginBottom: 10 }} /> : null}
      <Chips options={[{ code: "bugun", label: "Bugün", icon: "today" }, { code: "yaklasan", label: "Yaklaşan", icon: "calendar" }, { code: "gecmis", label: "Geçmiş", icon: "time" }, { code: "izin", label: "İzin", icon: "airplane" }]} value={tab} onChange={setTab} />
      {tab === "izin" ? (
        <Card>
          <H icon="airplane">İzin talebi</H>
          <Field label="Başlangıç (YYYY-AA-GG)" placeholder="2027-01-10" value={leave.start} onChangeText={(v) => setLeave({ ...leave, start: v })} />
          <Field label="Bitiş (YYYY-AA-GG)" placeholder="2027-01-12" value={leave.end} onChangeText={(v) => setLeave({ ...leave, end: v })} />
          <Field label="Açıklama" multiline value={leave.reason} onChangeText={(v) => setLeave({ ...leave, reason: v })} />
          {msg ? <Notice kind="info">{msg}</Notice> : null}
          <Btn icon="send" title="Talep gönder" onPress={sendLeave} />
          {leaves.map((l) => <View key={String(l.id)} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line }}><Text>{l.start_date} – {l.end_date}</Text><Badge text={l.status} kind={l.status === "onaylandi" ? "ok" : "warn"} /></View>)}
        </Card>
      ) : list.length === 0 ? (
        <Card><H icon="checkmark-done">Bu bölümde görev yok</H>{DEMO && <Muted>Önizlemede görev oluşturmak için: müşteri olarak randevu alın, yönetici olarak onaylayın. Onaylanan iş bu personele atanır.</Muted>}</Card>
      ) : list.map((b, i) => {
        const q = encodeURIComponent(`${b.address}, ${b.district}, ${b.city}`);
        const n = (a: string, k: string) => b.photos.filter((p) => p.area === a && p.kind === k).length;
        const doneAreas = b.areas.filter((a) => n(a, "sonra") > 0).length;
        return (
          <FadeIn key={b.id} delay={i * 60}>
            <Card>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                <Text style={{ fontWeight: "900", color: C.navy800, fontSize: 16, flex: 1 }}>#{b.code} · {CATEGORY_LABEL[b.category]}</Text>
                <Badge text={STATUS_LABEL[b.status]} kind={b.status === "basladi" ? "gold" : b.status === "tamamlandi" ? "ok" : "navy"} />
              </View>
              <Muted>{fmtDay(b.day)} · {b.slot_label}{b.details ? ` · ${b.details}` : ""}</Muted>
              <Text style={{ marginVertical: 8, color: C.ink }}>📍 {b.address}, {b.district}/{b.city}</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Btn kind="outline" icon="map" title="Harita" onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${q}`)} style={{ flex: 1 }} />
                <Btn kind="outline" icon="call" title="Ara" onPress={() => Linking.openURL(`tel:${b.phone}`)} style={{ flex: 1 }} />
              </View>
              {b.note ? <Notice kind="info">{b.note}</Notice> : null}
              <View style={{ gap: 8, marginTop: 10 }}>
                {b.status === "onaylandi" && <Btn kind="gold" icon="play" title="İşe başladım" loading={busy === b.id} onPress={() => setStatus(b.id, "basladi")} />}
                {b.status === "basladi" && <Btn icon="checkmark-done" title="İş tamamlandı" loading={busy === b.id} onPress={async () => { if (await ask("İş tamamlandı mı?", "Müşteriye işin tamamlandığı bildirilir.", { ok: "Evet, tamamlandı" })) setStatus(b.id, "tamamlandi"); }} />}
                {b.status === "beklemede" && <Muted>Yönetici onayı bekleniyor</Muted>}
                {["onaylandi", "basladi", "tamamlandi"].includes(b.status) && (
                  <View style={{ gap: 6 }}>
                    <Text style={{ fontWeight: "900", color: C.navy800 }}>📸 Alan alan fotoğraf · {doneAreas}/{b.areas.length} tamam</Text>
                    <Muted>Her alanın önce "Öncesi", temizlikten sonra "Sonrası" fotoğrafını çekin. Bütün alanların "Sonrası" yüklenmeden iş tamamlanamaz.</Muted>
                    {b.areas.map((a) => (
                      <View key={a} style={{ backgroundColor: n(a, "sonra") ? "#eaf8ef" : "#f6f8fc", borderRadius: 12, padding: 8, gap: 6 }}>
                        <Text style={{ fontWeight: "800", color: C.ink }}>{n(a, "sonra") ? "✅" : "⬜"} {a}</Text>
                        <View style={{ flexDirection: "row", gap: 8 }}>
                          <Btn kind="outline" icon="camera" title={`Öncesi (${n(a, "once")})`} onPress={() => photo(b.id, a, "once")} style={{ flex: 1 }} />
                          <Btn kind={n(a, "sonra") ? "outline" : "gold"} icon="camera" title={`Sonrası (${n(a, "sonra")})`} onPress={() => photo(b.id, a, "sonra")} style={{ flex: 1 }} />
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </Card>
          </FadeIn>
        );
      })}
    </KScroll>
  );
}
