import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { BRAND, SITE_URL, SLOGAN } from "@/lib/site";
import { getProfile } from "@/lib/supabase/server";
import { loadCompany } from "@/lib/pricing-server";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "May Şafak Grup Temizlik | Profesyonel Temizlik ve Personel Hizmetleri", template: "%s" },
  description:
    "May Şafak Grup Temizlik: ev, daire, otel, inşaat sonrası, rezidans ve ofis temizliği. Evinizi tanımlayın, fiyatınızı anında görün, online randevu alın; işletmeniz için personel kiralayın.",
  applicationName: BRAND,
  keywords: ["May Şafak Grup", "May Şafak Grup Temizlik", "temizlik şirketi", "ev temizliği", "ofis temizliği", "inşaat sonrası temizlik", "otel temizliği", "personel kiralama"],
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "tr_TR", siteName: BRAND, title: "May Şafak Grup Temizlik", description: SLOGAN },
  robots: { index: true, follow: true },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } : undefined,
};

export const viewport: Viewport = { themeColor: "#0a2554", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [profile, company] = await Promise.all([getProfile().catch(() => null), loadCompany()]);
  const org = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${SITE_URL}/#isletme`,
    name: "May Şafak Grup Temizlik Hizmetleri",
    alternateName: "MAY ŞAFAK GRUP",
    slogan: SLOGAN,
    url: SITE_URL,
    ...(company.phones[0] ? { telephone: company.phones[0] } : {}),
    ...(company.emails[0] ? { email: company.emails[0] } : {}),
    ...(company.address ? { address: { "@type": "PostalAddress", streetAddress: company.address, addressLocality: company.city, addressCountry: "TR" } } : {}),
    areaServed: { "@type": "Country", name: "Türkiye" },
  };
  return (
    <html lang="tr">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
        <Header loggedIn={Boolean(profile)} role={profile?.role} />
        <main>{children}</main>
        <Footer company={company} />
      </body>
    </html>
  );
}
