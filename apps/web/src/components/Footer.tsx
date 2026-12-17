import Link from "next/link";
import type { Company } from "@/lib/admin-store";
import { SERVICES } from "@/lib/site";

const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, "")}`;

export function Footer({ company }: { company: Company }) {
  const hasContact = company.phones.length || company.emails.length || company.address || company.whatsapp;
  return (
    <footer className="footer">
      <div className="container grid grid-3">
        <div>
          <h4>{company.name || "ŞAFAK GRUP"}</h4>
          <p>{company.slogan}</p>
          {company.phones.map((p) => (
            <p key={p} style={{ margin: "0 0 6px" }}><a href={tel(p)}>☎ {p}</a></p>
          ))}
          {company.whatsapp && <p style={{ margin: "0 0 6px" }}><a href={`https://wa.me/${company.whatsapp.replace(/\D/g, "")}`}>💬 WhatsApp</a></p>}
          {company.emails.map((e) => (
            <p key={e} style={{ margin: "0 0 6px" }}><a href={`mailto:${e}`}>✉ {e}</a></p>
          ))}
          {company.address && <p>📍 {company.address}{company.city ? `, ${company.city}` : ""}</p>}
          {!hasContact && <p className="muted" style={{ color: "#8fa0c2" }}>İletişim bilgileri yönetim panelinden eklenecek.</p>}
        </div>
        <div>
          <h4>Hizmetler</h4>
          <ul>
            {SERVICES.map((s) => (
              <li key={s.slug}><Link href={`/hizmetler/${s.slug}`}>{s.title}</Link></li>
            ))}
            <li><Link href="/personel-kiralama">Personel Kiralama</Link></li>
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
        <span>© {new Date().getFullYear()} {company.name || "Şafak Grup"} Temizlik Hizmetleri</span>
        <span><Link href="/kvkk">Gizlilik ve KVKK</Link></span>
      </div>
    </footer>
  );
}
