import { body, fail, json } from "@/lib/api";
import { addPriceItem, readPrices, requireAdmin, updatePrices } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const a = await requireAdmin(req);
  if (!a.ok) return fail(a.error, a.status);
  return json(await readPrices());
}

/** Toplu fiyat güncelleme: { changes: [{ key, amount }] } */
export async function PUT(req: Request) {
  const a = await requireAdmin(req);
  if (!a.ok) return fail(a.error, a.status);
  const b = await body<{ changes: { key: string; amount: number }[] }>(req);
  if (!Array.isArray(b?.changes)) return fail("Geçersiz istek");
  try {
    const n = await updatePrices(b.changes.map((c) => ({ key: String(c.key), amount: Number(c.amount) })), a.userId);
    return json({ updated: n, ...(await readPrices()) });
  } catch (e) {
    return fail((e as Error).message, 500);
  }
}

/** Yeni kalem (ör. yeni ulaşım bölgesi): { key, grp, label, unit, amount } */
export async function POST(req: Request) {
  const a = await requireAdmin(req);
  if (!a.ok) return fail(a.error, a.status);
  const b = await body<{ key: string; grp: string; label: string; unit: string; amount: number }>(req);
  if (!b?.key || !b.label || !(Number(b.amount) >= 0)) return fail("Anahtar, ad ve tutar zorunludur.", 422);
  try {
    await addPriceItem({ key: b.key, grp: b.grp || "Diğer", label: b.label.slice(0, 120), unit: b.unit || "TL", amount: Number(b.amount) });
    return json(await readPrices(), 201);
  } catch (e) {
    return fail((e as Error).message, 400);
  }
}
