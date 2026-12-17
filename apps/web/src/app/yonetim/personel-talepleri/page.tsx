"use client";
import { useCallback, useEffect, useState } from "react";
import { STAFF_POSITIONS, formatTL } from "@safak/pricing";
import { supabaseBrowser } from "@/lib/supabase/client";
import { fmtDate, fmtDateTime } from "@/lib/labels";

const POS = Object.fromEntries(STAFF_POSITIONS.map((p) => [p.code, p.label]));
const ST: Record<string, string> = { yeni: "Yeni", teklif_verildi: "Teklif verildi", onaylandi: "Onaylandı", reddedildi: "Reddedildi", tamamlandi: "Tamamlandı" };

interface Req {
  id: string; company_name: string; contact_name: string; phone: string; email: string | null; positions: { position: string; count: number }[];
  city: string; district: string; start_date: string; duration_value: number; duration_unit: string; daily_hours: number;
  accommodation: boolean; meals: boolean; note: string | null; status: string; quote_amount: number | null; quote_note: string | null; created_at: string;
  staff_request_assignments: { staff_id: string; profiles: { full_name: string | null } | null }[];
}

export default function StaffRequestsAdmin() {
  const sb = supabaseBrowser();
  const [rows, setRows] = useState<Req[]>([]);
  const [staff, setStaff] = useState<{ id: string; full_name: string | null }[]>([]);
  const load = useCallback(async () => {
    const { data } = await sb.from("staff_requests").select("*, staff_request_assignments(staff_id, profiles(full_name))").order("created_at", { ascending: false });
    setRows((data as unknown as Req[]) ?? []);
  }, [sb]);
  useEffect(() => { load(); sb.from("profiles").select("id, full_name").in("role", ["personel", "ekip_sefi"]).then(({ data }) => setStaff(data ?? [])); }, [load, sb]);

  async function quote(r: Req) {
    const amount = prompt("Teklif tutarı (TL):", r.quote_amount ? String(r.quote_amount) : "");
    if (amount === null || !(Number(amount) > 0)) return;
    const note = prompt("Teklif notu (isteğe bağlı):", r.quote_note ?? "") ?? "";
    const { error } = await sb.from("staff_requests").update({ quote_amount: Number(amount), quote_note: note, status: "teklif_verildi" }).eq("id", r.id);
    if (error) alert(error.message);
    load();
  }
  const setStatus = async (id: string, status: string) => { await sb.from("staff_requests").update({ status }).eq("id", id); load(); };
  const assign = async (id: string, staffId: string) => { if (!staffId) return; const { error } = await sb.from("staff_request_assignments").insert({ request_id: id, staff_id: staffId }); if (error) alert(error.message); load(); };

  if (!rows.length) return <p className="muted">Henüz personel talebi yok.</p>;
  return (
    <>
      {rows.map((r) => (
        <article className="card" key={r.id}>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <div>
              <b>{r.company_name}</b> <span className="badge">{ST[r.status]}</span>
              <div className="muted" style={{ fontSize: "0.9rem" }}>{r.contact_name} · <a href={`tel:${r.phone}`}>{r.phone}</a>{r.email && ` · ${r.email}`} · {fmtDateTime(r.created_at)}</div>
            </div>
            {r.quote_amount && <b>{formatTL(Number(r.quote_amount))}</b>}
          </div>
          <p style={{ margin: "10px 0" }}>{r.positions.map((p) => `${p.count} × ${POS[p.position] ?? p.position}`).join(", ")}</p>
          <p className="muted" style={{ fontSize: "0.9rem" }}>
            {r.district}/{r.city} · Başlangıç {fmtDate(r.start_date)} · {r.duration_value} {r.duration_unit === "ay" ? "ay" : "gün"} · Günde {r.daily_hours} saat ·
            Konaklama: {r.accommodation ? "işletme" : "yok"} · Yemek: {r.meals ? "işletme" : "yok"}
          </p>
          {r.note && <p className="notice notice-info">{r.note}</p>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <button className="btn btn-gold btn-sm" onClick={() => quote(r)}>Fiyat teklifi hazırla</button>
            <button className="btn btn-navy btn-sm" onClick={() => setStatus(r.id, "onaylandi")}>Onaylandı</button>
            <button className="btn btn-outline btn-sm" onClick={() => setStatus(r.id, "reddedildi")}>Reddet</button>
            <select style={{ width: "auto", padding: "6px 10px" }} defaultValue="" onChange={(e) => { assign(r.id, e.target.value); e.target.value = ""; }}>
              <option value="">+ Personel ata</option>
              {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name ?? s.id.slice(0, 8)}</option>)}
            </select>
            {r.staff_request_assignments.map((a) => <span key={a.staff_id} className="badge">👤 {a.profiles?.full_name ?? "Personel"}</span>)}
          </div>
        </article>
      ))}
    </>
  );
}
