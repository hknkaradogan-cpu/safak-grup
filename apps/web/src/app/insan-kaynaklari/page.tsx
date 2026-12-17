import type { Metadata } from "next";
import { STAFF_POSITIONS } from "@safak/pricing";
import { PageHead } from "@/components/PageHead";
import { SimpleForm } from "@/components/SimpleForm";

export const metadata: Metadata = { title: "İnsan Kaynakları | Temizlik Personeli İş İlanları – May Şafak Grup", description: "May Şafak Grup ailesine katılın. Kat görevlisi, temizlik personeli, ekip şefi ve diğer pozisyonlar için iş başvurusu yapın.", alternates: { canonical: "/insan-kaynaklari" } };

export default function HR() {
  return (
    <>
      <PageHead title="İnsan Kaynakları" lead="Güvenilir, düzenli ve profesyonel bir ekibin parçası olun." crumbs={[{ href: "/insan-kaynaklari", label: "İnsan Kaynakları" }]} />
      <section className="section">
        <div className="container calc-layout">
          <div className="card">
            <h2 style={{ fontSize: "1.2rem" }}>İş başvurusu</h2>
            <SimpleForm
              endpoint="/api/job-applications"
              submitLabel="Başvurumu gönder"
              successText="Başvurunuz alındı. Uygun pozisyon olduğunda sizinle iletişime geçeceğiz."
              fields={[
                { name: "fullName", label: "Ad soyad", required: true },
                { name: "phone", label: "Cep telefonu", type: "tel", required: true },
                { name: "city", label: "Şehir" },
                { name: "position", label: "Pozisyon", type: "select", options: STAFF_POSITIONS.map((p) => p.label) },
                { name: "experience", label: "Deneyiminiz", type: "textarea" },
              ]}
            />
          </div>
          <aside className="card">
            <h3>Neden May Şafak Grup?</h3>
            <ul className="checks"><li>Düzenli iş planı</li><li>Mobil uygulama ile görev takibi</li><li>Ekip içinde gelişim</li></ul>
          </aside>
        </div>
      </section>
    </>
  );
}
