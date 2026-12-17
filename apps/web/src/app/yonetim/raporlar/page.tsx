"use client";
import { useEffect, useMemo, useState } from "react";
import { formatTL } from "@safak/pricing";
import { supabaseBrowser } from "@/lib/supabase/client";
import { CATEGORY_LABEL, STATUS_LABEL } from "@/lib/labels";

interface B { total: number; status: string; category: string; day: string; updated_at: string }

export default function Reports() {
  const [rows, setRows] = useState<B[]>([]);
  const [year, setYear] = useState(new Date().getFullYear());
  useEffect(() => {
    supabaseBrowser().from("bookings").select("total, status, category, day, updated_at").gte("day", `${year}-01-01`).lte("day", `${year}-12-31`).then(({ data }) => setRows((data as B[]) ?? []));
  }, [year]);
  const done = rows.filter((r) => r.status === "tamamlandi");
  const byMonth = useMemo(() => {
    const m = Array.from({ length: 12 }, () => ({ count: 0, revenue: 0 }));
    for (const r of done) { const i = Number(r.day.slice(5, 7)) - 1; m[i].count++; m[i].revenue += Number(r.total); }
    return m;
  }, [done]);
  const byCat = useMemo(() => {
    const m: Record<string, { count: number; revenue: number }> = {};
    for (const r of done) { m[r.category] ??= { count: 0, revenue: 0 }; m[r.category].count++; m[r.category].revenue += Number(r.total); }
    return Object.entries(m).sort((a, b) => b[1].revenue - a[1].revenue);
  }, [done]);
  const max = Math.max(1, ...byMonth.map((m) => m.revenue));
  const byStatus = rows.reduce<Record<string, number>>((a, r) => ({ ...a, [r.status]: (a[r.status] ?? 0) + 1 }), {});

  function csv() {
    const lines = ["ay,is_sayisi,gelir_tl", ...byMonth.map((m, i) => `${year}-${String(i + 1).padStart(2, "0")},${m.count},${m.revenue}`)];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = `safak-grup-rapor-${year}.csv`;
    a.click();
  }

  return (
    <>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <select value={year} onChange={(e) => setYear(Number(e.target.value))} style={{ width: "auto" }}>{[0, 1, 2].map((i) => <option key={i}>{new Date().getFullYear() - i}</option>)}</select>
        <button className="btn btn-outline btn-sm" onClick={csv}>CSV indir</button>
      </div>
      <section className="card">
        <h3>Aylık gelir ({year}) – tamamlanan işler</h3>
        <div style={{ display: "grid", gap: 6 }}>
          {byMonth.map((m, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "48px 1fr 130px", gap: 8, alignItems: "center", fontSize: "0.88rem" }}>
              <span>{new Date(year, i, 1).toLocaleDateString("tr-TR", { month: "short" })}</span>
              <span style={{ background: "var(--line)", borderRadius: 6, height: 14 }}><span style={{ display: "block", height: 14, borderRadius: 6, width: `${(m.revenue / max) * 100}%`, background: "var(--navy-700)" }} /></span>
              <span style={{ textAlign: "right" }}>{formatTL(m.revenue)} · {m.count} iş</span>
            </div>
          ))}
        </div>
      </section>
      <div className="grid grid-2">
        <section className="card"><h3>Hizmet türüne göre</h3><ul className="price-lines">{byCat.map(([c, v]) => <li key={c}><span>{CATEGORY_LABEL[c]} ({v.count})</span><b>{formatTL(v.revenue)}</b></li>)}</ul></section>
        <section className="card"><h3>Durumlara göre</h3><ul className="price-lines">{Object.entries(byStatus).map(([s, n]) => <li key={s}><span>{STATUS_LABEL[s]}</span><b>{n}</b></li>)}</ul></section>
      </div>
    </>
  );
}
