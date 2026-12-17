// Hizmet detay sayfası (16 hizmetin her biri): kapak fotoğrafı, yöneticinin eklediği ek fotoğraflar,
// açıklama, avantajlar, fiyat hesaplama, sepete ekleme ve randevu (adres ve tarih seçimi randevu ekranında).
import { useCallback, useEffect, useMemo, useState } from "react";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { calculateQuote, formatTL, type QuoteInput } from "@safak/pricing";
import { FadeIn } from "@/components/fx";
import { Btn, Card, H, Muted, Notice, Stepper } from "@/components/ui";
import { absUrl } from "@/lib/api";
import { addToCart, getFavorites, onCartChanged, setPendingCartItem, toggleFavorite } from "@/lib/cart";
import { category16 } from "@/lib/catalog16";
import { singleByCode } from "@/lib/services";
import { useApp } from "@/lib/store";
import { C } from "@/lib/theme";

export default function ServicePage() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const cat = category16(slug);
  const { config, setDraft } = useApp();
  const single = cat?.target.type === "tekil" ? singleByCode(cat.target.code) : undefined;
  const [qty, setQty] = useState(single?.start ?? 1);
  const [fav, setFav] = useState(false);
  const [msg, setMsg] = useState("");
  const loadFav = useCallback(() => { getFavorites().then((l) => setFav(l.includes(slug))); }, [slug]);
  useEffect(() => { loadFav(); return onCartChanged(loadFav); }, [loadFav]);
  const input: QuoteInput | null = single ? { category: "tekil", data: { service: single.code, quantity: qty } } : null;
  const q = useMemo(() => (input && config ? calculateQuote(input, config.prices, config.published) : null), [config, qty]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!cat) return <View style={{ padding: 16 }}><Notice kind="err">Hizmet bulunamadı.</Notice></View>;

  // Yöneticinin bu hizmete yüklediği fotoğraflar: ilki kapak olur, diğerleri galeride
  const uploads = (config?.images ?? []).filter((i) => i.slot === cat.slug).map((i) => ({ uri: absUrl(i.url) }));
  const cover = uploads[0] ?? cat.image;
  const gallery = uploads.length ? [cat.image, ...uploads.slice(1)] : [];
  const unit = single ? config?.prices[single.priceKey] : undefined;
  const summary = single ? `${qty} ${single.unitLabel}` : "";

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
      <Stack.Screen options={{ title: cat.title, headerRight: () => (
        <Pressable accessibilityRole="button" accessibilityLabel={fav ? "Favorilerden çıkar" : "Favorilere ekle"} onPress={async () => setFav(await toggleFavorite(cat.slug))} style={{ padding: 8 }}>
          <Ionicons name={fav ? "heart" : "heart-outline"} size={24} color={C.gold} />
        </Pressable>
      ) }} />
      <Image source={cover} style={{ width: "100%", aspectRatio: 4 / 3, maxHeight: 320 }} resizeMode="cover" accessibilityLabel={cat.title} />
      <View style={{ padding: 16, marginTop: -28 }}>
        <FadeIn>
          <Card>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: C.navy800, alignItems: "center", justifyContent: "center" }}><Ionicons name={cat.icon} size={22} color={C.gold} /></View>
              <Text style={{ flex: 1, fontSize: 22, fontWeight: "900", color: C.navy800 }}>{cat.title}</Text>
            </View>
            {single ? <View style={{ alignSelf: "flex-start", backgroundColor: "#fff4d1", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, marginTop: 10 }}><Text style={{ fontWeight: "900", color: C.navy800, fontSize: 17 }}>{unit !== undefined ? `${formatTL(unit)} / ${single.unitLabel}` : "Fiyat teklifle"}</Text></View> : null}
            <Text style={{ color: C.ink, marginTop: 10, lineHeight: 21 }}>{cat.intro}</Text>
          </Card>
        </FadeIn>
        <Card>
          <H icon="ribbon">Avantajlar</H>
          {cat.benefits.map((t) => <View key={t} style={{ flexDirection: "row", gap: 10, alignItems: "center", paddingVertical: 4 }}><Ionicons name="star" size={18} color={C.gold} /><Text style={{ color: C.ink, flex: 1 }}>{t}</Text></View>)}
          <View style={{ height: 8 }} />
          <H icon="checkmark-done">Neler dahil?</H>
          {cat.includes.map((t) => <View key={t} style={{ flexDirection: "row", gap: 10, alignItems: "center", paddingVertical: 4 }}><Ionicons name="checkmark-circle" size={18} color={C.ok} /><Text style={{ color: C.ink, flex: 1 }}>{t}</Text></View>)}
        </Card>
        {gallery.length > 0 && (
          <Card>
            <H icon="images">Çalışmalarımızdan</H>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {gallery.map((g, i) => <Image key={i} source={g} style={{ width: 200, height: 150, borderRadius: 12 }} />)}
            </ScrollView>
          </Card>
        )}
        <Card>
          <H icon="calculator">Fiyat ve randevu</H>
          {single && input ? (
            <>
              <Stepper label={single.unitLabel === "m²" ? "Alan (m²)" : single.unitLabel === "saat" ? "Kaç saat? (8 = tam gün)" : single.unitLabel === "kat" ? "Kat sayısı" : single.unitLabel === "pencere" ? "Pencere sayısı" : single.unitLabel === "oturak" ? "Oturak sayısı" : "Adet"} value={qty} min={single.min} max={single.max} step={single.step} onChange={setQty} />
              <View style={{ backgroundColor: C.navy800, borderRadius: 16, padding: 16, marginTop: 6 }}>
                <Text style={{ color: "#c7d6fb" }}>{summary} × {unit !== undefined ? formatTL(unit) : "?"}</Text>
                <Text style={{ color: C.white, fontSize: 30, fontWeight: "900" }}>{q && !q.missingPrices.length ? formatTL(q.total) : "Teklifle"}</Text>
                <Text style={{ color: "#c7d6fb" }}>{config?.published ? "Güncel tarife" : "Tahmini fiyat · kesin fiyat randevu onayında"}</Text>
              </View>
              <Btn kind="gold" icon="calendar" title="Randevu oluştur" style={{ marginTop: 12 }} disabled={!q || q.total <= 0}
                onPress={() => { setPendingCartItem(null); setDraft(input); router.push("/rezervasyon"); }} />
              <Btn kind="outline" icon="cart" title="Sepete ekle" style={{ marginTop: 8 }}
                onPress={async () => { await addToCart({ slug: cat.slug, title: cat.title, input, summary }); setMsg("Sepete eklendi."); }} />
              {msg ? <Notice kind="ok">{msg} <Text style={{ fontWeight: "800", textDecorationLine: "underline" }} onPress={() => router.push("/sepet")}>Sepete git</Text></Notice> : null}
            </>
          ) : cat.target.type === "sihirbaz" ? (
            <>
              <Muted>Bu hizmetin fiyatı alanınızın özelliklerine göre kalem kalem hesaplanır.</Muted>
              <Btn kind="gold" icon="calculator" title="Fiyatını hesapla" style={{ marginTop: 10 }} onPress={() => router.push({ pathname: "/fiyat", params: { k: cat.target.type === "sihirbaz" ? cat.target.k : "ev", ...(cat.target.type === "sihirbaz" && cat.target.seviye ? { seviye: cat.target.seviye } : {}) } })} />
            </>
          ) : null}
        </Card>
      </View>
    </ScrollView>
  );
}
