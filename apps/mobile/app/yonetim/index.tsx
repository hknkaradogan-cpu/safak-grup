import { useCallback, useEffect, useState } from "react";
import { listNotices, onNoticesChanged } from "@/lib/notify";
import { BrandBar } from "@/components/BrandBar";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ScrollView, Text, View } from "react-native";
import { FadeIn } from "@/components/fx";
import { Btn, DemoBanner, Muted, Notice, PressScale } from "@/components/ui";
import { accessRequests, adminBookings, adminStaffRequests, allUnread, listStaff } from "@/lib/data";
import { useApp } from "@/lib/store";
import { DEMO } from "@/lib/supabase";
import { C } from "@/lib/theme";
import { ADMIN_APP, ADMIN_LOGIN_ALLOWED } from "@/lib/variant";

export default function AdminHome() {
  const { profile, config, userId, signOut } = useApp();
  const [counts, setCounts] = useState({ pending: 0, requests: 0, staff: 0, chat: 0, notices: 0 });
  const loadNotices = useCallback(() => { if (userId) listNotices(userId).then((l) => setCounts((c) => ({ ...c, notices: l.filter((n) => !n.read).length }))); }, [userId]);
  useEffect(() => onNoticesChanged(loadNotices), [loadNotices]);
  useFocusEffect(useCallback(() => {
    if (profile?.role !== "yonetici") return;
    loadNotices();
    Promise.all([adminBookings("beklemede"), adminStaffRequests(), listStaff(true), allUnread(userId ?? "", true), accessRequests().catch(() => [])]).then(([b, r, st, ch, ar]) => setCounts((c0) => ({ pending: b.length, requests: r.filter((x) => x.status === "yeni").length, staff: st.filter((x) => !x.approved).length + ar.filter((x) => x.status === "yeni").length, chat: ch, notices: c0.notices }))).catch(() => {});
  }, [profile, userId, loadNotices]));
  if (profile?.role !== "yonetici") return <View style={{ padding: 16 }}><Notice kind="err">Bu bölüm yalnızca yönetici hesabı içindir.</Notice>{ADMIN_LOGIN_ALLOWED ? <Btn icon="log-in" title="Yönetici girişi" onPress={() => router.replace({ pathname: "/giris", params: { tur: "yonetici" } })} /> : null}</View>;
  // Varsayılan şifreyle panel açılmaz: önce kendi şifresini belirlemeli
  if (profile.mustChange) return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <BrandBar sub="Yönetim Paneli" />
      <Notice kind="warn">Güvenliğiniz için önce varsayılan şifreyi değiştirin. Şifreyi değiştirmeden yönetim paneli açılmaz.</Notice>
      <Btn kind="gold" icon="key" title="Şifremi değiştir" onPress={() => router.push("/yonetim/hesap")} />
      <Btn kind="outline" icon="log-out-outline" title="Çıkış yap" onPress={signOut} style={{ marginTop: 10 }} />
    </ScrollView>
  );
  const ITEMS = [
    { href: "/yonetim/rezervasyonlar", icon: "calendar", title: "Rezervasyonlar", sub: "Onayla, kesin fiyat gir, personel ata", badge: counts.pending },
    { href: "/yonetim/isler", icon: "construct", title: "İşler", sub: "Yapılan işler, personel ve alan alan fotoğraflar" },
    { href: "/yonetim/odemeler", icon: "wallet", title: "Ödemeler", sub: "Güvencede bekleyen, firmaya aktarılan" },
    { href: "/bildirimler", icon: "notifications", title: "Bildirimler", sub: "Yeni randevu, tamamlanan iş, talepler", badge: counts.notices },
    { href: "/mesajlar", icon: "chatbubbles", title: "Mesajlar", sub: "Ekip grubu, özel mesaj, sesli ve görüntülü arama", badge: counts.chat },
    { href: "/yonetim/personeller", icon: "id-card", title: "Personeller", sub: "Hesap talepleri, personel ekle, sigorta, izinler", badge: counts.staff },
    { href: "/yonetim/talepler", icon: "people", title: "Personel talepleri", sub: "İşletmelerden gelen talepler", badge: counts.requests },
    { href: "/yonetim/fiyatlar", icon: "pricetags", title: "Fiyatları düzenle", sub: "Tüm fiyatları kendiniz yazın, kaydedin" },
    { href: "/yonetim/fotograflar", icon: "images", title: "Fotoğraflar", sub: "Ana sayfa, hizmetler ve galeri" },
    { href: "/yonetim/belgeler", icon: "ribbon", title: "Belgelerimiz", sub: "Ruhsat, sertifika, sigorta (herkese açık)" },
    { href: "/yonetim/bilgiler", icon: "call", title: "İletişim ve uygulama", sub: "Site adı, telefonlar, e-postalar, mağaza linkleri" },
    { href: "/yonetim/hesap", icon: "key", title: "Hesabım", sub: "Kullanıcı adı ve şifre" },
  ] as const;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <BrandBar sub="Yönetim Paneli" />
      {DEMO && <DemoBanner />}
      {profile.mustChange && <Notice kind="warn">Varsayılan yönetici şifresini kullanıyorsunuz. "Hesabım" bölümünden değiştirin.</Notice>}
      {config && <Notice kind={config.published ? "ok" : "warn"}>{config.published ? "Tarife yayında: müşteriler kesin fiyat görüyor." : "Tarife taslak: müşteriler fiyatı 'tahmini' görüyor."}</Notice>}
      {ITEMS.map((it, i) => (
        <FadeIn key={it.href} delay={i * 60}>
          <PressScale label={it.title} onPress={() => router.push(it.href)} style={{ flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: C.white, padding: 16, borderRadius: 18, marginBottom: 12, shadowColor: C.navy900, shadowOpacity: 0.08, shadowRadius: 10, elevation: 2 }}>
            <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: "#fff4d1", alignItems: "center", justifyContent: "center" }}><Ionicons name={it.icon} size={24} color={C.navy800} /></View>
            <View style={{ flex: 1 }}><Text style={{ fontSize: 17, fontWeight: "800", color: C.navy800 }}>{it.title}</Text><Muted>{it.sub}</Muted></View>
            {"badge" in it && it.badge ? <View style={{ minWidth: 26, height: 26, borderRadius: 13, backgroundColor: C.err, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 }}><Text style={{ color: C.white, fontWeight: "900" }}>{it.badge}</Text></View> : <Ionicons name="chevron-forward" size={22} color={C.muted} />}
          </PressScale>
        </FadeIn>
      ))}
      {!DEMO && <Muted>Raporlar, maaşlar ve roller için web yönetim panelini kullanın.</Muted>}
      <Btn kind="outline" icon="log-out-outline" title="Çıkış yap" onPress={async () => { await signOut(); if (!ADMIN_APP) router.replace("/"); }} style={{ marginTop: 6 }} />
    </ScrollView>
  );
}
