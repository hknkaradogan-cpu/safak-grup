// Mobil uygulama açılışta tarifeyi ve şirket bilgisini buradan alır.
import { json } from "@/lib/api";
import { loadCompany, loadPricing } from "@/lib/pricing-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const [pricing, company] = await Promise.all([loadPricing(), loadCompany()]);
  return json({ ...pricing, company, paymentsEnabled: Boolean(process.env.PAYMENT_PROVIDER) });
}
