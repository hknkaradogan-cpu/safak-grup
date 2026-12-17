"use client";
import { useEffect, useMemo, useState } from "react";
import { CATALOG, calculateQuote, formatTL, type PriceTable } from "@safak/pricing";
import { adminFetch } from "@/components/admin/adminFetch";

interface Item { key: string; grp: string; label: string; unit: string; amount: number; sort: number }

export default function PricesAdmin() {
  const [items, setItems] = useState<Item[]>([]);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [published, setPublished] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err" | "info"; text: string } | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [newZone, setNewZone] = useState({ code: "", label: "", amount: "" });

  async function load() {
    try {
      const d = await adminFetch<{ rows: Item[]; published: boolean }>("/api/admin/prices");
      setItems(d.rows); setPublished(d.published); setEdits({});
    } catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
  }
  useEffect(() => { load(); }, []);

  const groups = useMemo(() => {
    const g = new Map<string, Item[]>();
    for (const it of items) if (!q || `${it.label} ${it.grp}`.toLocaleLowerCase("tr").includes(q.toLocaleLowerCase("tr"))) g.set(it.grp, [...(g.get(it.grp) ?? []), it]);
    return [...g.entries()];
  }, [items, q]);

  const table: PriceTable = useMemo(() => Object.fromEntries(items.map((i) => [i.key, edits[i.key] !== undefined && edits[i.key] !== "" ? Number(edits[i.key]) : Number(i.amount)])), [items, edits]);
  const preview = calculateQuote({ category: "ev", data: { residenceType: "daire", roomType: "3+1", squareMeters: 100, bathroomCount: 1, toiletCount: 1, kitchenCount: 1, salonCount: 1, bedroomCount: 3, windowCount: 6, balconyCount: 1, floor: 2, hasElevator: true, furnished: false, condition: "iyi", level: "detayli", extras: { cam: 1, balkon: 1 } } }, table, published);
  const missing = items.length ? CATALOG.filter((c) => !(c.key in table)).map((c) => c.key) : [];
  const changed = Object.entries(edits).filter(([k, v]) => v !== "" && Number(v) !== Number(items.find((i) => i.key === k)?.amount));

  async function save() {
    if (changed.some(([, v]) => !(Number(v) >= 0))) return setMsg({ kind: "err", text: "Tutarlar 0 veya daha büyük olmalı." });
    setBusy(true);
    try {
      const d = await adminFetch<{ updated: number; rows: Item[] }>("/api/admin/prices", { method: "PUT", body: JSON.stringify({ changes: changed.map(([key, v]) => ({ key, amount: Number(v) })) }) });
      setItems(d.rows); setEdits({});
      setMsg({ kind: "ok", text: `${d.updated} fiyat kaydedildi. Web sitesi ve mobil uygulama yeni fiyatları hemen kullanıyor.` });
    } catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
    setBusy(false);
  }

  async function togglePublish() {
    const next = !published;
    if (next && !confirm("Tarifeyi yayınladığınızda müşteriler fiyatları KESİN fiyat olarak görecek. Gerçek maliyetlerinizi girdiğinizden emin misiniz?")) return;
    try {
      await adminFetch("/api/admin/publish", { method: "POST", body: JSON.stringify({ published: next }) });
      setPublished(next);
      setMsg({ kind: "ok", text: next ? "Tarife yayınlandı." : "Tarife yayından kaldırıldı; fiyatlar 'tahmini' olarak gösterilecek." });
    } catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
  }

  async function addZone() {
    const code = newZone.code.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
    if (!code || !newZone.label.trim() || !(Number(newZone.amount) >= 0)) return setMsg({ kind: "err", text: "Bölge kodu, adı ve tutarı girin." });
    try {
      const d = await adminFetch<{ rows: Item[] }>("/api/admin/prices", { method: "POST", body: JSON.stringify({ key: `transport.zone.${code}`, grp: "Ulaşım", label: newZone.label.trim(), unit: "TL", amount: Number(newZone.amount) }) });
      setItems(d.rows); setNewZone({ code: "", label: "", amount: "" });
    } catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
  }

  return (
    <div className="calc-layout">
      <div className="grid">
        <div className={`notice ${published ? "notice-ok" : "notice-warn"}`} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <span>{published ? "✅ Tarife yayında – müşteriler kesin fiyat görüyor." : "⚠️ Tarife taslak – müşteriler fiyatı 'tahmini' olarak görüyor."}</span>
          <button className="btn btn-navy btn-sm" onClick={togglePublish}>{published ? "Yayından kaldır" : "Tarifeyi yayınla"}</button>
        </div>
        <input placeholder="🔍 Fiyat kalemi ara (ör. 3+1, cam, halı)" value={q} onChange={(e) => setQ(e.target.value)} />
        {missing.length > 0 && <div className="notice notice-err">Eksik fiyat kalemleri: {missing.join(", ")}</div>}
        {groups.map(([grp, list]) => (
          <section key={grp} className="card">
            <h3 style={{ fontSize: "1.05rem" }}>{grp}</h3>
            {list.map((it) => {
              const dirty = edits[it.key] !== undefined && edits[it.key] !== "" && Number(edits[it.key]) !== Number(it.amount);
              return (
                <div key={it.key} className="stepper-row">
                  <label htmlFor={it.key} style={{ flex: 1 }}>{it.label}{dirty && <span className="badge badge-gold" style={{ marginLeft: 8 }}>değişti</span>}</label>
                  <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <input id={it.key} type="number" min={0} step="any" inputMode="decimal" style={{ width: 120, padding: "8px 10px", borderColor: dirty ? "var(--gold-600)" : undefined }} value={edits[it.key] ?? String(Number(it.amount))} onChange={(e) => setEdits({ ...edits, [it.key]: e.target.value })} />
                    <span className="muted" style={{ width: 54, fontSize: "0.8rem" }}>{it.unit}</span>
                  </span>
                </div>
              );
            })}
          </section>
        ))}
        <section className="card form">
          <h3 style={{ fontSize: "1.05rem" }}>Yeni ulaşım bölgesi ekle</h3>
          <div className="row">
            <input placeholder="kod (ör. anadolu)" value={newZone.code} onChange={(e) => setNewZone({ ...newZone, code: e.target.value })} />
            <input placeholder="Görünen ad" value={newZone.label} onChange={(e) => setNewZone({ ...newZone, label: e.target.value })} />
            <input placeholder="Tutar (TL)" type="number" value={newZone.amount} onChange={(e) => setNewZone({ ...newZone, amount: e.target.value })} />
          </div>
          <button className="btn btn-outline btn-sm" onClick={addZone}>Bölge ekle</button>
        </section>
      </div>
      <aside className="card price-box">
        <h3>Önizleme</h3>
        <p className="muted" style={{ fontSize: "0.85rem" }}>3+1 daire, 100 m², detaylı + cam + balkon (kaydetmeden önce görürsünüz)</p>
        <div className="price-total">{formatTL(preview.total)}</div>
        <ul className="price-lines">{preview.lines.map((l) => <li key={l.key}><span>{l.label}</span><b>{formatTL(l.amount)}</b></li>)}</ul>
        {msg && <div className={`notice notice-${msg.kind}`} style={{ marginBottom: 10 }}>{msg.text}</div>}
        <button className="btn btn-gold btn-block" onClick={save} disabled={changed.length === 0 || busy}>{busy ? "Kaydediliyor…" : `Değişiklikleri kaydet${changed.length ? ` (${changed.length})` : ""}`}</button>
      </aside>
    </div>
  );
}
