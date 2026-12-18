// "Beni hatırla": işaretliyse oturum açık kalır ve telefon / kullanıcı adı bir sonraki girişte hazır gelir.
// İşaretli değilse uygulama yeniden açıldığında (web'de sayfa yenilenince) oturum kapanır. Şifre hiçbir zaman saklanmaz.
import AsyncStorage from "@react-native-async-storage/async-storage";

const FLAG = "safak.benihatirla";
const ID = (kind: string) => `safak.sonkullanici.${kind}`;

export async function setRemember(on: boolean, kind: string, identifier: string) {
  await AsyncStorage.setItem(FLAG, on ? "1" : "0");
  if (on && identifier.trim()) await AsyncStorage.setItem(ID(kind), identifier.trim());
  else await AsyncStorage.removeItem(ID(kind));
}
export async function rememberedId(kind: string): Promise<string> {
  return (await AsyncStorage.getItem(ID(kind))) ?? "";
}
/** Uygulama açılışında: kullanıcı "beni hatırla"yı kapattıysa true döner (oturum kapatılmalı) */
export async function shouldForget(): Promise<boolean> {
  return (await AsyncStorage.getItem(FLAG)) === "0";
}
