"use client";
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { fmtDateTime } from "@/lib/labels";

export default function MessagesAdmin() {
  const sb = supabaseBrowser();
  const [msgs, setMsgs] = useState<{ id: number; name: string; phone: string | null; email: string | null; message: string; handled: boolean; created_at: string }[]>([]);
  const [apps, setApps] = useState<{ id: number; full_name: string; phone: string; city: string | null; position: string | null; experience: string | null; created_at: string }[]>([]);
  const load = useCallback(async () => {
    const [{ data: m }, { data: a }] = await Promise.all([
      sb.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(100),
      sb.from("job_applications").select("*").order("created_at", { ascending: false }).limit(100),
    ]);
    setMsgs(m ?? []); setApps(a ?? []);
  }, [sb]);
  useEffect(() => { load(); }, [load]);
  return (
    <>
      <section className="card">
        <h3>İletişim mesajları</h3>
        {msgs.length === 0 && <p className="muted">Mesaj yok.</p>}
        {msgs.map((m) => (
          <div key={m.id} className="stepper-row" style={{ alignItems: "flex-start", opacity: m.handled ? 0.55 : 1 }}>
            <div><b>{m.name}</b> <span className="muted">{m.phone} {m.email} · {fmtDateTime(m.created_at)}</span><p style={{ margin: "4px 0 0" }}>{m.message}</p></div>
            {!m.handled && <button className="btn btn-outline btn-sm" onClick={async () => { await sb.from("contact_messages").update({ handled: true }).eq("id", m.id); load(); }}>Tamamlandı</button>}
          </div>
        ))}
      </section>
      <section className="card">
        <h3>İş başvuruları</h3>
        <div className="table-wrap"><table><thead><tr><th>Ad</th><th>Telefon</th><th>Şehir</th><th>Pozisyon</th><th>Deneyim</th><th>Tarih</th></tr></thead><tbody>
          {apps.map((a) => <tr key={a.id}><td>{a.full_name}</td><td><a href={`tel:${a.phone}`}>{a.phone}</a></td><td>{a.city}</td><td>{a.position}</td><td>{a.experience}</td><td>{fmtDateTime(a.created_at)}</td></tr>)}
        </tbody></table></div>
      </section>
    </>
  );
}
