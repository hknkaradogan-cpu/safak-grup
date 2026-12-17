// Zorunlu güncelleme: yöneticinin belirlediği en düşük sürümden eski uygulama kullanılamaz.
// Ayrıca yönetici bir şey güncellediğinde ekranın üstünde kısa bir bilgi şeridi gösterir.
import Constants from "expo-constants";
import { Ionicons } from "@expo/vector-icons";
import { Linking, Platform, Text, View } from "react-native";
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
