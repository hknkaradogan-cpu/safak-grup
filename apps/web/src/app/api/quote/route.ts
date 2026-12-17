// Sunucu tarafı fiyat hesaplama: kesin tutar her zaman burada hesaplanır.
import { calculateQuote, type QuoteInput } from "@safak/pricing";
import { body, fail, json } from "@/lib/api";
import { loadPricing } from "@/lib/pricing-server";

export async function POST(req: Request) {
  const input = await body<QuoteInput>(req);
  if (!input?.category || !input.data) return fail("Geçersiz istek");
  const { prices, published, error } = await loadPricing();
  if (error) return fail(error, 503);
  return json(calculateQuote(input, prices, published));
}
