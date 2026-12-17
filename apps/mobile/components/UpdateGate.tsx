// Zorunlu güncelleme: yöneticinin belirlediği en düşük sürümden eski uygulama kullanılamaz.
// Ayrıca yönetici bir şey güncellediğinde ekranın üstünde kısa bir bilgi şeridi gösterir.
import Constants from "expo-constants";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Linking, Modal, Platform, Text, View } from "react-native";
import { checkForUpdate, installUpdate, type UpdateInfo } from "@/lib/updater";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { versionLess } from "@/lib/api";
import { useApp } from "@/lib/store";
import { C } from "@/lib/theme";
import { Btn } from "./ui";

// app.json içindeki sürüm (her platformda aynı kaynaktan)
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const APP_VERSION: string = require("../app.json").expo.version ?? Constants.expoConfig?.version ?? "1.0.0";

export function UpdateGate({ children }: { children: React.ReactNode }) {
  const { config, liveNotice } = useApp();
  const top = useSafeAreaInsets().top;
  const c = config?.company;
  const storeUrl = Platform.OS === "ios" ? c?.appStoreUrl : c?.playStoreUrl;
  if (c?.minAppVersion && versionLess(APP_VERSION, c.minAppVersion)) {
    return (
      <View style={{ flex: 1, backgroundColor: C.navy900, alignItems: "center", justifyContent: "center", padding: 28, gap: 14 }}>
        <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: C.gold, alignItems: "center", justifyContent: "center" }}><Ionicons name="cloud-download" size={44} color={C.navy900} /></View>
        <Text style={{ color: C.white, fontSize: 24, fontWeight: "900", textAlign: "center" }}>Güncelleme gerekli</Text>
        <Text style={{ color: "#c9d5ee", fontSize: 16, textAlign: "center", lineHeight: 23 }}>Uygulamanın yeni sürümü yayında. Devam etmek için lütfen güncelleyin.{"\n"}Sizdeki sürüm: {APP_VERSION} · Gereken: {c.minAppVersion}</Text>
        {storeUrl ? <Btn kind="gold" icon="download" title="Şimdi güncelle" onPress={() => Linking.openURL(storeUrl)} style={{ alignSelf: "stretch" }} /> : <Text style={{ color: "#c9d5ee" }}>Mağazadan uygulamayı güncelleyin.</Text>}
      </View>
    );
  }
  return (
    <View style={{ flex: 1 }}>
      {children}
      <UpdatePrompt />
      {liveNotice ? (
        <View pointerEvents="none" style={{ position: "absolute", top: top + 60, left: 16, right: 16, alignItems: "center" }}>
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center", backgroundColor: C.ok, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 999, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 8, elevation: 6 }}>
            <Ionicons name="refresh-circle" size={20} color={C.white} /><Text style={{ color: C.white, fontWeight: "800" }}>{liveNotice}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** Yeni sürüm varsa (zorunlu değil) ana sayfada küçük şerit */
export function UpdateBanner() {
  const { config } = useApp();
  const c = config?.company;
  const storeUrl = Platform.OS === "ios" ? c?.appStoreUrl : c?.playStoreUrl;
  if (!c?.latestAppVersion || !versionLess(APP_VERSION, c.latestAppVersion) || !storeUrl) return null;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#e9f9ef", borderRadius: 14, padding: 12, marginBottom: 12 }}>
      <Ionicons name="sparkles" size={18} color={C.ok} />
      <Text style={{ flex: 1, color: "#14532d", fontWeight: "700" }}>Yeni sürüm ({c.latestAppVersion}) hazır</Text>
      <Text style={{ color: C.navy800, fontWeight: "900" }} onPress={() => Linking.openURL(storeUrl)}>Güncelle</Text>
    </View>
  );
}

/** Açılışta yeni sürüm varsa "Güncelle" penceresi (Android). İndirip kurulum ekranını açar; uygulamayı silmek gerekmez. */
export function UpdatePrompt({ force, onClose }: { force?: UpdateInfo | null; onClose?: () => void } = {}) {
  const [info, setInfo] = useState<UpdateInfo | null>(force ?? null);
  const [later, setLater] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { if (force === undefined) checkForUpdate().then(setInfo); }, [force]);
  useEffect(() => { if (force) { setInfo(force); setLater(false); } }, [force]);
  if (!info || later) return null;
  const close = () => { setLater(true); onClose?.(); };
  async function go() {
    setErr(""); setProgress(0);
    try { await installUpdate(info!, setProgress); setProgress(null); }
    catch (e) { setProgress(null); setErr((e as Error).message || "Güncelleme indirilemedi."); }
  }
  return (
    <Modal transparent animationType="fade" visible onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: "rgba(7,27,71,0.7)", justifyContent: "center", padding: 22 }}>
        <View style={{ backgroundColor: C.white, borderRadius: 24, padding: 22, gap: 12 }}>
          <View style={{ width: 70, height: 70, borderRadius: 35, backgroundColor: C.gold, alignItems: "center", justifyContent: "center", alignSelf: "center" }}><Ionicons name="cloud-download" size={36} color={C.navy900} /></View>
          <Text style={{ fontSize: 22, fontWeight: "900", color: C.navy800, textAlign: "center" }}>Yeni sürüm hazır</Text>
          <Text style={{ color: C.ink, textAlign: "center" }}>Sizdeki: {APP_VERSION} · Yeni: {info.version} (derleme {info.build})</Text>
          {info.notes ? <Text style={{ color: C.muted, textAlign: "center" }} numberOfLines={4}>Yenilikler: {info.notes}</Text> : null}
          <Text style={{ color: C.muted, textAlign: "center", fontSize: 13 }}>Uygulamayı silmeniz gerekmez; bilgileriniz korunur. Android "Bu uygulamayı güncellemek istiyor musunuz?" diye sorunca "Güncelle"ye dokunun.</Text>
          {progress !== null ? (
            <View style={{ gap: 6 }}>
              <View style={{ height: 12, borderRadius: 6, backgroundColor: C.line, overflow: "hidden" }}><View style={{ width: `${Math.round(progress * 100)}%`, height: 12, backgroundColor: C.gold }} /></View>
              <Text style={{ textAlign: "center", color: C.navy800, fontWeight: "800" }}>İndiriliyor… %{Math.round(progress * 100)}</Text>
            </View>
          ) : (
            <Btn kind="gold" icon="download" title="Şimdi güncelle" onPress={go} />
          )}
          {err ? <Text style={{ color: C.err, textAlign: "center" }}>{err}</Text> : null}
          {err ? <Btn kind="outline" icon="open-outline" title="Tarayıcıyla indir" onPress={() => Linking.openURL(info.apk)} /> : null}
          {progress === null && <Btn kind="outline" title="Daha sonra" onPress={close} />}
        </View>
      </View>
    </Modal>
  );
}
