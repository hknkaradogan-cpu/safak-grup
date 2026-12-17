import type { Metadata } from "next";
import { PageHead } from "@/components/PageHead";
import { SimpleForm } from "@/components/SimpleForm";
import { loadCompany } from "@/lib/pricing-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "İletişim – May Şafak Grup Temizlik", description: "May Şafak Grup Temizlik ile iletişime geçin: temizlik hizmeti, personel kiralama ve kurumsal teklif talepleriniz için bize yazın.", alternates: { canonical: "/iletisim" } };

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
            {c.phones.map((p, i) => <p key={p}>☎ {c.phoneNames?.[i] ? <b>{c.phoneNames[i]}: </b> : null}<a href={`tel:${p.replace(/[^\d+]/g, "")}`}>{p}</a></p>)}
            {c.whatsapp && <p>💬 <a href={`https://wa.me/${c.whatsapp.replace(/\D/g, "")}`}>WhatsApp</a></p>}
            {c.emails.map((e) => <p key={e}>✉ <a href={`mailto:${e}`}>{e}</a></p>)}
            {c.address && <p>📍 {c.address}</p>}
            {!c.phones.length && !c.emails.length && !c.address && <p className="muted">İletişim bilgileri yönetici panelinden eklenecek.</p>}
          </aside>
        </div>
      </section>
    </>
  );
}
