import Link from "next/link";
import { SERVICES, SLOGAN } from "@/lib/site";
import { imageFor, loadCompany, loadImages } from "@/lib/pricing-server";
import { Icon } from "@/components/Icon";
import { StoreBadges } from "@/components/StoreBadges";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [images, company] = await Promise.all([loadImages(), loadCompany()]);
  const hero = imageFor(images, "hero");
  const bg = imageFor(images, "arka-plan");
  return (
    <>
      <section className="hero" style={bg ? { backgroundImage: `linear-gradient(160deg, rgba(6,26,58,.92), rgba(15,50,114,.78)), url("${bg}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>
        <div className="container">
          <div className="reveal">
            <p className="slogan">{SLOGAN}</p>
            <h1>
              Profesyonel <span>Temizlik</span> Hizmetleri
            </h1>
            <p className="lead">Ev, otel, inşaat, ofis ve daha fazlası için May Şafak Grup her zaman yanınızda. Evinizi tanımlayın, fiyatınızı anında görün.</p>
            <div className="hero-actions">
              <Link href="/fiyat-hesapla" className="btn btn-gold">
                <Icon name="calc" size={20} /> Hemen Fiyat Hesapla
              </Link>
              <Link href="/hizmetler" className="btn btn-ghost">
                Hizmetleri İncele <Icon name="arrow" size={18} />
              </Link>
            </div>
            <ul className="checks">
              <li>Profesyonel temizlik</li>
              <li>Güvenilir ekip</li>
              <li>Hızlı randevu</li>
              <li>Şeffaf, kalem kalem fiyat</li>
            </ul>
          </div>
          <div className="hero-card">
            {hero && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={hero} alt="May Şafak Grup temizlik ekibi" className="hero-photo" />
            )}
            <h3>Neden May Şafak Grup?</h3>
            <ul className="checks">
              <li>Güvenilir ve profesyonel ekip</li>
              <li>Anında fiyat hesaplama</li>
              <li>Kolay online randevu</li>
              <li>İş takibi: talep → onay → temizlik</li>
              <li>Kurumsal personel çözümleri</li>
            </ul>
            <Link href="/personel-kiralama" className="btn btn-gold btn-block" style={{ marginTop: 18 }}>
              İşletmeniz için personel talep edin
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="center">Hizmetlerimiz</h2>
          <p className="center muted">Her hizmetin kendi fiyat hesaplama formu vardır.</p>
          <div className="grid grid-6" style={{ marginTop: 24 }}>
            {SERVICES.map((s) => (
              <Link key={s.slug} href={`/hizmetler/${s.slug}`} className="card service-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageFor(images, s.slug)} alt={s.title} className="service-photo" loading="lazy" />
                <strong>{s.title}</strong>
                <span className="muted" style={{ fontSize: "0.85rem" }}>
                  {s.short}
                </span>
              </Link>
            ))}
            <Link href="/personel-kiralama" className="card service-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageFor(images, "personel")} alt="Personel temini" className="service-photo" loading="lazy" />
              <strong>Personel Temini</strong>
              <span className="muted" style={{ fontSize: "0.85rem" }}>
                Otel ve işletmeler için personel.
              </span>
            </Link>
          </div>
        </div>
      </section>

      <section className="section band">
        <div className="container">
          <h2 className="center">3 adımda temiz bir ev</h2>
          <div className="grid grid-3" style={{ marginTop: 24 }}>
            {[
              ["1", "Evinizi tanımlayın", "Oda tipi, metrekare, cam, banyo ve balkon sayısını girin."],
              ["2", "Fiyatınızı görün", "Fiyatın hangi kalemlerden oluştuğunu tek tek görün."],
              ["3", "Randevu oluşturun", "Takvimden uygun gün ve saati seçin, işinizi adım adım takip edin."],
            ].map(([n, t, d]) => (
              <div className="card" key={n}>
                <span className="badge badge-gold">Adım {n}</span>
                <h3 style={{ marginTop: 10 }}>{t}</h3>
                <p style={{ opacity: 0.85 }}>{d}</p>
              </div>
            ))}
          </div>
          <p className="center" style={{ marginTop: 24 }}>
            <Link href="/fiyat-hesapla" className="btn btn-gold">
              Fiyat Hesapla
            </Link>
          </p>
        </div>
      </section>

      <section className="section band">
        <div className="container app-band">
          <div>
            <h2>May Şafak Grup uygulamasını indirin</h2>
            <p style={{ opacity: 0.88 }}>Fiyatınızı hesaplayın, randevunuzu alın, işinizi adım adım ve fotoğraflarıyla takip edin.</p>
            <StoreBadges play={company.playStoreUrl} ios={company.appStoreUrl} />
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageFor(images, "personel")} alt="May Şafak Grup ekibi" loading="lazy" />
        </div>
      </section>

      <section className="section">
        <div className="container grid grid-3">
          {([
            ["home", "Tüm temizlik hizmetleri", "Konuttan endüstriyel alanlara tek adres."],
            ["shield", "Kişisel verileriniz korunur", "Adres ve iletişim bilgileriniz KVKK'ya uygun işlenir."],
            ["clock", "Hızlı randevu", "Müsait saatleri anında görün, dolu saatler seçilemez."],
            ["team", "Profesyonel ekip", "Görev, fotoğraf ve iş takibi olan ekipler."],
            ["chart", "Şeffaf fiyat", "Her kalemi ayrı görün, sürpriz ücret yok."],
            ["phone", "Mobil uygulama", "Android ve iOS uygulamasıyla randevunuzu cebinizden takip edin."],
          ] as const).map(([i, t, d]) => (
            <div className="card feature reveal" key={t}>
              <span className="feature-ico"><Icon name={i} size={26} color="#0a2554" /></span>
              <h3 style={{ fontSize: "1.1rem", marginTop: 12 }}>{t}</h3>
              <p className="muted" style={{ margin: 0 }}>
                {d}
              </p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
