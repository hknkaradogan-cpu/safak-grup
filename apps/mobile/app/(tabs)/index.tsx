import { phoneLabel } from "@/lib/api";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Image, ImageBackground, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FadeIn, Twinkle } from "@/components/fx";
import { DemoBanner, Notice, PressScale, type IconName } from "@/components/ui";
import { imageFor, uploadedImage } from "@/lib/api";
import { UpdateBanner } from "@/components/UpdateGate";
import { SERVICES, SINGLES } from "@/lib/services";
import { customerInvite, sendVia } from "@/lib/share";
import { formatTL } from "@safak/pricing";
import { useApp } from "@/lib/store";
import { DEMO } from "@/lib/supabase";
import { C } from "@/lib/theme";

function Big({ icon, title, sub, onPress, gold }: { icon: IconName; title: string; sub?: string; onPress: () => void; gold?: boolean }) {
  return (
    <PressScale onPress={onPress} label={title} style={{ flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: gold ? C.gold : C.white, borderRadius: 18, paddingVertical: 15, paddingHorizontal: 18, marginBottom: 12, shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 4 }}>
      <View style={{ width: 44, height: 44, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: gold ? "rgba(10,37,84,0.12)" : "#eef3ff" }}>
        <Ionicons name={icon} size={24} color={C.navy800} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 18, fontWeight: "800", color: C.navy800 }}>{title}</Text>
        {sub ? <Text style={{ color: C.navy800, opacity: 0.75 }}>{sub}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={C.navy800} />
    </PressScale>
  );
}

export default function Home() {
  const top = useSafeAreaInsets().top;
  const { profile, configError, config } = useApp();
  const isStaff = profile && profile.role !== "musteri";
  const hero = imageFor(config, "hero");
  const bg = uploadedImage(config, "arka-plan");
  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 30 }}>
      <ImageBackground source={bg ?? {}} resizeMode="cover" style={{ borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: "hidden" }}>
      <LinearGradient colors={bg ? ["rgba(6,26,58,0.82)", "rgba(15,50,114,0.55)"] : [C.navy900, C.navy700]} style={{ paddingTop: top + 18, paddingHorizontal: 20, paddingBottom: 26 }}>
        <Twinkle x="8%" y={top + 40} size={16} />
        <Twinkle x="86%" y={top + 26} size={22} delay={500} />
        <Twinkle x="70%" y={top + 250} size={14} delay={900} />
        <FadeIn>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: C.gold, alignItems: "center", justifyContent: "center" }}><Ionicons name="home" size={22} color={C.navy900} /></View>
            <View>
              <Text style={{ fontSize: 24, fontWeight: "900", color: C.white, letterSpacing: 0.3 }}>ŞAFAK<Text style={{ color: C.gold }}>GRUP</Text></Text>
              <Text style={{ color: "#c9d5ee", fontSize: 12 }}>Temizlik Hizmetleri</Text>
            </View>
          </View>
        </FadeIn>
        <FadeIn delay={120}>
          <View style={{ marginTop: 18, borderRadius: 20, overflow: "hidden" }}>
            {hero ? <Image source={hero} style={{ width: "100%", height: 200 }} resizeMode="cover" accessibilityLabel="Şafak Grup temizlik" /> : null}
            <LinearGradient colors={["transparent", "rgba(6,26,58,0.88)"]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: 16, paddingTop: 50 }}>
              <Text style={{ color: C.white, fontSize: 24, fontWeight: "900", lineHeight: 29 }}>Temiz Bir Yaşam{"\n"}<Text style={{ color: C.gold }}>Daha Mutlu Yarınlar…</Text></Text>
            </LinearGradient>
          </View>
        </FadeIn>
        <View style={{ marginTop: 18 }}>
          <UpdateBanner />
          {DEMO && <DemoBanner />}
          {!DEMO && configError ? <Notice kind="warn">{configError}</Notice> : null}
          <FadeIn delay={200}><Big gold icon="calculator" title="Fiyat Hesapla" sub="Hemen teklif al" onPress={() => router.push("/fiyat")} /></FadeIn>
          <FadeIn delay={270}><Big icon="grid" title="Hizmetlerimiz" onPress={() => router.push("/hizmetler")} /></FadeIn>
          <FadeIn delay={340}><Big icon="calendar" title="Randevu Oluştur" onPress={() => router.push("/fiyat")} /></FadeIn>
          <FadeIn delay={410}><Big icon="people" title="Personel Talebi" onPress={() => router.push("/personel-talebi")} /></FadeIn>
          <FadeIn delay={450}><Big icon="ribbon" title="Belgelerimiz" sub="Ruhsat · Sertifika · Referans" onPress={() => router.push("/belgeler")} /></FadeIn>
          <FadeIn delay={480}><Big icon="heart" title="Bizi önerin" sub="Google Play · App Store" onPress={() => sendVia("share", customerInvite(config?.company))} /></FadeIn>
          {profile?.role === "yonetici" && <FadeIn delay={480}><Big icon="settings" title="Yönetim" sub="Fiyat · Fotoğraf · Rezervasyon" onPress={() => router.push("/yonetim")} /></FadeIn>}
          {isStaff && <FadeIn delay={520}><Big icon="briefcase" title="Görevlerim" sub="Personel paneli" onPress={() => router.push("/personel")} /></FadeIn>}
        </View>
      </LinearGradient>
      </ImageBackground>

      <FadeIn delay={300}>
        <Text style={{ fontSize: 20, fontWeight: "900", color: C.navy800, marginTop: 22, marginBottom: 10, paddingHorizontal: 20 }}>Hizmetlerimiz</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
          {SERVICES.map((sv) => {
            const img = imageFor(config, sv.slug);
            return (
              <PressScale key={sv.code} label={sv.title} onPress={() => router.push({ pathname: "/hizmet/[code]", params: { code: sv.code } })}
                style={{ width: 170, backgroundColor: C.white, borderRadius: 18, overflow: "hidden", shadowColor: C.navy900, shadowOpacity: 0.1, shadowRadius: 10, elevation: 3 }}>
                {img ? <Image source={img} style={{ width: 170, height: 118 }} /> : null}
                <View style={{ padding: 12, gap: 4 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><Ionicons name={sv.icon} size={16} color={C.goldDark} /><Text style={{ fontWeight: "800", color: C.navy800, flex: 1 }} numberOfLines={1}>{sv.title}</Text></View>
                  <Text style={{ color: C.muted, fontSize: 12 }} numberOfLines={2}>{sv.short}</Text>
                </View>
              </PressScale>
            );
          })}
        </ScrollView>
      </FadeIn>

      <FadeIn delay={340}>
        <Text style={{ fontSize: 20, fontWeight: "900", color: C.navy800, marginTop: 22, marginBottom: 10, paddingHorizontal: 20 }}>Halı · Koltuk · Perde · Cila</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10, paddingHorizontal: 20 }}>
          {SINGLES.map((s) => (
            <View key={s.code} style={{ width: "48.5%" }}>
            <PressScale label={s.title} onPress={() => router.push({ pathname: "/tekil/[code]", params: { code: s.code } })}
              style={{ backgroundColor: C.white, borderRadius: 16, padding: 12, gap: 6, shadowColor: C.navy900, shadowOpacity: 0.08, shadowRadius: 8, elevation: 2 }}>
              <Ionicons name={s.icon} size={24} color={C.goldDark} />
              <Text style={{ fontWeight: "800", color: C.navy800 }}>{s.title}</Text>
              <Text style={{ color: C.muted, fontSize: 13 }}>{config?.prices[`extra.${s.code}`] !== undefined ? `${formatTL(config.prices[`extra.${s.code}`])} / ${s.unitLabel}` : "Fiyat yakında"}</Text>
            </PressScale>
            </View>
          ))}
        </View>
      </FadeIn>

      <FadeIn delay={380} style={{ marginHorizontal: 20, marginTop: 22, backgroundColor: C.white, borderRadius: 18, padding: 18 }}>
        <Text style={{ fontSize: 18, fontWeight: "900", color: C.navy800, marginBottom: 10 }}>Neden Şafak Grup?</Text>
        {(["Güvenilir ve profesyonel ekip", "Anında, kalem kalem fiyat", "Kolay online randevu", "İşinizi adım adım takip", "Kurumsal personel çözümleri"]).map((t) => (
          <View key={t} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 5 }}>
            <Ionicons name="checkmark-circle" size={22} color={C.gold} /><Text style={{ color: C.ink, fontSize: 15 }}>{t}</Text>
          </View>
        ))}
      </FadeIn>

      {config && (config.company.phones.length > 0 || config.company.emails.length > 0) && (
        <FadeIn delay={420} style={{ marginHorizontal: 20, marginTop: 14, backgroundColor: C.navy800, borderRadius: 18, padding: 18, gap: 6 }}>
          <Text style={{ color: C.gold, fontWeight: "900", fontSize: 16 }}>{config.company.name}</Text>
          {config.company.phones.map((p, i) => <Text key={p} style={{ color: C.white, fontSize: 16, fontWeight: "700" }}>☎ {phoneLabel(config.company, i)}</Text>)}
          {config.company.emails.map((e) => <Text key={e} style={{ color: "#c9d5ee" }}>✉ {e}</Text>)}
        </FadeIn>
      )}
    </ScrollView>
  );
}
