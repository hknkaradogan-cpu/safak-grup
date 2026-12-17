// Logo + MAY ŞAFAK GRUP yazısı (giriş, yönetim ve personel ekranlarının üstünde)
import { Image, Text, View } from "react-native";
import { C } from "@/lib/theme";

const LOGO = require("../assets/images/logo.png"); // eslint-disable-line @typescript-eslint/no-require-imports

export function BrandBar({ sub }: { sub?: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 }}>
      <Image source={LOGO} style={{ width: 52, height: 52, borderRadius: 12 }} accessibilityLabel="May Şafak Grup logosu" />
      <View>
        <Text style={{ fontSize: 18, fontWeight: "900", color: C.navy800, letterSpacing: 0.5 }}>MAY <Text style={{ color: C.goldDark }}>ŞAFAK</Text> GRUP</Text>
        <Text style={{ color: C.muted, fontSize: 12 }}>{sub ?? "Temizlik ve Personel Hizmetleri"}</Text>
      </View>
    </View>
  );
}
