// Arka planda yeni olayları kontrol eder ve bildirim gönderir:
// yönetici → "Yeni randevun var", personel → "Size yeni iş atandı", müşteri → durum değişiklikleri, herkes → yeni mesaj.
import { useEffect, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState } from "react-native";
import { adminBookings, allUnread, chatUnread, myBookings, staffTasks, accessRequests } from "@/lib/data";
import { CATEGORY_LABEL, fmtDay } from "@/lib/labels";
import { notify, registerPushToken, setupNotifications } from "@/lib/notify";
import { useApp } from "@/lib/store";

const SINCE = (uid: string) => `safak.bildirim.son.${uid}`;
const CUSTOMER_EVENTS: Record<string, string> = { onaylandi: "Randevunuz onaylandı", basladi: "Temizliğiniz başladı", tamamlandi: "Temizlik tamamlandı – fotoğrafları inceleyip onaylayın", iptal: "Randevunuz iptal edildi", aktarildi: "Ödeme firmaya aktarıldı" };

export function NotificationWatcher() {
  const { userId, profile } = useApp();
  const unread = useRef<number | null>(null);
  useEffect(() => {
    if (!userId || !profile) return;
    let stop = false;
    setupNotifications().then(() => registerPushToken(userId));
    const role = profile.role;
    async function check() {
      if (stop) return;
      try {
        const k = SINCE(userId!);
        const saved = await AsyncStorage.getItem(k);
        // İlk kez: son 24 saati kapsa (kaçırılan yeni randevular görünür)
        const since = saved ? Date.parse(saved) : Date.now() - 24 * 3600 * 1000;
        const now = new Date().toISOString();
        if (role === "yonetici") {
          for (const b of await adminBookings("hepsi")) {
            const paid = b.events.find((e) => e.status === "kapora_odendi");
            if (paid && Date.parse(paid.created_at) > since) await notify(userId!, { id: `yeni-${b.id}`, title: "Yeni randevun var 🔔", body: `#${b.code} · ${b.details ?? CATEGORY_LABEL[b.category] ?? ""} · ${fmtDay(b.day)} ${b.slot_label}`, link: "/yonetim/rezervasyonlar" });
            const done = b.events.find((e) => e.status === "tamamlandi");
            if (done && Date.parse(done.created_at) > since) await notify(userId!, { id: `bitti-${b.id}`, title: "İş tamamlandı", body: `#${b.code} personel tarafından tamamlandı; fotoğraflar "İşler" bölümünde.`, link: "/yonetim/isler" });
          }
          for (const r of await accessRequests().catch(() => [])) if (r.status === "yeni" && Date.parse(r.created_at) > since) await notify(userId!, { id: `talep-${r.id}`, title: "Yeni personel hesap talebi", body: `${r.full_name} · ${r.phone}`, link: "/yonetim/personeller" });
        } else if (role === "personel" || role === "ekip_sefi") {
          for (const b of await staffTasks(userId!)) {
            const ok = b.events.find((e) => e.status === "onaylandi");
            if (ok && Date.parse(ok.created_at) > since) await notify(userId!, { id: `is-${b.id}`, title: "Size yeni iş atandı 🧹", body: `#${b.code} · ${fmtDay(b.day)} ${b.slot_label} · ${b.district}/${b.city}`, link: "/personel" });
          }
        } else if (role === "musteri") {
          for (const b of await myBookings(userId!)) for (const e of b.events) {
            const t = CUSTOMER_EVENTS[e.status];
            if (t && Date.parse(e.created_at) > since) await notify(userId!, { id: `${e.status}-${b.id}`, title: t, body: `#${b.code} · ${fmtDay(b.day)} ${b.slot_label}`, link: "/islerim" });
          }
        }
        {
          const n = role === "musteri" ? await chatUnread(userId!, false) : await allUnread(userId!, role === "yonetici");
          if (unread.current !== null && n > unread.current) await notify(userId!, { id: `mesaj-${Date.now()}`, title: "Yeni mesaj 💬", body: role === "yonetici" ? "Personel, ekip grubu veya müşteriden yeni mesaj var." : role === "musteri" ? "Canlı yardımdan yeni yanıt var." : "Yöneticiden veya ekipten yeni mesaj var.", link: role === "musteri" ? "/canli-yardim" : "/mesajlar" });
          unread.current = n;
        }
        await AsyncStorage.setItem(k, now);
      } catch { /* ağ hatası: bir sonraki denemede */ }
    }
    check();
    const t = setInterval(check, 15000);
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") check(); });
    return () => { stop = true; clearInterval(t); sub.remove(); };
  }, [userId, profile]);
  return null;
}
