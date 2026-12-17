// Mobil uygulama açılışta tarifeyi ve şirket bilgisini buradan alır.
import { json } from "@/lib/api";
import { loadCompany, loadImages, loadPricing } from "@/lib/pricing-server";
import { DEMO } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const [pricing, company, images] = await Promise.all([loadPricing(), loadCompany(), loadImages()]);
  return json({ ...pricing, company, images, demo: DEMO, paymentsEnabled: Boolean(process.env.PAYMENT_PROVIDER) });
}
