import { formatTL } from "@safak/pricing";
import Link from "next/link";
import { getProfile, supabaseServer } from "@/lib/supabase/server";
import { DEMO } from "@/lib/admin-store";

export default async function Dashboard() {
  if (DEMO) return <div className="card"><p>Özet sayılar (müşteri, rezervasyon, gelir) veritabanı bağlandığında burada görünür.</p><Link href="/yonetim/fiyatlar" className="btn btn-gold btn-sm">Fiyatları düzenle</Link> <Link href="/yonetim/gorseller" className="btn btn-outline btn-sm">Fotoğraflar</Link> <Link href="/yonetim/ayarlar" className="btn btn-outline btn-sm">İletişim bilgileri</Link></div>;
  const p = await getProfile();
  const sb = await supabaseServer();
  const { data: pub } = await sb.from("settings").select("value").eq("key", "pricing_published").maybeSingle();
  if (p?.role !== "yonetici") {
    const { count } = await sb.from("bookings").select("id", { count: "exact", head: true }).eq("status", "beklemede");
    return <div className="card"><p>Bekleyen rezervasyon: <b>{count ?? 0}</b></p><Link href="/yonetim/rezervasyonlar" className="btn btn-navy btn-sm">Rezervasyonlara git</Link></div>;
  }
  const { data: d, error } = await sb.rpc("admin_dashboard");
  if (error) return <div className="notice notice-err">{error.message}</div>;
  const stats: [string, string | number, string?][] = [
    ["Toplam müşteri", d.customers], ["Toplam personel", d.staff, "/yonetim/personel"],
    ["Bekleyen rezervasyon", d.pending, "/yonetim/rezervasyonlar"], ["Onaylanan işler", d.approved, "/yonetim/rezervasyonlar"],
    ["Tamamlanan işler", d.completed], ["İptal edilen işler", d.cancelled],
    ["Bugünkü gelir", formatTL(Number(d.revenue_today)), "/yonetim/raporlar"], ["Bu ayki gelir", formatTL(Number(d.revenue_month)), "/yonetim/raporlar"],
    ["Yeni personel talebi", d.staff_requests_new, "/yonetim/personel-talepleri"], ["Bekleyen izin", d.leave_pending, "/yonetim/personel"],
    ["Onay bekleyen yorum", d.reviews_pending, "/yonetim/yorumlar"], ["Yeni mesaj", d.messages_new, "/yonetim/mesajlar"],
  ];
  return (
    <>
      {pub?.value !== true && (
        <div className="notice notice-warn">
          Tarife <b>yayında değil</b>: müşteriler fiyatları &quot;tahmini&quot; olarak görüyor. Gerçek maliyetlerinizi girdikten sonra <Link href="/yonetim/fiyatlar">Fiyatlar</Link> sayfasından yayınlayın.
        </div>
      )}
      <div className="grid grid-3">
        {stats.map(([label, value, href]) => {
          const inner = <div className="card stat"><b>{value}</b><span>{label}</span></div>;
          return href ? <Link key={label} href={href} style={{ textDecoration: "none" }}>{inner}</Link> : <div key={label}>{inner}</div>;
        })}
      </div>
      <p className="muted" style={{ fontSize: "0.85rem" }}>Gelir, &quot;tamamlandı&quot; durumundaki işlerin toplamıdır.</p>
    </>
  );
}
