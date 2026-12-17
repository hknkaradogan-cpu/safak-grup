import type { Metadata } from "next";
import { BookingForm } from "@/components/BookingForm";
import { PageHead } from "@/components/PageHead";
import { loadPricing } from "@/lib/pricing-server";
import { getProfile } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Randevu Oluştur – May Şafak Grup", robots: { index: false } };

export default async function BookingPage() {
  const [{ prices, published }, profile] = await Promise.all([loadPricing(), getProfile()]);
  return (
    <>
      <PageHead title="Randevu Oluştur" lead="Uygun gün ve saati seçin, adresinizi girin." />
      <section className="section">
        <div className="container">
          <BookingForm prices={prices} published={published} defaultPhone={profile?.phone ?? ""} />
        </div>
      </section>
    </>
  );
}
