// Favorilerim: kalp ile işaretlenen hizmetler
import { useCallback, useEffect, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Image, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Btn, Card, H, Muted, PressScale } from "@/components/ui";
import { getFavorites, onCartChanged, toggleFavorite } from "@/lib/cart";
import { CATEGORIES16 } from "@/lib/catalog16";
import { C } from "@/lib/theme";

export default function Favorites() {
  const [fav, setFav] = useState<string[]>([]);
  const load = useCallback(() => { getFavorites().then(setFav); }, []);
  useFocusEffect(load);
  useEffect(() => onCartChanged(load), [load]);
  const list = CATEGORIES16.filter((c) => fav.includes(c.slug));
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {list.length === 0 ? (
        <Card style={{ alignItems: "center" }}>
          <Ionicons name="heart-outline" size={56} color={C.gold} />
          <H>Henüz favoriniz yok</H>
          <Muted>Hizmet sayfasının sağ üstündeki kalbe dokunarak favorilere ekleyebilirsiniz.</Muted>
          <Btn kind="gold" icon="grid" title="Hizmetlere göz at" onPress={() => router.push("/hizmetler")} style={{ marginTop: 10, alignSelf: "stretch" }} />
        </Card>
      ) : list.map((c) => (
        <View key={c.slug} style={{ marginBottom: 12 }}>
          <PressScale label={c.title} onPress={() => router.push({ pathname: "/servis/[slug]", params: { slug: c.slug } })} style={{ backgroundColor: C.white, borderRadius: 18, overflow: "hidden", flexDirection: "row", alignItems: "center" }}>
            <Image source={c.image} style={{ width: 110, height: 90 }} />
            <Text style={{ flex: 1, fontWeight: "900", color: C.navy800, paddingHorizontal: 12 }}>{c.title}</Text>
            <Ionicons name="heart" size={24} color={C.gold} style={{ padding: 12 }} onPress={() => toggleFavorite(c.slug)} accessibilityLabel="Favorilerden çıkar" />
          </PressScale>
        </View>
      ))}
    </ScrollView>
  );
}
