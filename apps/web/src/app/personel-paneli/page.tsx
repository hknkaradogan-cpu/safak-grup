import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StaffPanel } from "@/components/StaffPanel";
import { SignOut } from "@/components/SignOut";
import { getProfile } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Personel Paneli – May Şafak Grup", robots: { index: false } };

export default async function StaffPage() {
  const p = await getProfile();
  if (!p) redirect("/giris?sonra=/personel-paneli");
  if (p.role !== "personel" && p.role !== "ekip_sefi" && p.role !== "yonetici") redirect("/hesabim");
  return (
    <section className="section">
      <div className="container">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
          <h1 style={{ fontSize: "1.6rem", margin: 0 }}>Görevlerim</h1>
          <SignOut />
        </div>
        <StaffPanel userId={p.id} />
      </div>
    </section>
  );
}
