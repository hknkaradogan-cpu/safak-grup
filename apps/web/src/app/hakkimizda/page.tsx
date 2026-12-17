import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/PageHead";
import { SLOGAN } from "@/lib/site";

export const metadata: Metadata = { title: "Hakkımızda – May Şafak Grup Temizlik", description: "May Şafak Grup; ev, otel, inşaat, site ve kurumsal temizlik ile personel temini hizmetlerini tek platformda sunan profesyonel temizlik markasıdır.", alternates: { canonical: "/hakkimizda" } };

export default function About() {
  return (
    <>
      <PageHead title="Hakkımızda" lead={SLOGAN} crumbs={[{ href: "/hakkimizda", label: "Hakkımızda" }]} />
      <section className="section">
        <div className="container" style={{ maxWidth: 820 }}>
          <p style={{ fontSize: "1.08rem" }}>
            May Şafak Grup, evlerden otellere, şantiyelerden plazalara kadar her ölçekte temizlik ihtiyacına profesyonel çözüm sunmak için kuruldu. Amacımız, temizlik hizmeti almayı fiyatı belli, randevusu kolay ve süreci takip edilebilir bir deneyime dönüştürmek.
          </p>
          <h2>Nasıl çalışıyoruz?</h2>
          <p>Müşterilerimiz evlerini veya işletmelerini kendileri tanımlar, fiyatın hangi kalemlerden oluştuğunu açıkça görür ve uygun saatte randevu oluşturur. Ekiplerimiz işe başlarken ve bitirirken durumu sisteme işler; siz de işinizin hangi aşamada olduğunu anlık olarak takip edersiniz.</p>
          <h2>Değerlerimiz</h2>
          <ul className="checks"><li>Şeffaf fiyat</li><li>Güvenilir ve eğitimli ekip</li><li>Kişisel verilere saygı (KVKK)</li><li>Zamanında hizmet</li></ul>
          <p style={{ marginTop: 24 }}><Link href="/fiyat-hesapla" className="btn btn-gold">Fiyat Hesapla</Link></p>
        </div>
      </section>
    </>
  );
}
