// Cüzdan (uygulama içi bakiye).
// Müşteri parasını firmanın kendi hesabında bekletmek elektronik para kapsamına girer ve lisans ister.
// Bu yüzden bakiye, anlaşılan lisanslı ödeme kuruluşunun (iyzico / PayTR) cüzdan ürünüyle tutulur.
// Sağlayıcı anahtarları girilene kadar cüzdan KAPALIDIR; sahte bakiye gösterilmez.
import { fail } from "@/lib/api";
import { getRequestUser } from "@/lib/supabase/server";

export async function GET(req: Request) {
  if (!(await getRequestUser(req))) return fail("Giriş yapmalısınız.", 401);
  return fail("Cüzdan, ödeme kuruluşu anlaşmasından sonra açılacak.", 501);
}
export async function POST(req: Request) {
  if (!(await getRequestUser(req))) return fail("Giriş yapmalısınız.", 401);
  return fail("Cüzdan, ödeme kuruluşu anlaşmasından sonra açılacak.", 501);
}
