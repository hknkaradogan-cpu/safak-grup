// Oturum çerezini her istekte yeniler ve panelleri giriş yapmamış kullanıcılardan korur.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  const p = request.nextUrl.pathname;
  if (!data.user && (p.startsWith("/yonetim") || p.startsWith("/personel-paneli") || p.startsWith("/hesabim") || p.startsWith("/rezervasyon"))) {
    const to = request.nextUrl.clone();
    to.pathname = "/giris";
    to.searchParams.set("sonra", p + request.nextUrl.search);
    return NextResponse.redirect(to);
  }
  return response;
}

export const config = {
  matcher: ["/yonetim/:path*", "/personel-paneli/:path*", "/hesabim/:path*", "/rezervasyon/:path*", "/giris"],
};
