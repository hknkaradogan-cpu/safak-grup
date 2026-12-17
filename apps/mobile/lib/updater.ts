// Uygulama içi güncelleme (Android, mağaza dışı kurulum):
// açılışta en son derlemenin bilgisini okur; yeniyse APK'yı uygulamanın içinde indirir ve Android'in
// "Güncelle" ekranını açar. Eski sürümün üzerine kurulur: uygulamayı silmek gerekmez, veriler kalır.
// Mağazadan (Play Store / App Store) kurulduğunda güncellemeyi mağaza yapar.
import { Linking, Platform } from "react-native";

export const BUILD = Number(process.env.EXPO_PUBLIC_BUILD ?? 0) || 0;
const INFO_URL = process.env.EXPO_PUBLIC_UPDATE_URL ?? "https://github.com/hknkaradogan-cpu/safak-grup/releases/download/android-son/version.json";

export interface UpdateInfo { version: string; build: number; apk: string; notes?: string; date?: string }

/** Yeni sürüm varsa bilgisini döndürür (yalnızca Android uygulamasında; web her zaman günceldir) */
export async function checkForUpdate(): Promise<UpdateInfo | null> {
  if (Platform.OS !== "android") return null;
  try {
    const r = await fetch(`${INFO_URL}?t=${Date.now()}`, { headers: { "cache-control": "no-cache" } });
    if (!r.ok) return null;
    const j = (await r.json()) as UpdateInfo;
    if (typeof j?.build !== "number" || typeof j.apk !== "string" || !/^https:\/\/github\.com\//.test(j.apk)) return null;
    return j.build > BUILD ? j : null;
  } catch { return null; }
}

/** APK'yı indirir (ilerleme 0..1) ve kurulum ekranını açar */
export async function installUpdate(info: UpdateInfo, onProgress: (p: number) => void): Promise<void> {
  if (Platform.OS !== "android") { await Linking.openURL(info.apk); return; }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const FS = require("expo-file-system/legacy") as typeof import("expo-file-system/legacy");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const IL = require("expo-intent-launcher") as typeof import("expo-intent-launcher");
  const target = `${FS.cacheDirectory}Safak-Grup-${info.build}.apk`;
  const dl = FS.createDownloadResumable(info.apk, target, {}, (p) => {
    if (p.totalBytesExpectedToWrite > 0) onProgress(p.totalBytesWritten / p.totalBytesExpectedToWrite);
  });
  const res = await dl.downloadAsync();
  if (!res?.uri) throw new Error("İndirme tamamlanamadı. İnternet bağlantınızı kontrol edin.");
  const uri = await FS.getContentUriAsync(res.uri);
  // 1 = FLAG_GRANT_READ_URI_PERMISSION
  await IL.startActivityAsync("android.intent.action.VIEW", { data: uri, flags: 1, type: "application/vnd.android.package-archive" });
}
