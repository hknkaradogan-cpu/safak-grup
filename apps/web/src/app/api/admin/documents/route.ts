import { fail, json } from "@/lib/api";
import { deleteDocument, readDocuments, requireAdmin, uploadDocument } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

/** multipart/form-data: title, file (JPG/PNG/WEBP/PDF) */
export async function POST(req: Request) {
  const a = await requireAdmin(req);
  if (!a.ok) return fail(a.error, a.status);
  let form: FormData;
  try { form = await req.formData(); } catch { return fail("Dosya okunamadı."); }
  const file = form.get("file");
  if (!(file instanceof File)) return fail("Belge seçin.", 422);
  try {
    await uploadDocument(String(form.get("title") ?? ""), file);
    return json({ documents: await readDocuments() }, 201);
  } catch (e) {
    return fail((e as Error).message, 422);
  }
}

export async function DELETE(req: Request) {
  const a = await requireAdmin(req);
  if (!a.ok) return fail(a.error, a.status);
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return fail("id gerekli");
  await deleteDocument(id);
  return json({ documents: await readDocuments() });
}
