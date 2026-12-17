// Eski bağlantılar: /tekil/<kod> → /servis/<hizmet> (16 hizmetin detay sayfası)
import { Redirect, useLocalSearchParams } from "expo-router";
import { categoryForSingle } from "@/lib/catalog16";

export default function SingleRedirect() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const c = categoryForSingle(code);
  return <Redirect href={c ? { pathname: "/servis/[slug]", params: { slug: c.slug } } : "/hizmetler"} />;
}
