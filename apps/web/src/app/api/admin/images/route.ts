import { fail, json } from "@/lib/api";
import { IMAGE_SLOTS, deleteImage, readImages, requireAdmin, uploadImage } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

export async function GET() {
  return json({ slots: IMAGE_SLOTS, images: await readImages() });
}

/** multipart/form-data: slot, file, caption (isteğe bağlı) */
export async function POST(req: Request) {
  const a = await requireAdmin(req);
  if (!a.ok) return fail(a.error, a.status);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("Dosya okunamadı.");
  }
  const file = form.get("file");
  if (!(file instanceof File)) return fail("Fotoğraf seçin.", 422);
  try {
    const img = await uploadImage(String(form.get("slot") ?? ""), file, String(form.get("caption") ?? "").slice(0, 140) || undefined);
    return json({ image: img, images: await readImages() }, 201);
  } catch (e) {
    return fail((e as Error).message, 422);
  }
}

export async function DELETE(req: Request) {
  const a = await requireAdmin(req);
  if (!a.ok) return fail(a.error, a.status);
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return fail("id gerekli");
  await deleteImage(id);
  return json({ images: await readImages() });
}
