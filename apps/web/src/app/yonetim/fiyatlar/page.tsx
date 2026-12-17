"use client";
import { useEffect, useMemo, useState } from "react";
import { CATALOG, calculateQuote, formatTL, type PriceTable } from "@safak/pricing";
import { supabaseBrowser } from "@/lib/supabase/client";

interface Item { key: string; grp: string; label: string; unit: string; amount: number; sort: number; updated_at: string }

export default function PricesAdmin() {
  const sb = supabaseBrowser();
  const [items, setItems] = useState<Item[]>([]);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [published, setPublished] = useState(false);
  const [msg, setMsg] = useState("");
  const [newZone, setNewZone] = useState({ code: "", label: "", amount: "" });

  async function load() {
    const [{ data }, { data: s }] = await Promise.all([
      sb.from("price_items").select("*").order("sort"),
      sb.from("settings").select("value").eq("key", "pricing_published").maybeSingle(),
    ]);
    setItems((data as Item[]) ?? []);
    setPublished(s?.value === true);
    setEdits({});
  }
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const groups = useMemo(() => {
    const g = new Map<string, Item[]>();
    for (const it of items) g.set(it.grp, [...(g.get(it.grp) ?? []), it]);
    return [...g.entries()];
  }, [items]);

  const table: PriceTable = useMemo(() => Object.fromEntries(items.map((i) => [i.key, edits[i.key] !== undefined ? Number(edits[i.key]) : Number(i.amount)])), [items, edits]);
  const preview = calculateQuote({ category: "ev", data: { residenceType: "daire", roomType: "3+1", squareMeters: 100, bathroomCount: 1, toiletCount: 1, kitchenCount: 1, salonCount: 1, bedroomCount: 3, windowCount: 6, balconyCount: 1, floor: 2, hasElevator: true, furnished: false, condition: "iyi", level: "detayli", extras: { cam: 1, balkon: 1 } } }, table, published);
  const missing = CATALOG.filter((c) => !(c.key in table)).map((c) => c.key);

  async function save() {
    const changed = Object.entries(edits).filter(([k, v]) => v !== "" && Number(v) !== Number(items.find((i) => i.key === k)?.amount));
    if (changed.some(([, v]) => !(Number(v) >= 0))) return setMsg("Tutarlar 0 veya daha büyük olmalı.");
    for (const [key, v] of changed) {
      const { error } = await sb.from("price_items").update({ amount: Number(v) }).eq("key", key);
      if (error) return setMsg(`Hata (${key}): ${error.message}`);
    }
    setMsg(`${changed.length} fiyat güncellendi. Web sitesi ve mobil uygulama yeni fiyatları hemen kullanır.`);
    load();
  }

  async function togglePublish() {
    const next = !published;
    if (next && !confirm("Tarifeyi yayınladığınızda müşteriler fiyatları KESİN fiyat olarak görecek. Gerçek maliyetlerinizi girdiğinizden emin misiniz?")) return;
    const { error } = await sb.from("settings").update({ value: next }).eq("key", "pricing_published");
    if (error) return setMsg(error.message);
    setPublished(next);
    setMsg(next ? "Tarife yayınlandı." : "Tarife yayından kaldırıldı; fiyatlar 'tahmini' olarak gösterilecek.");
  }

  async function addZone() {
    const code = newZone.code.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
    if (!code || !newZone.label.trim() || !(Number(newZone.amount) >= 0)) return setMsg("Bölge kodu, adı ve tutarı girin.");
    const { error } = await sb.from("price_items").insert({ key: `transport.zone.${code}`, grp: "Ulaşım", label: newZone.label.trim(), unit: "TL", amount: Number(newZone.amount), sort: 500 });
    if (error) return setMsg(error.message);
    setNewZone({ code: "", label: "", amount: "" });
    load();
  }

  return (
    <div className="calc-layout">
      <div className="grid">
        <div className={`notice ${published ? "notice-ok" : "notice-warn"}`} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <span>{published ? "✅ Tarife yayında – müşteriler kesin fiyat görüyor." : "⚠️ Tarife taslak – müşteriler fiyatı 'tahmini' olarak görüyor."}</span>
          <button className="btn btn-navy btn-sm" onClick={togglePublish}>{published ? "Yayından kaldır" : "Tarifeyi yayınla"}</button>
        </div>
        {missing.length > 0 && <div className="notice notice-err">Eksik fiyat kalemleri: {missing.join(", ")}</div>}
        {groups.map(([grp, list]) => (
          <section key={grp} className="card">
            <h3 style={{ fontSize: "1.05rem" }}>{grp}</h3>
            {list.map((it) => (
              <div key={it.key} className="stepper-row">
                <label htmlFor={it.key} style={{ flex: 1 }}>{it.label}</label>
                <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <input id={it.key} type="number" min={0} step="any" inputMode="decimal" style={{ width: 120, padding: "8px 10px" }} value={edits[it.key] ?? String(Number(it.amount))} onChange={(e) => setEdits({ ...edits, [it.key]: e.target.value })} />
                  <span className="muted" style={{ width: 54, fontSize: "0.8rem" }}>{it.unit}</span>
                </span>
              </div>
            ))}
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
        {msg && <div className="notice notice-info" style={{ marginBottom: 10 }}>{msg}</div>}
        <button className="btn btn-gold btn-block" onClick={save} disabled={Object.keys(edits).length === 0}>Değişiklikleri kaydet</button>
      </aside>
    </div>
  );
}
