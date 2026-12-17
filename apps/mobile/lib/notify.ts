// Bildirimler: telefonun bildirim çubuğu (Android/iPhone) + uygulama içi liste (zil simgesi).
// Uygulama açıkken veya arka plandayken yeni randevu, atanan iş, durum değişikliği ve mesajlar kontrol edilir.
// Uygulama tamamen kapalıyken bildirim için sunucu (Supabase + Expo push) gerekir; bkz. registerPushToken.
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { DEMO, supabase } from "./supabase";

export interface AppNotice { id: string; title: string; body: string; at: string; read?: boolean; link?: string }
const key = (uid: string) => `safak.bildirimler.${uid}`;
type Listener = () => void;
const listeners = new Set<Listener>();
export const onNoticesChanged = (l: Listener) => { listeners.add(l); return () => { listeners.delete(l); }; };

// eslint-disable-next-line @typescript-eslint/no-require-imports
const N = () => require("expo-notifications") as typeof import("expo-notifications");

let ready = false;
/** İzin ister, Android bildirim kanalını açar (bir kez) */
export async function setupNotifications(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const n = N();
    if (!ready) {
      n.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: true }) });
      if (Platform.OS === "android") await n.setNotificationChannelAsync("varsayilan", { name: "May Şafak Grup", importance: n.AndroidImportance.MAX, vibrationPattern: [0, 250, 150, 250], lightColor: "#f5b70a", sound: "default" });
      ready = true;
    }
    const cur = await n.getPermissionsAsync();
    if (cur.granted) return true;
    if (!cur.canAskAgain) return false;
    return (await n.requestPermissionsAsync()).granted;
  } catch { return false; }
}

export async function listNotices(uid: string): Promise<AppNotice[]> {
  try { return JSON.parse((await AsyncStorage.getItem(key(uid))) ?? "[]") as AppNotice[]; } catch { return []; }
}
export async function markAllRead(uid: string) {
  const l = await listNotices(uid);
  await AsyncStorage.setItem(key(uid), JSON.stringify(l.map((x) => ({ ...x, read: true }))));
  listeners.forEach((f) => f());
}
/** Uygulama içi listeye ekler ve telefonda bildirim gösterir */
export async function notify(uid: string, n: Omit<AppNotice, "at">) {
  const l = await listNotices(uid);
  if (l.some((x) => x.id === n.id)) return;
  await AsyncStorage.setItem(key(uid), JSON.stringify([{ ...n, at: new Date().toISOString() }, ...l].slice(0, 60)));
  listeners.forEach((f) => f());
  if (Platform.OS === "web") return;
  try {
    await N().scheduleNotificationAsync({ content: { title: n.title, body: n.body, data: n.link ? { link: n.link } : {}, ...(Platform.OS === "android" ? { channelId: "varsayilan" } : {}) }, trigger: null });
  } catch { /* izin verilmediyse yalnızca uygulama içinde görünür */ }
}

/** Gerçek sürüm: telefonun push adresini sunucuya kaydeder (uygulama kapalıyken bildirim için). EAS proje kimliği gerekir. */
export async function registerPushToken(userId: string) {
  if (DEMO || Platform.OS === "web") return;
  const projectId = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
  if (!projectId) return;
  try {
    const { data: token } = await N().getExpoPushTokenAsync({ projectId });
    await supabase.from("push_tokens").upsert({ token, user_id: userId, platform: Platform.OS === "ios" ? "ios" : "android" });
  } catch { /* izin yok veya ağ hatası */ }
}
