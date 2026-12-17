import { body, fail, json } from "@/lib/api";
import { requireAdmin, setPublished } from "@/lib/admin-store";

export async function POST(req: Request) {
  const a = await requireAdmin(req);
  if (!a.ok) return fail(a.error, a.status);
  const b = await body<{ published: boolean }>(req);
  if (typeof b?.published !== "boolean") return fail("Geçersiz istek");
  await setPublished(b.published);
  return json({ published: b.published });
}
