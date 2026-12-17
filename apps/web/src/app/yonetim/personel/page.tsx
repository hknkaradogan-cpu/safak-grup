"use client";
import { useCallback, useEffect, useState } from "react";
import { STAFF_POSITIONS, formatTL } from "@safak/pricing";
import { supabaseBrowser } from "@/lib/supabase/client";
import { fmtDate, fmtDateTime } from "@/lib/labels";

interface P { id: string; full_name: string | null; phone: string | null; role: string; staff_members: { position: string; daily_wage: number | null; monthly_salary: number | null; active: boolean } | null }
interface Leave { id: number; start_date: string; end_date: string; reason: string | null; status: string; profiles: { full_name: string | null } | null }
interface Log { id: number; started_at: string; finished_at: string | null; profiles: { full_name: string | null } | null; bookings: { code: string } | null }
const ROLES: Record<string, string> = { musteri: "Müşteri", personel: "Personel", ekip_sefi: "Ekip şefi", yonetici: "Yönetici" };

export default function StaffAdmin() {
  const sb = supabaseBrowser();
  const [people, setPeople] = useState<P[]>([]);
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [q, setQ] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  const load = useCallback(async () => {
    const [{ data: r }, { data: p }, { data: l }, { data: w }] = await Promise.all([
      sb.rpc("my_role"),
      sb.from("profiles").select("id, full_name, phone, role, staff_members!staff_members_id_fkey(position, daily_wage, monthly_salary, active)").order("role").limit(500),
      sb.from("leave_requests").select("id, start_date, end_date, reason, status, profiles(full_name)").order("created_at", { ascending: false }).limit(50),
      sb.from("work_logs").select("id, started_at, finished_at, profiles(full_name), bookings(code)").order("started_at", { ascending: false }).limit(50),
    ]);
    setIsAdmin(r === "yonetici");
    setPeople((p as unknown as P[]) ?? []);
    setLeaves((l as unknown as Leave[]) ?? []);
    setLogs((w as unknown as Log[]) ?? []);
  }, [sb]);
  useEffect(() => { load(); }, [load]);

  async function setRole(id: string, role: string) {
    const { error } = await sb.from("profiles").update({ role }).eq("id", id);
    if (error) return alert(error.message);
    if (role === "personel" || role === "ekip_sefi") await sb.from("staff_members").upsert({ id, position: role === "ekip_sefi" ? "ekip_sefi" : "temizlik_personeli" });
    load();
  }
  async function setWage(p: P) {
    const position = prompt(`Pozisyon kodu (${STAFF_POSITIONS.map((x) => x.code).join(", ")}):`, p.staff_members?.position ?? "temizlik_personeli");
    if (!position) return;
    const monthly = prompt("Aylık maaş (TL, boş bırakılabilir):", p.staff_members?.monthly_salary ? String(p.staff_members.monthly_salary) : "");
    const daily = prompt("Günlük ücret (TL, boş bırakılabilir):", p.staff_members?.daily_wage ? String(p.staff_members.daily_wage) : "");
    const { error } = await sb.from("staff_members").upsert({ id: p.id, position, monthly_salary: monthly ? Number(monthly) : null, daily_wage: daily ? Number(daily) : null });
    if (error) alert(error.message);
    load();
  }
  const leave = async (id: number, status: string) => { await sb.from("leave_requests").update({ status }).eq("id", id); load(); };
  const filtered = people.filter((p) => !q || `${p.full_name} ${p.phone}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <section className="card">
        <h3>Kullanıcılar ve roller</h3>
        <input placeholder="İsim veya telefon ara" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 10 }} />
        <div className="table-wrap">
          <table>
            <thead><tr><th>Ad</th><th>Telefon</th><th>Rol</th><th>Pozisyon / ücret</th></tr></thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>{p.full_name ?? "—"}</td>
                  <td>{p.phone ?? "—"}</td>
                  <td>
                    {isAdmin ? (
                      <select value={p.role} onChange={(e) => setRole(p.id, e.target.value)} style={{ padding: "6px 8px" }}>
                        {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    ) : ROLES[p.role]}
                  </td>
                  <td>
                    {p.role !== "musteri" && p.role !== "yonetici" && (
                      <>
                        {p.staff_members?.position ?? "—"}
                        {isAdmin && <> · {p.staff_members?.monthly_salary ? formatTL(Number(p.staff_members.monthly_salary)) + "/ay" : p.staff_members?.daily_wage ? formatTL(Number(p.staff_members.daily_wage)) + "/gün" : "ücret yok"} <button className="btn btn-outline btn-sm" onClick={() => setWage(p)}>Düzenle</button></>}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card">
        <h3>İzin talepleri</h3>
        {leaves.length === 0 ? <p className="muted">İzin talebi yok.</p> : (
          <div className="table-wrap"><table><thead><tr><th>Personel</th><th>Tarih</th><th>Neden</th><th>Durum</th></tr></thead><tbody>
            {leaves.map((l) => (
              <tr key={l.id}><td>{l.profiles?.full_name}</td><td>{fmtDate(l.start_date)} – {fmtDate(l.end_date)}</td><td>{l.reason}</td>
                <td>{l.status === "beklemede" ? <><button className="btn btn-navy btn-sm" onClick={() => leave(l.id, "onaylandi")}>Onayla</button> <button className="btn btn-outline btn-sm" onClick={() => leave(l.id, "reddedildi")}>Reddet</button></> : l.status}</td></tr>
            ))}
          </tbody></table></div>
        )}
      </section>
      <section className="card">
        <h3>Çalışma kayıtları (son 50)</h3>
        <div className="table-wrap"><table><thead><tr><th>Personel</th><th>İş</th><th>Başlangıç</th><th>Bitiş</th><th>Süre</th></tr></thead><tbody>
          {logs.map((w) => (
            <tr key={w.id}><td>{w.profiles?.full_name}</td><td>#{w.bookings?.code}</td><td>{fmtDateTime(w.started_at)}</td><td>{w.finished_at ? fmtDateTime(w.finished_at) : <span className="badge badge-gold">devam ediyor</span>}</td>
              <td>{w.finished_at ? `${Math.round((+new Date(w.finished_at) - +new Date(w.started_at)) / 60000)} dk` : ""}</td></tr>
          ))}
        </tbody></table></div>
      </section>
    </>
  );
}
