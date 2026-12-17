import type { Metadata } from "next";
import { PageHead } from "@/components/PageHead";

export const metadata: Metadata = { title: "KVKK Aydınlatma Metni – May Şafak Grup", alternates: { canonical: "/kvkk" } };

// NOT: Bu metin bir taslaktır. Yayından önce şirket unvanı, adresi ve VERBİS bilgileriyle
// bir hukuk danışmanına kontrol ettirin.
export default function Kvkk() {
  return (
    <>
      <PageHead title="KVKK Aydınlatma Metni" crumbs={[{ href: "/kvkk", label: "KVKK" }]} />
      <section className="section">
        <div className="container" style={{ maxWidth: 820 }}>
          <div className="notice notice-warn" style={{ marginBottom: 20 }}>Taslak metin – yayından önce şirket bilgileriyle güncellenmeli ve hukuki kontrolden geçirilmelidir.</div>
          <h2>Veri sorumlusu</h2>
          <p>6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında veri sorumlusu May Şafak Grup Temizlik Hizmetleri&apos;dir (unvan ve adres bilgisi eklenecek).</p>
          <h2>İşlenen kişisel veriler</h2>
          <p>Ad soyad, telefon, e-posta, hizmet adresi, konut bilgileri, randevu ve ödeme kayıtları; personel için ayrıca iş takibi kayıtları ve iş fotoğrafları.</p>
          <h2>İşleme amaçları</h2>
          <p>Temizlik hizmetinin planlanması ve yerine getirilmesi, fiyat teklifinin hazırlanması, randevu ve iş durumu bildirimlerinin gönderilmesi, yasal yükümlülüklerin yerine getirilmesi.</p>
          <h2>Hukuki sebep</h2>
          <p>KVKK m.5/2-c (sözleşmenin kurulması ve ifası), m.5/2-ç (hukuki yükümlülük) ve m.5/2-f (meşru menfaat). Pazarlama iletişimi yalnızca açık rızanızla yapılır.</p>
          <h2>Aktarım</h2>
          <p>Veriler; hizmetin ifası için görevli personelimizle, SMS/e-posta ve ödeme hizmet sağlayıcılarıyla ve yetkili kamu kurumlarıyla, amaçla sınırlı olarak paylaşılır. Barındırma hizmeti yurt dışında olabilir; bu durumda KVKK m.9 hükümlerine uyulur.</p>
          <h2>Haklarınız</h2>
          <p>KVKK m.11 uyarınca verilerinize erişme, düzeltme, silinmesini isteme ve itiraz etme haklarına sahipsiniz. Taleplerinizi iletişim sayfamızdan iletebilirsiniz.</p>
        </div>
      </section>
    </>
  );
}
