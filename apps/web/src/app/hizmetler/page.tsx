import Link from "next/link";
import type { Metadata } from "next";
import { SERVICES } from "@/lib/site";
import { PageHead } from "@/components/PageHead";

export const metadata: Metadata = {
  title: "Temizlik Hizmetlerimiz – May Şafak Grup Temizlik",
  description: "Ev, daire, otel, inşaat sonrası, rezidans, site, ofis ve özel alan temizliği. May Şafak Grup temizlik hizmetlerinin tamamı ve online fiyat hesaplama.",
  alternates: { canonical: "/hizmetler" },
};

export default function Services() {
  return (
    <>
      <PageHead title="Hizmetlerimiz" lead="İhtiyacınıza uygun hizmeti seçin; her kategorinin kendi fiyat hesaplama formu vardır." crumbs={[{ href: "/hizmetler", label: "Hizmetler" }]} />
      <section className="section">
        <div className="container grid grid-2">
          {SERVICES.map((s) => (
            <Link key={s.slug} href={`/hizmetler/${s.slug}`} className="card" style={{ textDecoration: "none" }}>
              <div style={{ fontSize: 30 }} aria-hidden>
                {s.icon}
              </div>
              <h2 style={{ fontSize: "1.25rem", marginTop: 8 }}>{s.title}</h2>
              <p className="muted">{s.short}</p>
              <span className="badge">Detaylar →</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
