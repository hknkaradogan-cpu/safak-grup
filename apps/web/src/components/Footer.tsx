import Link from "next/link";
import { SERVICES, SLOGAN } from "@/lib/site";

export function Footer({ company }: { company: { phone: string; email: string; address: string; whatsapp: string } }) {
  return (
    <footer className="footer">
      <div className="container grid grid-3">
        <div>
          <h4>ŞAFAK GRUP</h4>
          <p>{SLOGAN}</p>
          {company.phone && (
            <p>
              <a href={`tel:${company.phone.replace(/\s/g, "")}`}>☎ {company.phone}</a>
            </p>
          )}
          {company.email && (
            <p>
              <a href={`mailto:${company.email}`}>✉ {company.email}</a>
            </p>
          )}
          {company.address && <p>{company.address}</p>}
        </div>
        <div>
          <h4>Hizmetler</h4>
          <ul>
            {SERVICES.map((s) => (
              <li key={s.slug}>
                <Link href={`/hizmetler/${s.slug}`}>{s.title}</Link>
              </li>
            ))}
            <li>
              <Link href="/personel-kiralama">Personel Kiralama</Link>
            </li>
          </ul>
        </div>
        <div>
          <h4>Kurumsal</h4>
          <ul>
            <li><Link href="/hakkimizda">Hakkımızda</Link></li>
            <li><Link href="/referanslar">Referanslarımız</Link></li>
            <li><Link href="/insan-kaynaklari">İnsan Kaynakları</Link></li>
            <li><Link href="/iletisim">İletişim</Link></li>
            <li><Link href="/kvkk">KVKK Aydınlatma Metni</Link></li>
          </ul>
          <h4 style={{ marginTop: 16 }}>Mobil uygulama</h4>
          <div className="store-badges" aria-label="Mobil uygulamalar yakında">
            <span className="store-badge">Yakında<b>App Store</b></span>
            <span className="store-badge">Yakında<b>Google Play</b></span>
          </div>
        </div>
      </div>
      <div className="container bottom">
        <span>© {new Date().getFullYear()} Şafak Grup Temizlik Hizmetleri</span>
        <span>
          <Link href="/kvkk">Gizlilik ve KVKK</Link>
        </span>
      </div>
    </footer>
  );
}
