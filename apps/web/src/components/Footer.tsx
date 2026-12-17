import Link from "next/link";
import type { Company } from "@/lib/admin-store";
import { SERVICES } from "@/lib/site";
import { StoreBadges } from "./StoreBadges";

const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, "")}`;

export function Footer({ company }: { company: Company }) {
  const hasContact = company.phones.length || company.emails.length || company.address || company.whatsapp;
  return (
    <footer className="footer">
      <div className="container grid grid-3">
        <div>
          <h4>{company.name || "MAY ŞAFAK GRUP"}</h4>
          <p>{company.slogan}</p>
          {company.phones.map((p, i) => (
            <p key={p} style={{ margin: "0 0 6px" }}><a href={tel(p)}>☎ {company.phoneNames?.[i] ? `${company.phoneNames[i]} · ` : ""}{p}</a></p>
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
          <StoreBadges play={company.playStoreUrl} ios={company.appStoreUrl} />
        </div>
      </div>
      <div className="container bottom">
        <span>© {new Date().getFullYear()} {company.name || "May Şafak Grup"} Temizlik Hizmetleri</span>
        <span><Link href="/kvkk">Gizlilik ve KVKK</Link></span>
      </div>
    </footer>
  );
}
