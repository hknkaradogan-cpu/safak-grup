"use client";
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

interface Slot { id: number; label: string; start_time: string; end_time: string; capacity: number; active: boolean }
const EMPTY = { name: "ŞAFAK GRUP", slogan: "", phone: "", whatsapp: "", email: "", address: "", city: "" };

export default function Settings() {
  const sb = supabaseBrowser();
  const [company, setCompany] = useState(EMPTY);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [blocked, setBlocked] = useState<{ day: string; reason: string | null }[]>([]);
  const [msg, setMsg] = useState("");
  const [newSlot, setNewSlot] = useState({ start: "09:00", end: "13:00", capacity: 2 });
  const [newBlock, setNewBlock] = useState({ day: "", reason: "" });

  const load = useCallback(async () => {
    const [{ data: c }, { data: s }, { data: b }] = await Promise.all([
      sb.from("settings").select("value").eq("key", "company").maybeSingle(),
      sb.from("time_slots").select("*").order("start_time"),
      sb.from("blocked_dates").select("*").order("day"),
    ]);
    setCompany({ ...EMPTY, ...(c?.value ?? {}) }); setSlots((s as Slot[]) ?? []); setBlocked(b ?? []);
  }, [sb]);
  useEffect(() => { load(); }, [load]);

  async function saveCompany() {
    const { error } = await sb.from("settings").upsert({ key: "company", value: company, is_public: true });
    setMsg(error ? error.message : "Şirket bilgileri kaydedildi.");
  }
  async function updateSlot(s: Slot, patch: Partial<Slot>) { await sb.from("time_slots").update(patch).eq("id", s.id); load(); }
  async function addSlot() {
    const { error } = await sb.from("time_slots").insert({ label: `${newSlot.start} – ${newSlot.end}`, start_time: newSlot.start, end_time: newSlot.end, capacity: newSlot.capacity });
    if (error) setMsg(error.message);
    load();
  }
  async function addBlock() {
    if (!newBlock.day) return;
    await sb.from("blocked_dates").upsert({ day: newBlock.day, reason: newBlock.reason || null });
    setNewBlock({ day: "", reason: "" }); load();
  }

  return (
    <>
      {msg && <div className="notice notice-info">{msg}</div>}
      <section className="card form">
        <h3>Şirket bilgileri (sitede ve uygulamada görünür)</h3>
        <div className="row">
          {(["name", "phone", "whatsapp", "email", "city"] as const).map((k) => (
            <div className="field" key={k}><label>{{ name: "Firma adı", phone: "Telefon", whatsapp: "WhatsApp", email: "E-posta", city: "Şehir" }[k]}</label><input value={company[k]} onChange={(e) => setCompany({ ...company, [k]: e.target.value })} /></div>
          ))}
        </div>
        <div className="field"><label>Adres</label><textarea rows={2} value={company.address} onChange={(e) => setCompany({ ...company, address: e.target.value })} /></div>
        <button className="btn btn-navy btn-sm" onClick={saveCompany}>Kaydet</button>
      </section>
      <section className="card">
        <h3>Randevu saatleri ve kapasite</h3>
        <p className="muted" style={{ fontSize: "0.88rem" }}>Kapasite: aynı saat aralığında kaç ekip çıkabilir. Dolan saatler müşteriye seçilemez gösterilir.</p>
        {slots.map((s) => (
          <div className="stepper-row" key={s.id}>
            <span>{s.label} {!s.active && <span className="badge badge-err">kapalı</span>}</span>
            <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input type="number" min={0} value={s.capacity} onChange={(e) => updateSlot(s, { capacity: Number(e.target.value) })} style={{ width: 80, padding: "6px 8px" }} aria-label="Kapasite" />
              <button className="btn btn-outline btn-sm" onClick={() => updateSlot(s, { active: !s.active })}>{s.active ? "Kapat" : "Aç"}</button>
            </span>
          </div>
        ))}
        <div className="row" style={{ marginTop: 10 }}>
          <input type="time" value={newSlot.start} onChange={(e) => setNewSlot({ ...newSlot, start: e.target.value })} />
          <input type="time" value={newSlot.end} onChange={(e) => setNewSlot({ ...newSlot, end: e.target.value })} />
          <input type="number" min={1} value={newSlot.capacity} onChange={(e) => setNewSlot({ ...newSlot, capacity: Number(e.target.value) })} />
          <button className="btn btn-outline btn-sm" onClick={addSlot}>Saat aralığı ekle</button>
        </div>
      </section>
      <section className="card">
        <h3>Kapalı günler (bayram, tatil)</h3>
        {blocked.map((b) => (
          <div className="stepper-row" key={b.day}><span>{b.day} {b.reason && `– ${b.reason}`}</span><button className="btn btn-outline btn-sm" onClick={async () => { await sb.from("blocked_dates").delete().eq("day", b.day); load(); }}>Kaldır</button></div>
        ))}
        <div className="row" style={{ marginTop: 10 }}>
          <input type="date" value={newBlock.day} onChange={(e) => setNewBlock({ ...newBlock, day: e.target.value })} />
          <input placeholder="Neden (isteğe bağlı)" value={newBlock.reason} onChange={(e) => setNewBlock({ ...newBlock, reason: e.target.value })} />
          <button className="btn btn-outline btn-sm" onClick={addBlock}>Ekle</button>
        </div>
      </section>
    </>
  );
}
