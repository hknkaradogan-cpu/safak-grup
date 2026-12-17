"use client";
import { useCallback, useEffect, useState } from "react";
import { formatTL } from "@safak/pricing";
import { supabaseBrowser } from "@/lib/supabase/client";
import { CATEGORY_LABEL, STATUS_BADGE, STATUS_LABEL, fmtDate } from "@/lib/labels";

interface Row {
  id: string; code: string; category: string; total: number; price_published: boolean; day: string; status: string; payment_status: string;
  city: string; district: string; address: string; phone: string; note: string | null; price_lines: { label: string; amount: number }[];
  time_slots: { label: string } | null; profiles: { full_name: string | null } | null;
  booking_assignments: { staff_id: string; profiles: { full_name: string | null } | null }[];
  booking_photos: { id: number; kind: string; area: string; storage_path: string }[];
}
interface Staff { id: string; full_name: string | null; role: string }

export default function BookingsAdmin() {
  const sb = supabaseBrowser();
  const [rows, setRows] = useState<Row[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [filter, setFilter] = useState("beklemede");
  const [open, setOpen] = useState<string>();
  const [photos, setPhotos] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    let q = sb.from("bookings").select("*, time_slots(label), profiles!bookings_customer_id_fkey(full_name), booking_assignments(staff_id, profiles(full_name)), booking_photos(id, kind, area, storage_path)").order("day").limit(200);
    if (filter !== "hepsi") q = q.eq("status", filter);
    const { data, error } = await q;
    if (error) alert(error.message);
    setRows((data as unknown as Row[]) ?? []);
  }, [filter, sb]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    sb.from("profiles").select("id, full_name, role").in("role", ["personel", "ekip_sefi"]).order("full_name").then(({ data }) => setStaff((data as Staff[]) ?? []));
  }, [sb]);

  async function setStatus(id: string, status: string) {
    const { error } = await sb.from("bookings").update({ status }).eq("id", id);
    if (error) return alert(error.message);
    load();
  }
  async function setTotal(r: Row) {
    const v = prompt("Kesin fiyat (TL):", String(Number(r.total)));
    if (v === null || !(Number(v) >= 0)) return;
    const { error } = await sb.from("bookings").update({ total: Number(v), price_published: true }).eq("id", r.id);
    if (error) return alert(error.message);
    load();
  }
  async function assign(id: string, staffId: string) {
    if (!staffId) return;
    const { error } = await sb.from("booking_assignments").insert({ booking_id: id, staff_id: staffId });
    if (error) alert(error.message);
    load();
  }
  async function unassign(id: string, staffId: string) {
    await sb.from("booking_assignments").delete().eq("booking_id", id).eq("staff_id", staffId);
    load();
  }
  async function showPhotos(r: Row) {
    const out: Record<string, string> = {};
    for (const p of r.booking_photos) {
      const { data } = await sb.storage.from("is-fotograflari").createSignedUrl(p.storage_path, 600);
      if (data) out[p.storage_path] = data.signedUrl;
    }
    setPhotos(out);
  }

  return (
    <>
      <div className="chips">
        {["beklemede", "onaylandi", "basladi", "tamamlandi", "iptal", "hepsi"].map((s) => (
          <button key={s} className="chip" aria-pressed={filter === s} onClick={() => setFilter(s)}>{s === "hepsi" ? "Hepsi" : STATUS_LABEL[s]}</button>
        ))}
      </div>
      {rows.length === 0 && <p className="muted">Kayıt yok.</p>}
      {rows.map((r) => (
        <article key={r.id} className="card">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <div>
              <b>#{r.code} · {CATEGORY_LABEL[r.category]}</b> <span className={`badge ${STATUS_BADGE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
              <div className="muted" style={{ fontSize: "0.9rem" }}>{fmtDate(r.day)} · {r.time_slots?.label} · {r.profiles?.full_name ?? "—"} · <a href={`tel:${r.phone}`}>{r.phone}</a></div>
              <div style={{ fontSize: "0.9rem" }}>{r.address}, {r.district}/{r.city}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <b>{formatTL(Number(r.total))}</b> {!r.price_published && <span className="badge badge-warn">tahmini</span>}
              <div><button className="btn btn-outline btn-sm" onClick={() => setTotal(r)}>Kesin fiyat gir</button></div>
            </div>
          </div>
          {r.note && <p className="notice notice-info" style={{ margin: "10px 0" }}>Not: {r.note}</p>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 10 }}>
            {r.status === "beklemede" && <button className="btn btn-navy btn-sm" onClick={() => setStatus(r.id, "onaylandi")}>Onayla</button>}
            {r.status !== "iptal" && r.status !== "tamamlandi" && <button className="btn btn-outline btn-sm" onClick={() => confirm("İptal edilsin mi?") && setStatus(r.id, "iptal")}>İptal et</button>}
            <select style={{ width: "auto", padding: "6px 10px" }} defaultValue="" onChange={(e) => { assign(r.id, e.target.value); e.target.value = ""; }}>
              <option value="">+ Personel ata</option>
              {staff.filter((s) => !r.booking_assignments.some((a) => a.staff_id === s.id)).map((s) => <option key={s.id} value={s.id}>{s.full_name ?? s.id.slice(0, 8)}</option>)}
            </select>
            {r.booking_assignments.map((a) => (
              <span key={a.staff_id} className="badge">👤 {a.profiles?.full_name ?? "Personel"} <button onClick={() => unassign(r.id, a.staff_id)} style={{ border: 0, background: "none", cursor: "pointer" }} aria-label="Atamayı kaldır">✕</button></span>
            ))}
            <button className="btn btn-outline btn-sm" onClick={() => setOpen(open === r.id ? undefined : r.id)}>{open === r.id ? "Gizle" : "Detay"}</button>
          </div>
          {open === r.id && (
            <div style={{ marginTop: 12 }}>
              <ul className="price-lines">{r.price_lines.map((l, i) => <li key={i}><span>{l.label}</span><b>{formatTL(l.amount)}</b></li>)}</ul>
              <p className="muted">Ödeme durumu: {r.payment_status}</p>
              {r.booking_photos.length > 0 && <button className="btn btn-outline btn-sm" onClick={() => showPhotos(r)}>İş fotoğraflarını göster ({r.booking_photos.length})</button>}
              <div className="grid grid-3" style={{ marginTop: 10 }}>
                {r.booking_photos.filter((p) => photos[p.storage_path]).map((p) => (
                  <figure key={p.id} style={{ margin: 0 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photos[p.storage_path]} alt={p.kind === "once" ? "İş öncesi" : "İş sonrası"} style={{ borderRadius: 10 }} />
                    <figcaption className="muted">{p.area} · {p.kind === "once" ? "Öncesi" : "Sonrası"}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          )}
        </article>
      ))}
    </>
  );
}
