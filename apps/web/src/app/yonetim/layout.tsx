import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/supabase/server";
import { DEMO } from "@/lib/admin-store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Yönetim Paneli – May Şafak Grup", robots: { index: false, follow: false } };

const LINKS = [
  ["/yonetim", "Özet", false],
  ["/yonetim/rezervasyonlar", "Rezervasyonlar", false],
  ["/yonetim/personel-talepleri", "Personel talepleri", false],
  ["/yonetim/fiyatlar", "Fiyatlar", true],
  ["/yonetim/gorseller", "Fotoğraflar", true],
  ["/yonetim/belgeler", "Belgelerimiz", true],
  ["/yonetim/personel", "Personel & izin", false],
  ["/yonetim/yorumlar", "Yorumlar", true],
  ["/yonetim/mesajlar", "Mesajlar & başvurular", true],
  ["/yonetim/raporlar", "Raporlar", true],
  ["/yonetim/ayarlar", "Ayarlar & takvim", true],
  ["/yonetim/hesap", "Hesabım (şifre)", true],
] as const;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const p = DEMO ? { role: "yonetici" as const } : await getProfile();
  if (!p) redirect("/giris?sonra=/yonetim");
  if (p.role !== "yonetici" && p.role !== "ekip_sefi") redirect("/hesabim");
  const isAdmin = p.role === "yonetici";
  return (
    <div className="container admin">
      <div>
        <h1 style={{ fontSize: "1.6rem", marginBottom: 4 }}>Yönetim Paneli</h1>
        <span className="badge badge-gold">{isAdmin ? "Yönetici" : "Ekip şefi"}</span>
      </div>
      {DEMO && <div className="notice notice-warn">Önizleme modu (yalnızca yerel geliştirme): veritabanı bağlı değil, değişiklikler bellekte tutulur. Canlı sitede giriş ve yönetici yetkisi zorunludur.</div>}
      <nav className="admin-nav" aria-label="Yönetim menüsü">
        {LINKS.filter(([, , adminOnly]) => isAdmin || !adminOnly).map(([href, label]) => (
          <Link key={href} href={href}>{label}</Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
