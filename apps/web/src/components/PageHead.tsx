import Link from "next/link";

export function PageHead({ title, lead, crumbs = [] }: { title: string; lead?: string; crumbs?: { href: string; label: string }[] }) {
  const all = [{ href: "/", label: "Ana Sayfa" }, ...crumbs];
  return (
    <section className="page-head">
      <div className="container">
        <nav className="breadcrumb" aria-label="Sayfa yolu">
          {all.map((c, i) => (
            <span key={c.href}>
              {i > 0 && " › "}
              <Link href={c.href}>{c.label}</Link>
            </span>
          ))}
        </nav>
        <h1>{title}</h1>
        {lead && <p style={{ opacity: 0.9, maxWidth: 720 }}>{lead}</p>}
      </div>
    </section>
  );
}

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
