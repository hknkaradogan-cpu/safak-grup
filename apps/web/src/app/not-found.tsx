import Link from "next/link";
export default function NotFound() {
  return (
    <section className="section"><div className="container center"><h1>Sayfa bulunamadı</h1><Link href="/" className="btn btn-gold">Ana sayfaya dön</Link></div></section>
  );
}
