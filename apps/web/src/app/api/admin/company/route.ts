import { body, fail, json } from "@/lib/api";
import { readCompany, requireAdmin, saveCompany, type Company } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

export async function GET() {
  return json(await readCompany());
}

export async function PUT(req: Request) {
  const a = await requireAdmin(req);
  if (!a.ok) return fail(a.error, a.status);
  const b = await body<Company>(req);
  if (!b) return fail("Geçersiz istek");
  const bad = (b.emails ?? []).find((e) => e && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
  if (bad) return fail(`Geçersiz e-posta: ${bad}`, 422);
  try {
    return json(await saveCompany(b));
  } catch (e) {
    return fail((e as Error).message, 500);
  }
}
