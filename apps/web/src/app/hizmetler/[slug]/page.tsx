import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SERVICES, SITE_URL } from "@/lib/site";
import { JsonLd, PageHead } from "@/components/PageHead";
import { imageFor, loadImages } from "@/lib/pricing-server";

export function generateStaticParams() {
  return SERVICES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = SERVICES.find((x) => x.slug === slug);
  if (!s) return {};
  return { title: s.seoTitle, description: s.seoDescription, alternates: { canonical: `/hizmetler/${s.slug}` }, openGraph: { title: s.seoTitle, description: s.seoDescription } };
}

export default async function ServiceDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = SERVICES.find((x) => x.slug === slug);
  if (!s) notFound();
  const photo = imageFor(await loadImages(), s.slug);
  const calcHref = s.category === "ozel" ? "/fiyat-hesapla?k=ozel" : `/fiyat-hesapla?k=${s.category}`;
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: s.title,
          serviceType: s.title,
          description: s.seoDescription,
          provider: { "@id": `${SITE_URL}/#isletme` },
          areaServed: { "@type": "Country", name: "Türkiye" },
          url: `${SITE_URL}/hizmetler/${s.slug}`,
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: s.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />
      <PageHead title={s.title} lead={s.short} crumbs={[{ href: "/hizmetler", label: "Hizmetler" }, { href: `/hizmetler/${s.slug}`, label: s.title }]} />
      <section className="section">
        <div className="container calc-layout">
          <article>
            {photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt={s.title} style={{ width: "100%", borderRadius: 16, marginBottom: 20, aspectRatio: "16/9", objectFit: "cover" }} />
            )}
            <p style={{ fontSize: "1.05rem" }}>{s.intro}</p>
            <h2>Hizmete neler dahil?</h2>
            <ul className="checks">
              {s.includes.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
            <h2 style={{ marginTop: 32 }}>Nasıl çalışır?</h2>
            <ol>
              {s.steps.map((i) => (
                <li key={i} style={{ marginBottom: 6 }}>
                  {i}
                </li>
              ))}
            </ol>
            <h2 style={{ marginTop: 32 }}>Sık sorulan sorular</h2>
            <div className="faq">
              {s.faq.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p style={{ marginTop: 10, marginBottom: 0 }}>{f.a}</p>
                </details>
              ))}
            </div>
          </article>
          <aside className="card price-box">
            <h3>{s.category === "ozel" ? "Keşif ve teklif isteyin" : "Fiyatınızı hemen hesaplayın"}</h3>
            <p className="muted">
              {s.category === "ozel" ? "Alanınızı tanıtın, ekibimiz sizinle iletişime geçsin." : "Bilgilerinizi girin, fiyatın nasıl oluştuğunu kalem kalem görün."}
            </p>
            <Link href={calcHref} className="btn btn-gold btn-block">
              {s.category === "ozel" ? "Teklif İste" : "Fiyat Hesapla"}
            </Link>
            {(s.category === "otel" || s.category === "rezidans" || s.category === "ofis") && (
              <Link href="/personel-kiralama" className="btn btn-outline btn-block" style={{ marginTop: 10 }}>
                Personel talep et
              </Link>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
