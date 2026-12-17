// Sepetim: eklenen hizmetler. Her hizmet için ayrı randevu (adres, tarih, güvenli ödeme) oluşturulur.
import { useCallback, useEffect, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Image, ScrollView, Text, View } from "react-native";
import { calculateQuote, formatTL } from "@safak/pricing";
import { Btn, Card, H, Muted } from "@/components/ui";
import { getCart, onCartChanged, removeFromCart, setPendingCartItem, type CartItem } from "@/lib/cart";
import { category16 } from "@/lib/catalog16";
import { useApp } from "@/lib/store";
import { C } from "@/lib/theme";

const EMPTY = require("../assets/images/services/ev-temizligi.webp"); // eslint-disable-line @typescript-eslint/no-require-imports

export default function Cart() {
  const { config, setDraft } = useApp();
  const [items, setItems] = useState<CartItem[]>([]);
  const load = useCallback(() => { getCart().then(setItems); }, []);
  useFocusEffect(load);
  useEffect(() => onCartChanged(load), [load]);
  const priced = items.map((it) => ({ it, q: config ? calculateQuote(it.input, config.prices, config.published) : null }));
  const total = priced.reduce((t, p) => t + (p.q?.total ?? 0), 0);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {items.length === 0 ? (
        <Card style={{ alignItems: "center" }}>
          <Image source={EMPTY} style={{ width: "100%", height: 170, borderRadius: 14 }} resizeMode="cover" />
          <H icon="cart">Sepetiniz boş</H>
          <Muted>Hizmet sayfalarındaki "Sepete ekle" ile birden fazla hizmeti burada toplayabilirsiniz.</Muted>
          <Btn kind="gold" icon="grid" title="Hizmetlere göz at" onPress={() => router.push("/hizmetler")} style={{ marginTop: 10, alignSelf: "stretch" }} />
        </Card>
      ) : (
        <>
          {priced.map(({ it, q }) => {
            const c = category16(it.slug);
            return (
              <Card key={it.id} style={{ flexDirection: "row", gap: 12 }}>
                {c ? <Image source={c.image} style={{ width: 84, height: 84, borderRadius: 12 }} /> : null}
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontWeight: "900", color: C.navy800 }}>{it.title}</Text>
                  <Muted>{it.summary}</Muted>
                  <Text style={{ fontWeight: "900", color: C.navy800 }}>{q && !q.missingPrices.length ? formatTL(q.total) : "Teklifle"}</Text>
                  <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
                    <Btn kind="gold" icon="calendar" title="Randevu al" onPress={() => { setPendingCartItem(it.id); setDraft(it.input); router.push("/rezervasyon"); }} style={{ flex: 1, minHeight: 40, paddingVertical: 6 }} />
                    <Btn kind="outline" icon="trash" title="Çıkar" onPress={() => removeFromCart(it.id)} style={{ minHeight: 40, paddingVertical: 6 }} />
                  </View>
                </View>
              </Card>
            );
          })}
          <Card style={{ backgroundColor: C.navy800 }}>
            <Text style={{ color: "#c7d6fb" }}>Sepet toplamı ({items.length} hizmet)</Text>
            <Text style={{ color: C.white, fontSize: 28, fontWeight: "900" }}>{formatTL(total)}</Text>
            <Text style={{ color: "#c7d6fb" }}>Her hizmet için ayrı gün/saat seçip güvenli ödemeyle randevu oluşturursunuz; randevusu alınan hizmet sepetten düşer.</Text>
          </Card>
        </>
      )}
    </ScrollView>
  );
}
