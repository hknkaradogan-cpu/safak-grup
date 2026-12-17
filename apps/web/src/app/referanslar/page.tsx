import type { Metadata } from "next";
import { PageHead } from "@/components/PageHead";
import { isConfigured, supabaseServer } from "@/lib/supabase/server";
import { loadImages } from "@/lib/pricing-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Referanslarımız ve Müşteri Yorumları – Şafak Grup", description: "Şafak Grup Temizlik müşterilerinin gerçek değerlendirmeleri.", alternates: { canonical: "/referanslar" } };

export default async function References() {
  let reviews: { id: number; rating: number; comment: string | null; display_name: string | null; created_at: string }[] = [];
  if (isConfigured) {
    const sb = await supabaseServer();
    const { data } = await sb.from("reviews").select("id, rating, comment, display_name, created_at").eq("approved", true).order("created_at", { ascending: false }).limit(30);
    reviews = data ?? [];
  }
  const gallery = (await loadImages()).filter((i) => i.slot === "galeri");
  return (
    <>
      <PageHead title="Referanslarımız" lead="Yalnızca hizmet almış müşterilerimizin onaylanmış yorumları yayınlanır." crumbs={[{ href: "/referanslar", label: "Referanslar" }]} />
      <section className="section">
        <div className="container">
          {reviews.length === 0 ? (
            <div className="card center"><p className="muted" style={{ margin: 0 }}>Henüz yayınlanmış müşteri yorumu yok. İlk yorumlar hizmetlerimiz tamamlandıkça burada yer alacak.</p></div>
          ) : (
            <div className="grid grid-3">
              {reviews.map((r) => (
                <figure key={r.id} className="card" style={{ margin: 0 }}>
                  <div aria-label={`${r.rating} yıldız`} style={{ color: "var(--gold-600)" }}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</div>
                  {r.comment && <blockquote style={{ margin: "8px 0" }}>{r.comment}</blockquote>}
                  <figcaption className="muted">{r.display_name ?? "Şafak Grup müşterisi"}</figcaption>
                </figure>
              ))}
            </div>
          )}
          {gallery.length > 0 && (
            <>
              <h2 style={{ marginTop: 40 }}>Çalışmalarımızdan</h2>
              <div className="grid grid-3">
                {gallery.map((g) => (
                  <figure key={g.id} className="card" style={{ margin: 0, padding: 8 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={g.url} alt={g.caption ?? "Şafak Grup çalışma fotoğrafı"} loading="lazy" style={{ borderRadius: 10, aspectRatio: "4/3", objectFit: "cover", width: "100%" }} />
                    {g.caption && <figcaption className="muted" style={{ padding: "8px 4px 2px" }}>{g.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
