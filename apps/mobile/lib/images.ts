// Varsayılan illüstrasyonlar: yönetici fotoğraf yükleyene kadar bunlar görünür.
import type { ImageSourcePropType } from "react-native";

export const DEFAULT_IMAGES: Record<string, ImageSourcePropType> = {
  hero: require("../assets/images/hero.jpg"),
  "ev-daire-temizligi": require("../assets/images/ev.jpg"),
  "otel-temizligi": require("../assets/images/kurumsal/otel-temizligi.jpg"),
  "insaat-sonrasi-temizlik": require("../assets/images/insaat.jpg"),
  "rezidans-site-temizligi": require("../assets/images/kurumsal/apartman-rezidans.jpg"),
  "ofis-kurumsal-temizlik": require("../assets/images/ofis.jpg"),
  "ozel-temizlik-hizmetleri": require("../assets/images/kurumsal/ozel-temizlik.jpg"),
  personel: require("../assets/images/kurumsal/ek-personel.jpg"),
  "hali-yikama": require("../assets/images/hali.jpg"),
  "koltuk-yikama": require("../assets/images/koltuk.jpg"),
  "perde-yikama": require("../assets/images/perde.jpg"),
  "zemin-cilalama": require("../assets/images/cila.jpg"),
  "detayli-temizlik": require("../assets/images/detayli.jpg"),
  yardimci: require("../assets/images/yardimci.jpg"),
};
