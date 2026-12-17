// Uygulamayı paylaşma: WhatsApp, SMS, e-posta veya telefonun paylaş menüsü
import { Linking, Platform, Share } from "react-native";
import type { Company } from "./api";

/** Mağazalara çıkana kadar indirme GitHub üzerinden (giriş gerektirmez) */
export const DOWNLOAD_PAGE = "https://hknkaradogan-cpu.github.io/safak-grup/";
export const ANDROID_APK = "https://github.com/hknkaradogan-cpu/safak-grup/releases/download/android-son/Safak-Grup.apk";

/** İndirme bağlantıları: yönetici "Bilgiler"de mağaza linklerini girdiyse onlar, yoksa web sitesi */
export function downloadLinks(c: Company | null | undefined) {
  const out: string[] = [];
  const page = c?.shareUrl && !/claude\.ai/.test(c.shareUrl) ? c.shareUrl : DOWNLOAD_PAGE;
  if (!c?.playStoreUrl) out.push(`Android: ${ANDROID_APK}`);
  if (!c?.appStoreUrl) out.push(`iPhone / web: ${page.replace(/\/?$/, "/")}app/`);
  if (c?.playStoreUrl) out.push(`Android (Google Play): ${c.playStoreUrl}`);
  if (c?.appStoreUrl) out.push(`iPhone (App Store): ${c.appStoreUrl}`);
  out.push(`Tüm seçenekler: ${page}`);
  return out;
}

/** Müşterinin "Bizi önerin" mesajı: önce Play Store / App Store, mağaza linki yoksa indirme sayfası */
export function customerInvite(c: Company | null | undefined) {
  const store: string[] = [];
  if (c?.playStoreUrl) store.push(`Android (Google Play): ${c.playStoreUrl}`);
  if (c?.appStoreUrl) store.push(`iPhone (App Store): ${c.appStoreUrl}`);
  const links = store.length ? [...store, ...downloadLinks(c).filter((l) => l.startsWith("Tüm"))] : downloadLinks(c);
  return [`${c?.name || "May Şafak Grup"}'u öneriyorum: temizlik fiyatını anında görüp randevu alabilirsin.`, ...(links.length ? links : ["Google Play ve App Store'da \"May Şafak Grup\" adıyla arayın."])].join("\n");
}

export function staffInvite(c: Company | null | undefined, f: { full_name: string; email: string; password: string }) {
  const links = downloadLinks(c);
  return [
    `Merhaba ${f.full_name.split(" ")[0]}, ${c?.name || "May Şafak Grup"} personel hesabınız açıldı.`,
    ...(links.length ? ["Uygulamayı indirin:", ...links] : ["Uygulama bağlantısını yöneticiniz ayrıca gönderecek."]),
    "Giriş: Profil → Personel girişi",
    `E-posta: ${f.email}`,
    `Geçici şifre: ${f.password}`,
    "Güvenliğiniz için ilk girişte şifrenizi değiştirin ve bu mesajı silin.",
  ].join("\n");
}

const digits = (p: string) => { const d = p.replace(/\D/g, ""); return d.startsWith("0") ? `9${d}` : d.startsWith("90") ? d : `90${d}`; };

export async function sendVia(kind: "whatsapp" | "sms" | "email" | "share", text: string, to?: { phone?: string; email?: string }) {
  const t = encodeURIComponent(text);
  if (kind === "whatsapp") return Linking.openURL(`https://wa.me/${to?.phone ? digits(to.phone) : ""}?text=${t}`);
  if (kind === "sms") return Linking.openURL(`sms:${to?.phone ?? ""}${Platform.OS === "ios" ? "&" : "?"}body=${t}`);
  if (kind === "email") return Linking.openURL(`mailto:${to?.email ?? ""}?subject=${encodeURIComponent("May Şafak Grup uygulaması")}&body=${t}`);
  try { await Share.share({ message: text }); }
  catch {
    const nav = globalThis.navigator as Navigator | undefined;
    if (nav?.clipboard) await nav.clipboard.writeText(text);
  }
}
