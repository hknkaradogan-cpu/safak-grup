// Yönetici: Belgelerimiz (ruhsat, iş yeri açma belgesi, sigorta poliçesi, sertifika) — herkese açık görünür
import { KScroll } from "@/components/KScroll";
import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Image, Platform, Text, View } from "react-native";
import { useConfirm } from "@/components/confirm";
import { Btn, Card, DemoBanner, Field, H, Muted, Notice } from "@/components/ui";
import { absUrl } from "@/lib/api";
import { deleteDocument, listDocuments, uploadDocument, type SiteDocument } from "@/lib/data";
import { useApp } from "@/lib/store";
import { DEMO } from "@/lib/supabase";
import { C } from "@/lib/theme";

const EXAMPLES = ["İş Yeri Açma ve Çalışma Ruhsatı", "Vergi Levhası", "Ticaret Sicil Gazetesi", "Mesleki Sorumluluk Sigortası", "Hijyen Eğitimi Sertifikası", "ISO 9001 Belgesi"];

export default function DocsAdmin() {
  const { profile } = useApp();
  const ask = useConfirm();
  const [docs, setDocs] = useState<SiteDocument[]>([]);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  useFocusEffect(useCallback(() => { listDocuments().then(setDocs).catch(() => {}); }, []));
  if (profile?.role !== "yonetici") return <View style={{ padding: 16 }}><Notice kind="err">Bu bölüm yalnızca yönetici hesabı içindir.</Notice></View>;

  async function pick(camera: boolean) {
    if (title.trim().length < 3) return setMsg({ kind: "err", text: "Önce belgenin başlığını yazın." });
    if (camera && Platform.OS !== "web") { const p = await ImagePicker.requestCameraPermissionsAsync(); if (!p.granted) return; }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: DEMO ? 0.5 : 0.85 };
    const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled) return;
    setBusy(true); setMsg(null);
    try { setDocs(await uploadDocument(title.trim(), res.assets[0])); setTitle(""); setMsg({ kind: "ok", text: "Belge yüklendi. Müşteriler 'Belgelerimiz' bölümünde ve web sitesinde görüyor." }); }
    catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
    setBusy(false);
  }

  return (
    <KScroll contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {DEMO && <DemoBanner />}
      <Card>
        <H icon="ribbon">Yeni belge ekle</H>
        <Field label="Belge başlığı" value={title} onChangeText={setTitle} placeholder="İş Yeri Açma ve Çalışma Ruhsatı" />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
          {EXAMPLES.map((e) => <Btn key={e} kind="outline" title={e} onPress={() => setTitle(e)} style={{ paddingVertical: 6 }} />)}
        </View>
        <Notice kind="warn">Belgeler herkese açık görünür. T.C. kimlik no, ev adresi, imza gibi kişisel bilgileri fotoğraftan önce kapatın.</Notice>
        {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
        <View style={{ gap: 8 }}>
          <Btn kind="gold" icon="camera" title="Fotoğrafını çek" onPress={() => pick(true)} loading={busy} />
          <Btn icon="images" title="Galeriden seç" onPress={() => pick(false)} loading={busy} />
        </View>
        <Muted>PDF belgeleri web yönetim panelinden (Belgelerimiz) yükleyebilirsiniz.</Muted>
      </Card>
      <Btn kind="outline" icon="eye" title="Müşterinin göreceği sayfa" onPress={() => router.push("/belgeler")} style={{ marginBottom: 12 }} />
      {docs.map((d) => (
        <Card key={d.id} style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
          {d.kind === "image" ? <Image source={{ uri: absUrl(d.url) }} style={{ width: 64, height: 84, borderRadius: 8, backgroundColor: C.line }} /> : <Text style={{ fontWeight: "900", color: "#991b1b" }}>PDF</Text>}
          <Text style={{ flex: 1, fontWeight: "800", color: C.navy800 }}>{d.title}</Text>
          <Btn kind="danger" icon="trash" title="Sil" onPress={async () => { if (await ask("Belge silinsin mi?", d.title, { ok: "Sil", destructive: true })) setDocs(await deleteDocument(d.id)); }} />
        </Card>
      ))}
    </KScroll>
  );
}
