import { json } from "@/lib/api";
import { readDocuments } from "@/lib/admin-store";

export const dynamic = "force-dynamic";
export async function GET() {
  return json({ documents: (await readDocuments()).map(({ path: _p, ...d }) => d) });
}
