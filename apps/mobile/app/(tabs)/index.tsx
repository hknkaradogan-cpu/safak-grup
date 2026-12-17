// Ana sayfa: logo, konum, bildirim, kampanya bannerları, arama, kısayollar, hizmet kartları.
// Bütün kartlar gerçek hizmet sayfalarına gider; görsellerin üzerinde sahte düğme yoktur.
import { useCallback, useEffect, useRef, useState } from "react";
import { router, useFocusEffect, type Href } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Image, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions, type ImageSourcePropType, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatTL } from "@safak/pricing";
import { FadeIn } from "@/components/fx";
import { DemoBanner, Notice, PressScale, type IconName } from "@/components/ui";
import { UpdateBanner } from "@/components/UpdateGate";
import { absUrl, imageFor, phoneLabel, uploadedImage } from "@/lib/api";
import { listNotices, onNoticesChanged } from "@/lib/notify";
import { customerInvite, sendVia } from "@/lib/share";
import { useApp } from "@/lib/store";
import { CATEGORIES16 } from "@/lib/catalog16";
import { getCart, onCartChanged } from "@/lib/cart";
import { DEMO } from "@/lib/supabase";
import { C } from "@/lib/theme";

const LOGO = require("../../assets/images/logo.png"); // eslint-disable-line @typescript-eslint/no-require-imports

interface Tile { title: string; slot: string; href: Href; keywords: string; image?: ImageSourcePropType }
// 16 hizmet: her birinin kendi fotoğrafı ve kendi sayfası
const TILES: Tile[] = CATEGORIES16.map((c) => ({ title: c.title, slot: c.slug, image: c.image, keywords: c.keywords, href: { pathname: "/servis/[slug]", params: { slug: c.slug } } }));
// Kurumsal hizmetler (ayrı sayfalar)
const CORP: Tile[] = [
  { title: "Otel Temizliği", slot: "otel-temizligi", href: { pathname: "/hizmet/[code]", params: { code: "otel" } }, keywords: "otel kat görevlisi" },
  { title: "Apartman ve Rezidans", slot: "rezidans-site-temizligi", href: { pathname: "/hizmet/[code]", params: { code: "rezidans" } }, keywords: "apartman site rezidans" },
  { title: "Özel Temizlik", slot: "ozel-temizlik-hizmetleri", href: { pathname: "/hizmet/[code]", params: { code: "ozel" } }, keywords: "fabrika avm hastane okul depo cephe" },
  { title: "Ek Personel Temini", slot: "personel", href: "/personel-talebi", keywords: "personel kiralama eleman" },
];
const HELPER: Tile = TILES.find((t) => t.slot === "saatlik-yardimci")!;

interface Banner { key: string; title: string; sub: string; img?: ImageSourcePropType; photo?: boolean; href: Href }

export default function Home() {
  const top = useSafeAreaInsets().top;
  const { width } = useWindowDimensions();
  const W = Math.min(width, 520);
  const { profile, userId, configError, config } = useApp();
  const [q, setQ] = useState("");
  const [unread, setUnread] = useState(0);
  const [cartN, setCartN] = useState(0);
  const loadCart = useCallback(() => { getCart().then((l) => setCartN(l.length)); }, []);
  useFocusEffect(loadCart);
  useEffect(() => onCartChanged(loadCart), [loadCart]);
  const [slide, setSlide] = useState(0);
  const bannerRef = useRef<ScrollViewInstance>(null);

  const loadUnread = useCallback(() => { if (userId) listNotices(userId).then((l) => setUnread(l.filter((n) => !n.read).length)); else setUnread(0); }, [userId]);
  useFocusEffect(loadUnread);
  useEffect(() => onNoticesChanged(loadUnread), [loadUnread]);

  // Kampanya bannerları: yöneticinin yüklediği "kampanya" görselleri + uygulamanın bilgi bannerları
  const campaigns: Banner[] = (config?.images ?? []).filter((i) => i.slot === "kampanya").map((i) => ({ key: i.id, title: i.caption ?? "", sub: "", img: { uri: absUrl(i.url) }, photo: true, href: "/kampanyalar" }));
  const info: Banner[] = [
    { key: "fiyat", title: "Fiyatınızı anında görün", sub: "Evinizi tanımlayın, kalem kalem fiyat çıksın", img: CATEGORIES16[0].image, href: { pathname: "/servis/[slug]", params: { slug: "ev-temizligi" } } },
    { key: "guven", title: "Güvenli ödeme", sub: "Para, siz işi onaylayınca firmaya geçer", img: CATEGORIES16[2].image, href: "/fiyat" },
    { key: "belge", title: "Belgelerimiz", sub: "Ruhsat, sertifika ve referanslarımız", img: CATEGORIES16[1].image, href: "/belgeler" },
  ];
  const banners = [...campaigns, ...info];
  useEffect(() => {
    const t = setInterval(() => setSlide((s) => { const n = (s + 1) % banners.length; bannerRef.current?.scrollTo({ x: n * (W - 40 + 12), animated: true }); return n; }), 4500);
    return () => clearInterval(t);
  }, [banners.length, W]);

  const norm = (s: string) => s.toLocaleLowerCase("tr");
  const results = q.trim() ? [...TILES, ...CORP].filter((t) => norm(`${t.title} ${t.keywords}`).includes(norm(q.trim()))) : [];
  const loc = profile?.role === "musteri" && (profile.district || profile.city) ? { a: profile.city || "", b: profile.district || "" } : null;
  // Izgara genişliği ekranda ölçülür (telefon ve tarayıcı farklarında 2 sütun bozulmasın)
  const [gridW, setGridW] = useState(W - 40);
  const tileW = Math.floor((gridW - 10) / 2) - 1;
  const corpW = Math.min(300, Math.round(W * 0.74));
  const helperPrice = config?.prices["single.yardimci"];

  return (
    <ScrollView style={{ backgroundColor: "#ffffff" }} contentContainerStyle={{ paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
      {/* Üst bölüm: logo, konum, bildirim */}
      <View style={{ paddingTop: top + 10, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Image source={LOGO} style={{ width: 46, height: 46, borderRadius: 10 }} accessibilityLabel="May Şafak Grup logosu" />
        <Pressable style={{ flex: 1 }} accessibilityRole="button" accessibilityLabel="Konum / adres" onPress={() => router.push(loc ? "/profil" : { pathname: "/giris", params: { tur: "musteri" } })}>
          <Text style={{ fontSize: 11, color: C.muted, fontWeight: "700", letterSpacing: 0.5 }}>MAY ŞAFAK GRUP</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Ionicons name="location" size={15} color={C.goldDark} />
            <Text style={{ fontSize: 16, fontWeight: "900", color: C.navy800 }} numberOfLines={1}>{loc ? `${loc.a}${loc.b ? `, ${loc.b}` : ""}` : "Adresinizi ekleyin"}</Text>
            <Ionicons name="chevron-down" size={14} color={C.navy800} />
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Sepetim${cartN ? `, ${cartN} hizmet` : ""}`} onPress={() => router.push("/sepet")}
          style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: "#f2f5fb", alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="cart" size={22} color={C.navy800} />
          {cartN ? <View style={{ position: "absolute", top: 6, right: 6, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.gold, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 }}><Text style={{ color: C.navy900, fontSize: 11, fontWeight: "900" }}>{cartN}</Text></View> : null}
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Bildirimler${unread ? `, ${unread} yeni` : ""}`} onPress={() => router.push("/bildirimler")}
          style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: "#f2f5fb", alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="notifications" size={22} color={C.navy800} />
          {unread ? <View style={{ position: "absolute", top: 6, right: 6, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.err, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 }}><Text style={{ color: C.white, fontSize: 11, fontWeight: "900" }}>{unread}</Text></View> : null}
        </Pressable>
      </View>

      <View style={{ paddingHorizontal: 20, marginTop: 10 }}>
        <UpdateBanner />
        {DEMO && <DemoBanner />}
        {!DEMO && configError ? <Notice kind="warn">{configError}</Notice> : null}
      </View>

      {/* Kampanya / duyuru bannerları */}
      <ScrollView ref={bannerRef} horizontal showsHorizontalScrollIndicator={false} snapToInterval={W - 40 + 12} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
        onMomentumScrollEnd={(e) => setSlide(Math.round(e.nativeEvent.contentOffset.x / (W - 40 + 12)))}>
        {banners.map((b) => (
          <PressScale key={b.key} label={b.title || "Kampanya"} onPress={() => router.push(b.href)} style={{ width: W - 40, height: 150, borderRadius: 20, overflow: "hidden", backgroundColor: C.navy800 }}>
            {b.img ? <Image source={b.img} style={{ position: "absolute", width: "100%", height: "100%" }} resizeMode="cover" /> : null}
            {!b.photo && (
              <LinearGradient colors={["rgba(7,27,71,0.95)", "rgba(10,37,84,0.75)", "rgba(10,37,84,0.1)"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ flex: 1, padding: 18, justifyContent: "center" }}>
                <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: C.gold, marginBottom: 8 }} />
                <Text style={{ color: C.white, fontSize: 21, fontWeight: "900", maxWidth: "70%" }}>{b.title}</Text>
                <Text style={{ color: "#d6e0f5", marginTop: 4, maxWidth: "62%" }}>{b.sub}</Text>
              </LinearGradient>
            )}
            {b.photo && b.title ? <LinearGradient colors={["transparent", "rgba(7,27,71,0.85)"]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: 12 }}><Text style={{ color: C.white, fontWeight: "800" }}>{b.title}</Text></LinearGradient> : null}
          </PressScale>
        ))}
      </ScrollView>
      <View style={{ flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 10 }}>
        {banners.map((b, i) => <View key={b.key} style={{ width: i === slide ? 22 : 7, height: 7, borderRadius: 4, backgroundColor: i === slide ? C.navy800 : "#d5dbe7" }} />)}
      </View>

      {/* Arama */}
      <View style={{ marginHorizontal: 20, marginTop: 16 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#f2f5fb", borderRadius: 16, paddingHorizontal: 14, height: 52 }}>
          <Ionicons name="search" size={20} color={C.navy700} />
          <TextInput value={q} onChangeText={setQ} placeholder="Temizlik hizmeti arayın" placeholderTextColor={C.muted} accessibilityLabel="Temizlik hizmeti arayın" style={{ flex: 1, fontSize: 16, color: C.ink }} returnKeyType="search" />
          {q ? <Pressable accessibilityLabel="Aramayı temizle" onPress={() => setQ("")}><Ionicons name="close-circle" size={20} color={C.muted} /></Pressable> : null}
        </View>
        {q.trim() ? (
          <View style={{ backgroundColor: C.white, borderRadius: 14, marginTop: 6, borderWidth: 1, borderColor: C.line }}>
            {results.length === 0 ? <Text style={{ padding: 14, color: C.muted }}>“{q}” için hizmet bulunamadı.</Text> : results.map((r) => (
              <Pressable key={r.title} onPress={() => { setQ(""); router.push(r.href); }} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderBottomWidth: 1, borderBottomColor: "#eef1f7" }}>
                <Ionicons name="sparkles" size={16} color={C.goldDark} /><Text style={{ flex: 1, color: C.navy800, fontWeight: "700" }}>{r.title}</Text><Ionicons name="chevron-forward" size={16} color={C.muted} />
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      {/* Kısayollar */}
      <View style={{ flexDirection: "row", gap: 10, marginHorizontal: 20, marginTop: 16 }}>
        {([
          { icon: "gift", title: "Kampanyalar", href: "/kampanyalar", c: [C.navy700, C.navy800] },
          { icon: "calendar", title: "Rezervasyonlarım", href: "/islerim", c: [C.navy800, C.navy900] },
          { icon: "chatbubble-ellipses", title: "Yorumlarım", href: "/yorumlarim", c: [C.navy700, C.navy800] },
        ] as { icon: IconName; title: string; href: Href; c: [string, string] }[]).map((s) => (
          <View key={s.title} style={{ flex: 1 }}>
            <PressScale label={s.title} onPress={() => router.push(s.href)} style={{ borderRadius: 18, overflow: "hidden" }}>
              <LinearGradient colors={s.c} style={{ paddingVertical: 16, paddingHorizontal: 4, alignItems: "center", gap: 6 }}>
                <Ionicons name={s.icon} size={26} color={C.gold} />
                <Text style={{ color: C.white, fontWeight: "800", fontSize: 12 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{s.title}</Text>
              </LinearGradient>
            </PressScale>
          </View>
        ))}
      </View>

      {/* Büyük kart: saatlik – günlük yardımcı */}
      <PressScale label={HELPER.title} onPress={() => router.push(HELPER.href)} style={{ marginHorizontal: 20, marginTop: 16, height: 150, borderRadius: 20, overflow: "hidden", backgroundColor: C.navy800 }}>
        {HELPER.image ? <Image source={uploadedImage(config, HELPER.slot) ?? HELPER.image} style={{ position: "absolute", width: "100%", height: "100%" }} resizeMode="cover" /> : null}
        <LinearGradient colors={["rgba(7,27,71,0.15)", "rgba(7,27,71,0.85)"]} style={{ flex: 1, justifyContent: "flex-end", padding: 16 }}>
          <Text style={{ color: C.white, fontSize: 24, fontWeight: "900" }}>SAATLİK EV YARDIMCISI</Text>
          <Text style={{ color: C.gold, fontWeight: "800" }}>{helperPrice !== undefined ? `${formatTL(helperPrice)} / saat · 8 saat = tam gün` : "Saat ücretiyle"}</Text>
        </LinearGradient>
      </PressScale>

      {/* Hizmet kartları */}
      <Text style={{ fontSize: 20, fontWeight: "900", color: C.navy800, marginTop: 22, marginBottom: 10, paddingHorizontal: 20 }}>Hizmetlerimiz</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10, marginHorizontal: 20 }} onLayout={(e) => setGridW(e.nativeEvent.layout.width)}>
        {TILES.map((t, i) => {
          const img = uploadedImage(config, t.slot) ?? t.image;
          return (
            <FadeIn key={t.title} delay={i * 40} style={{ width: tileW }}>
              <PressScale label={t.title} onPress={() => router.push(t.href)} style={{ width: tileW, height: tileW * 0.82, borderRadius: 18, overflow: "hidden", backgroundColor: C.navy800, borderWidth: 1.5, borderColor: "rgba(245,183,10,0.55)" }}>
                {img ? <Image source={img} style={{ position: "absolute", width: "100%", height: "100%" }} resizeMode="cover" /> : null}
                <LinearGradient colors={["rgba(7,27,71,0)", "rgba(7,27,71,0.15)", "rgba(7,27,71,0.92)"]} style={{ flex: 1, justifyContent: "flex-end", padding: 10 }}>
                  <View style={{ width: 22, height: 3, borderRadius: 2, backgroundColor: C.gold, marginBottom: 5 }} />
                  <Text style={{ color: C.white, fontWeight: "900", fontSize: tileW < 150 ? 13 : 15 }} numberOfLines={3}>{t.title}</Text>
                </LinearGradient>
              </PressScale>
            </FadeIn>
          );
        })}
      </View>

      <Text style={{ fontSize: 18, fontWeight: "900", color: C.navy800, marginTop: 22, marginBottom: 10, paddingHorizontal: 20 }}>Kurumsal hizmetler</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={corpW + 12} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
        {CORP.map((t) => <CorpCard key={t.title} t={t} w={corpW} source={imageFor(config, t.slot)} />)}
      </ScrollView>

      <View style={{ flexDirection: "row", gap: 10, marginHorizontal: 20, marginTop: 18 }}>
        <View style={{ flex: 1 }}><PressScale label="Belgelerimiz" onPress={() => router.push("/belgeler")} style={{ backgroundColor: "#f2f5fb", borderRadius: 16, padding: 14, gap: 4 }}>
          <Ionicons name="ribbon" size={22} color={C.goldDark} /><Text style={{ fontWeight: "900", color: C.navy800 }}>Belgelerimiz</Text><Text style={{ color: C.muted, fontSize: 12 }}>Ruhsat · Sertifika</Text>
        </PressScale></View>
        <View style={{ flex: 1 }}><PressScale label="Bizi önerin" onPress={() => sendVia("share", customerInvite(config?.company))} style={{ backgroundColor: "#fff8e1", borderRadius: 16, padding: 14, gap: 4 }}>
          <Ionicons name="heart" size={22} color={C.goldDark} /><Text style={{ fontWeight: "900", color: C.navy800 }}>Bizi önerin</Text><Text style={{ color: C.muted, fontSize: 12 }}>Google Play · App Store</Text>
        </PressScale></View>
      </View>

      <View style={{ marginHorizontal: 20, marginTop: 18, backgroundColor: "#f7f9fd", borderRadius: 18, padding: 18 }}>
        <Text style={{ fontSize: 18, fontWeight: "900", color: C.navy800, marginBottom: 10 }}>Neden May Şafak Grup?</Text>
        {(["Güvenilir ve profesyonel ekip", "Anında, kalem kalem fiyat", "Kolay online randevu", "İşinizi adım adım takip", "Kurumsal personel çözümleri"]).map((t) => (
          <View key={t} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 5 }}>
            <Ionicons name="checkmark-circle" size={22} color={C.gold} /><Text style={{ color: C.ink, fontSize: 15 }}>{t}</Text>
          </View>
        ))}
      </View>

      {config && (config.company.phones.length > 0 || config.company.emails.length > 0) && (
        <View style={{ marginHorizontal: 20, marginTop: 14, backgroundColor: C.navy800, borderRadius: 18, padding: 18, gap: 6 }}>
          <Text style={{ color: C.gold, fontWeight: "900", fontSize: 16 }}>{config.company.name}</Text>
          {config.company.phones.map((p, i) => <Text key={p} style={{ color: C.white, fontSize: 16, fontWeight: "700" }}>☎ {phoneLabel(config.company, i)}</Text>)}
          {config.company.emails.map((e) => <Text key={e} style={{ color: "#c9d5ee" }}>✉ {e}</Text>)}
        </View>
      )}
    </ScrollView>
  );
}

/** Kurumsal hizmet kartı: 16:9 fotoğraf, altta lacivert geçişli beyaz başlık. Görsel yüklenemezse lacivert yedek görünüm. */
function CorpCard({ t, w, source }: { t: Tile; w: number; source?: ImageSourcePropType }) {
  const [failed, setFailed] = useState(false);
  return (
    <PressScale label={t.title} onPress={() => router.push(t.href)} style={{ width: w, height: Math.round((w * 9) / 16), borderRadius: 18, overflow: "hidden", backgroundColor: C.navy800, shadowColor: C.navy900, shadowOpacity: 0.18, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 }}>
      {source && !failed ? (
        <Image source={source} onError={() => setFailed(true)} resizeMode="cover" accessibilityIgnoresInvertColors style={{ position: "absolute", width: "100%", height: "100%" }} />
      ) : (
        <LinearGradient colors={[C.navy700, C.navy900]} style={{ position: "absolute", width: "100%", height: "100%" }} />
      )}
      <LinearGradient colors={["rgba(7,27,71,0)", "rgba(7,27,71,0.25)", "rgba(7,27,71,0.85)"]} locations={[0.45, 0.65, 1]} style={{ flex: 1, justifyContent: "flex-end", padding: 14 }}>
        <Text style={{ color: C.white, fontWeight: "900", fontSize: 17, textShadowColor: "rgba(0,0,0,0.35)", textShadowRadius: 4 }} numberOfLines={1}>{t.title}</Text>
      </LinearGradient>
    </PressScale>
  );
}
