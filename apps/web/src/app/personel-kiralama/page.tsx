import type { Metadata } from "next";
import { PageHead, JsonLd } from "@/components/PageHead";
import { StaffRequestForm } from "@/components/StaffRequestForm";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Personel Kiralama | Kat Görevlisi, Temizlik Personeli – May Şafak Grup",
  description: "Otel, site, ofis ve işletmeler için kat görevlisi, meydancı, temizlik personeli, ekip şefi ve temizlik müdürü temini. Günlük veya aylık personel kiralama talebi oluşturun.",
  alternates: { canonical: "/personel-kiralama" },
};

export default function StaffRental() {
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Service", name: "Temizlik Personeli Kiralama", serviceType: "Personel temini", provider: { "@id": `${SITE_URL}/#isletme` }, areaServed: { "@type": "Country", name: "Türkiye" } }} />
      <PageHead title="Personel Kiralama" lead="Oteliniz, siteniz veya işletmeniz için ihtiyacınız olan temizlik personelini talep edin; size özel fiyat teklifi hazırlayalım." crumbs={[{ href: "/personel-kiralama", label: "Personel Kiralama" }]} />
      <section className="section">
        <div className="container">
          <StaffRequestForm />
        </div>
      </section>
    </>
  );
}
