import type { Metadata } from "next";
import type { ServiceCategory } from "@safak/pricing";
import { Calculator } from "@/components/Calculator";
import { PageHead } from "@/components/PageHead";
import { loadPricing } from "@/lib/pricing-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Online Temizlik Fiyatı Hesapla – May Şafak Grup Temizlik",
  description: "Evinizin oda tipi, metrekare, cam, banyo ve balkon sayısını girin; May Şafak Grup temizlik fiyatınızı kalem kalem anında görün ve online randevu oluşturun.",
  alternates: { canonical: "/fiyat-hesapla" },
};

const CATS: ServiceCategory[] = ["ev", "otel", "insaat", "rezidans", "ofis", "ozel"];

export default async function PricePage({ searchParams }: { searchParams: Promise<{ k?: string }> }) {
  const k = (await searchParams).k as ServiceCategory | undefined;
  const { prices, published, zones, error } = await loadPricing();
  return (
    <>
      <PageHead title="Fiyat Hesapla" lead="Bilgilerinizi girin; fiyatın nasıl oluştuğunu kalem kalem görün." crumbs={[{ href: "/fiyat-hesapla", label: "Fiyat Hesapla" }]} />
      <section className="section">
        <div className="container">
          {error && <div className="notice notice-err" style={{ marginBottom: 16 }}>{error}</div>}
          <Calculator prices={prices} published={published} zones={zones} initialCategory={k && CATS.includes(k) ? k : undefined} />
        </div>
      </section>
    </>
  );
}
