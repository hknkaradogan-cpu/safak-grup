"use client";
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { fmtDateTime } from "@/lib/labels";

interface R { id: number; rating: number; comment: string | null; display_name: string | null; approved: boolean; created_at: string; profiles: { full_name: string | null } | null }

export default function ReviewsAdmin() {
  const sb = supabaseBrowser();
  const [rows, setRows] = useState<R[]>([]);
  const load = useCallback(async () => {
    const { data } = await sb.from("reviews").select("*, profiles(full_name)").order("created_at", { ascending: false });
    setRows((data as unknown as R[]) ?? []);
  }, [sb]);
  useEffect(() => { load(); }, [load]);
  async function approve(r: R, approved: boolean) {
    // Yayında yalnızca ad + soyadın baş harfi gösterilir (kişisel veri en aza indirilir)
    const n = (r.profiles?.full_name ?? "").trim().split(/\s+/);
    const display = n.length > 1 ? `${n[0]} ${n[n.length - 1][0]}.` : n[0] || null;
    await sb.from("reviews").update({ approved, display_name: display }).eq("id", r.id);
    load();
  }
  if (!rows.length) return <p className="muted">Henüz yorum yok.</p>;
  return (
    <div className="grid grid-2">
      {rows.map((r) => (
        <div className="card" key={r.id}>
          <div style={{ color: "var(--gold-600)" }}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</div>
          <p>{r.comment || <i className="muted">Yorum yazılmamış</i>}</p>
          <p className="muted" style={{ fontSize: "0.85rem" }}>{r.profiles?.full_name} · {fmtDateTime(r.created_at)}</p>
          {r.approved ? <button className="btn btn-outline btn-sm" onClick={() => approve(r, false)}>Yayından kaldır</button> : <button className="btn btn-navy btn-sm" onClick={() => approve(r, true)}>Onayla ve yayınla</button>}
        </div>
      ))}
    </div>
  );
}
