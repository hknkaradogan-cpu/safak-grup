"use client";
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { CATEGORY_LABEL, STATUS_BADGE, STATUS_LABEL, fmtDate } from "@/lib/labels";

interface Task {
  booking_id: string;
  bookings: {
    id: string; code: string; category: string; day: string; status: string; address: string; district: string; city: string; phone: string; note: string | null;
    input: { data?: Record<string, unknown> }; time_slots: { label: string } | null; booking_photos: { kind: string; area: string }[]; areas: string[];
  } | null;
}

const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });

export function StaffPanel({ userId }: { userId: string }) {
  const sb = supabaseBrowser();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tab, setTab] = useState<"bugun" | "yaklasan" | "gecmis" | "izin">("bugun");
  const [busy, setBusy] = useState<string>();
  const [leave, setLeave] = useState({ start: "", end: "", reason: "" });
  const [leaves, setLeaves] = useState<{ id: number; start_date: string; end_date: string; status: string }[]>([]);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const [{ data }, { data: l }] = await Promise.all([
      sb.from("booking_assignments").select("booking_id, bookings(id, code, category, day, status, address, district, city, phone, note, input, areas, time_slots(label), booking_photos(kind, area))").eq("staff_id", userId),
      sb.from("leave_requests").select("id, start_date, end_date, status").eq("staff_id", userId).order("created_at", { ascending: false }),
    ]);
    setTasks(((data as unknown as Task[]) ?? []).filter((t) => t.bookings).sort((a, b) => a.bookings!.day.localeCompare(b.bookings!.day)));
    setLeaves(l ?? []);
  }, [sb, userId]);
  useEffect(() => { load(); }, [load]);

  async function status(id: string, s: "basladi" | "tamamlandi") {
    if (s === "tamamlandi" && !confirm("İşi tamamlandı olarak işaretlemek istiyor musunuz?")) return;
    setBusy(id);
    const { error } = await sb.rpc("staff_set_status", { p_booking: id, p_status: s });
    setBusy(undefined);
    if (error) alert(error.message);
    load();
  }

  async function upload(id: string, area: string, kind: "once" | "sonra", files: FileList | null) {
    if (!files?.length) return;
    setBusy(id);
    for (const file of Array.from(files).slice(0, 10)) {
      const path = `${id}/${kind}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${file.name.split(".").pop() ?? "jpg"}`;
      const up = await sb.storage.from("is-fotograflari").upload(path, file, { contentType: file.type });
      if (up.error) { alert(up.error.message); break; }
      await sb.from("booking_photos").insert({ booking_id: id, staff_id: userId, kind, area, storage_path: path });
    }
    setBusy(undefined);
    load();
  }

  async function requestLeave(e: React.FormEvent) {
    e.preventDefault();
    if (!leave.start || !leave.end) return setMsg("Başlangıç ve bitiş tarihini seçin.");
    const { error } = await sb.from("leave_requests").insert({ start_date: leave.start, end_date: leave.end, reason: leave.reason || null });
    setMsg(error ? error.message : "İzin talebiniz iletildi.");
    if (!error) { setLeave({ start: "", end: "", reason: "" }); load(); }
  }

  const t = today();
  const list = tasks.filter((x) => {
    const b = x.bookings!;
    if (tab === "bugun") return b.day === t && b.status !== "iptal";
    if (tab === "yaklasan") return b.day > t && b.status !== "iptal";
    return b.day < t || b.status === "tamamlandi" || b.status === "iptal";
  });

  return (
    <>
      <div className="tabs" role="tablist" style={{ marginBottom: 16 }}>
        {([["bugun", "Bugün"], ["yaklasan", "Yaklaşan"], ["gecmis", "Görev geçmişi"], ["izin", "İzin talebi"]] as const).map(([k, l]) => (
          <button key={k} role="tab" className="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === "izin" ? (
        <div className="grid grid-2">
          <form className="card form" onSubmit={requestLeave}>
            <h3>Yeni izin talebi</h3>
            <div className="row">
              <div className="field"><label>Başlangıç</label><input type="date" value={leave.start} onChange={(e) => setLeave({ ...leave, start: e.target.value })} /></div>
              <div className="field"><label>Bitiş</label><input type="date" value={leave.end} onChange={(e) => setLeave({ ...leave, end: e.target.value })} /></div>
            </div>
            <div className="field"><label>Açıklama</label><textarea rows={2} value={leave.reason} onChange={(e) => setLeave({ ...leave, reason: e.target.value })} /></div>
            {msg && <div className="notice notice-info">{msg}</div>}
            <button className="btn btn-navy">Talep gönder</button>
          </form>
          <div className="card">
            <h3>Taleplerim</h3>
            <ul className="price-lines">{leaves.map((l) => <li key={l.id}><span>{fmtDate(l.start_date)} – {fmtDate(l.end_date)}</span><b>{l.status}</b></li>)}</ul>
          </div>
        </div>
      ) : list.length === 0 ? (
        <p className="muted">Bu bölümde görev yok.</p>
      ) : (
        <div className="grid grid-2">
          {list.map(({ bookings: b }) => {
            const q = encodeURIComponent(`${b!.address}, ${b!.district}, ${b!.city}`);
            const before = b!.booking_photos.filter((p) => p.kind === "once").length;
            const after = b!.booking_photos.filter((p) => p.kind === "sonra").length;
            return (
              <article className="card" key={b!.id}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <b>#{b!.code} · {CATEGORY_LABEL[b!.category]}</b>
                  <span className={`badge ${STATUS_BADGE[b!.status]}`}>{STATUS_LABEL[b!.status]}</span>
                </div>
                <p className="muted" style={{ margin: "6px 0" }}>{fmtDate(b!.day)} · {b!.time_slots?.label}</p>
                <p style={{ margin: "0 0 8px" }}>📍 {b!.address}, {b!.district}/{b!.city}<br /><a href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noreferrer">Haritada aç</a> · <a href={`tel:${b!.phone}`}>Müşteriyi ara</a></p>
                {typeof b!.input?.data?.roomType === "string" && <p className="muted" style={{ fontSize: "0.88rem" }}>{String(b!.input.data.roomType)} · {String(b!.input.data.squareMeters ?? "")} m²</p>}
                {b!.note && <p className="notice notice-info">{b!.note}</p>}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "10px 0" }}>
                  {b!.status === "onaylandi" && <button className="btn btn-gold" disabled={busy === b!.id} onClick={() => status(b!.id, "basladi")}>▶ İşe başladım</button>}
                  {b!.status === "basladi" && <button className="btn btn-navy" disabled={busy === b!.id} onClick={() => status(b!.id, "tamamlandi")}>✓ İş tamamlandı</button>}
                  {b!.status === "beklemede" && <span className="muted">Yönetici onayı bekleniyor</span>}
                </div>
                {(b!.status === "onaylandi" || b!.status === "basladi" || b!.status === "tamamlandi") && (
                  <div style={{ display: "grid", gap: 6 }}>
                    <b style={{ fontSize: "0.9rem" }}>Alan alan fotoğraf ({(b!.areas ?? []).filter((a) => b!.booking_photos.some((p) => p.area === a && p.kind === "sonra")).length}/{(b!.areas ?? []).length} tamam)</b>
                    {(b!.areas ?? ["Genel alan"]).map((a) => {
                      const c = (k: string) => b!.booking_photos.filter((p) => p.area === a && p.kind === k).length;
                      return (
                        <div key={a} className="stepper-row" style={{ padding: "6px 0" }}>
                          <span>{c("sonra") ? "✅" : "⬜"} {a}</span>
                          <span style={{ display: "flex", gap: 6 }}>
                            <label className="btn btn-outline btn-sm">Öncesi ({c("once")})<input type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => upload(b!.id, a, "once", e.target.files)} /></label>
                            <label className="btn btn-outline btn-sm">Sonrası ({c("sonra")})<input type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => upload(b!.id, a, "sonra", e.target.files)} /></label>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
