// Aynı koddan iki uygulama çıkar:
//   müşteri uygulaması (May Şafak Grup): müşteri + personel, yönetici bölümü yok
//   yönetim uygulaması (May Şafak Yönetim): açılınca yönetici girişi, yalnız yönetim ekranları
// Derlemede EXPO_PUBLIC_APP_VARIANT=yonetim verilirse yönetim uygulaması olur.
import { Platform } from "react-native";

export const ADMIN_APP = process.env.EXPO_PUBLIC_APP_VARIANT === "yonetim";
/** Yönetici girişi gösterilebilir mi? Yönetim uygulamasında ve web'de (siteadi/yonetim) evet; müşteri uygulamasında hayır. */
export const ADMIN_LOGIN_ALLOWED = ADMIN_APP || Platform.OS === "web";
/** Yönetim uygulamasında açılabilen bölümler */
export const ADMIN_PATHS = ["/yonetim", "/giris", "/mesajlar", "/oda", "/arama", "/bildirimler", "/sohbet"];
