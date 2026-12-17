// Yönetici: site fotoğraflarını telefondan yükleme (kamera veya galeri)
import { useEffect, useState } from "react";
import * as ImagePicker from "expo-image-picker";
import { Image, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { Btn, Card, Muted, Notice } from "@/components/ui";
import { absUrl, api, type SiteImage } from "@/lib/api";
import { DEFAULT_IMAGES } from "@/lib/images";
import { useApp } from "@/lib/store";
import { useConfirm } from "@/components/confirm";
import { DEMO } from "@/lib/supabase";
import { DemoBanner } from "@/components/ui";
import { C } from "@/lib/theme";

export default function Photos() {
  const { reloadConfig } = useApp();
  const ask = useConfirm();
  const [slots, setSlots] = useState<{ slot: string; label: string }[]>([]);
  const [images, setImages] = useState<SiteImage[]>([]);
  const [busy, setBusy] = useState<string>();
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => { api<{ slots: typeof slots; images: SiteImage[] }>("/api/admin/images").then((d) => { setSlots(d.slots); setImages(d.images); }).catch((e) => setMsg({ kind: "err", text: e.message })); }, []);

  async function pick(slot: string, camera: boolean) {
    if (camera) {
      const p = await ImagePicker.requestCameraPermissionsAsync();
      if (!p.granted) { await ask("İzin gerekli", "Fotoğraf çekmek için kamera izni verin.", { cancel: null }); return; }
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: DEMO ? 0.5 : 0.8, allowsEditing: Platform.OS !== "web" && slot !== "galeri", aspect: [4, 3] };
    const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    setBusy(slot); setMsg(null);
    try {
      const fd = new FormData();
      fd.append("slot", slot);
      const type = a.mimeType ?? "image/jpeg";
      if (DEMO) fd.append("uri", a.uri);
      else if (Platform.OS === "web") fd.append("file", new File([await (await fetch(a.uri)).blob()], a.fileName ?? "foto.jpg", { type }));
      else fd.append("file", { uri: a.uri, name: a.fileName ?? "foto.jpg", type } as unknown as Blob);
      const d = await api<{ images: SiteImage[] }>("/api/admin/images", { method: "POST", body: fd });
      setImages(d.images); reloadConfig();
      setMsg({ kind: "ok", text: "Fotoğraf yüklendi ve yayında." });
    } catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
    setBusy(undefined);
  }

  async function remove(id: string) {
    if (!(await ask("Fotoğrafı sil", "Bu fotoğraf kaldırılsın mı? Yerine hazır illüstrasyon görünür.", { ok: "Sil", destructive: true }))) return;
    const d = await api<{ images: SiteImage[] }>(`/api/admin/images?id=${id}`, { method: "DELETE" }); setImages(d.images); reloadConfig();
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {DEMO && <DemoBanner />}
      <Muted>Fotoğraf yüklenmeyen alanlarda hazır illüstrasyon görünür. JPG, PNG veya WEBP · en fazla 8 MB. Galeri dışındaki alanlarda yeni fotoğraf eskisinin yerine geçer.</Muted>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {slots.map((s) => {
        const list = images.filter((i) => i.slot === s.slot);
        return (
          <Card key={s.slot} style={{ marginTop: 12 }}>
            <Text style={{ fontWeight: "800", color: C.navy800, fontSize: 16, marginBottom: 8 }}>{s.label}</Text>
            {list.length === 0 ? (
              <View>{DEFAULT_IMAGES[s.slot] ? <Image source={DEFAULT_IMAGES[s.slot]} style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: 10, opacity: 0.55 }} /> : <View style={{ height: 140, borderRadius: 10, borderWidth: 2, borderStyle: "dashed", borderColor: C.line }} />}<View style={{ position: "absolute", left: 8, top: 8 }}><Muted>{DEFAULT_IMAGES[s.slot] ? "Hazır illüstrasyon" : "Fotoğraf yok"}</Muted></View></View>
            ) : (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {list.map((i) => (
                  <View key={i.id} style={{ width: list.length > 1 ? "48%" : "100%" }}>
                    <Image source={{ uri: absUrl(i.url) }} style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: 10 }} />
                    <Pressable onPress={() => remove(i.id)} accessibilityLabel="Fotoğrafı sil" style={{ position: "absolute", top: 6, right: 6, width: 30, height: 30, borderRadius: 15, backgroundColor: "rgba(0,0,0,.6)", alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#fff", fontWeight: "900" }}>✕</Text></Pressable>
                  </View>
                ))}
              </View>
            )}
            <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
              <Btn kind="navy" icon="camera" title="Çek" loading={busy === s.slot} onPress={() => pick(s.slot, true)} style={{ flex: 1 }} />
              <Btn kind="outline" icon="images" title="Galeriden" disabled={busy === s.slot} onPress={() => pick(s.slot, false)} style={{ flex: 1 }} />
            </View>
          </Card>
        );
      })}
    </ScrollView>
  );
}
