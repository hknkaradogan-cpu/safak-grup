// Yönetim uygulaması: yönetici girişi yapılmadıysa giriş ekranına, yönetim dışı bir sayfaya gidilirse panele yönlendirir.
import { router, usePathname } from "expo-router";
import { useEffect } from "react";
import { useApp } from "@/lib/store";
import { ADMIN_APP, ADMIN_PATHS } from "@/lib/variant";

export function AdminAppGate() {
  const path = usePathname();
  const { profile } = useApp();
  const isAdmin = profile?.role === "yonetici";
  useEffect(() => {
    if (!ADMIN_APP) return;
    const t = setTimeout(() => {
      if (!isAdmin) { if (!path.startsWith("/giris")) router.replace({ pathname: "/giris", params: { tur: "yonetici" } }); }
      else if (!ADMIN_PATHS.some((p) => path === p || path.startsWith(p + "/")) || path.startsWith("/giris")) router.replace("/yonetim");
    }, 400);
    return () => clearTimeout(t);
  }, [path, isAdmin]);
  return null;
}
