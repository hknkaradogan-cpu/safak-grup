import type { Metadata } from "next";
import { PageHead } from "@/components/PageHead";
import { SimpleForm } from "@/components/SimpleForm";
import { loadCompany } from "@/lib/pricing-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "İletişim – Şafak Grup Temizlik", description: "Şafak Grup Temizlik ile iletişime geçin: temizlik hizmeti, personel kiralama ve kurumsal teklif talepleriniz için bize yazın.", alternates: { canonical: "/iletisim" } };

export default async function Contact() {
  const c = await loadCompany();
  return (
    <>
      <PageHead title="İletişim" lead="Sorularınız ve teklif talepleriniz için bize ulaşın." crumbs={[{ href: "/iletisim", label: "İletişim" }]} />
      <section className="section">
        <div className="container calc-layout">
          <div className="card">
            <SimpleForm
              endpoint="/api/contact"
              submitLabel="Mesajı gönder"
              successText="Mesajınız alındı, en kısa sürede dönüş yapacağız."
              fields={[{ name: "name", label: "Ad soyad", required: true }, { name: "phone", label: "Telefon", type: "tel" }, { name: "email", label: "E-posta", type: "email" }, { name: "message", label: "Mesajınız", type: "textarea", required: true }]}
            />
          </div>
          <aside className="card">
            <h3>İletişim bilgileri</h3>
            {c.phone && <p>☎ <a href={`tel:${c.phone.replace(/\s/g, "")}`}>{c.phone}</a></p>}
            {c.whatsapp && <p>💬 <a href={`https://wa.me/${c.whatsapp.replace(/\D/g, "")}`}>WhatsApp</a></p>}
            {c.email && <p>✉ <a href={`mailto:${c.email}`}>{c.email}</a></p>}
            {c.address && <p>📍 {c.address}</p>}
            {!c.phone && !c.email && !c.address && <p className="muted">İletişim bilgileri yönetici panelinden eklenecek.</p>}
          </aside>
        </div>
      </section>
    </>
  );
}
