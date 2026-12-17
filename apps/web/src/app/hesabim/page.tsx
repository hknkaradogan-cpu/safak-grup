import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MyBookings } from "@/components/MyBookings";
import { SignOut } from "@/components/SignOut";
import { getProfile } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hesabım – May Şafak Grup", robots: { index: false } };

export default async function Account() {
  const p = await getProfile();
  if (!p) redirect("/giris?sonra=/hesabim");
  return (
    <section className="section">
      <div className="container">
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, alignItems: "center", marginBottom: 20 }}>
          <div>
            <h1 style={{ fontSize: "1.8rem" }}>Merhaba{p.full_name ? `, ${p.full_name}` : ""}</h1>
            <p className="muted" style={{ margin: 0 }}>Randevularınızı ve iş durumunu buradan takip edin.</p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {(p.role === "yonetici" || p.role === "ekip_sefi") && <Link href="/yonetim" className="btn btn-navy btn-sm">Yönetim paneli</Link>}
            {(p.role === "personel" || p.role === "ekip_sefi") && <Link href="/personel-paneli" className="btn btn-navy btn-sm">Personel paneli</Link>}
            <Link href="/fiyat-hesapla" className="btn btn-gold btn-sm">Yeni randevu</Link>
            <SignOut />
          </div>
        </div>
        <MyBookings />
      </div>
    </section>
  );
}
