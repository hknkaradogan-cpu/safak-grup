"use client";
import { useState } from "react";
import Link from "next/link";
import { MATERIAL_OPTIONS, STAFF_POSITIONS, validateStaffRequest, type StaffPositionCode, type StaffRequestInput } from "@safak/pricing";

export function StaffRequestForm() {
  const [counts, setCounts] = useState<Partial<Record<StaffPositionCode, number>>>({});
  const [shift, setShift] = useState<"tam_gun" | "manuel">("tam_gun");
  const [mats, setMats] = useState<string[]>([]);
  const [matsNote, setMatsNote] = useState("");
  const [f, setF] = useState({ companyName: "", contactName: "", phone: "", email: "", city: "", district: "", startDate: "", durationValue: 1, durationUnit: "ay" as "gun" | "ay", dailyHours: 8, accommodation: false, meals: false, note: "", kvkkConsent: false });
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "busy" | "ok" | "err">("idle");
  const [error, setError] = useState("");

  const payload = (): StaffRequestInput => ({
    ...f,
    dailyHours: shift === "tam_gun" ? 8 : f.dailyHours,
    shift, materials: mats, materialsNote: matsNote,
    positions: STAFF_POSITIONS.map((p) => ({ position: p.code, count: counts[p.code] ?? 0 })).filter((p) => p.count > 0),
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = payload();
    const local = Object.fromEntries(validateStaffRequest(p).map((i) => [i.field, i.message]));
    setIssues(local);
    if (Object.keys(local).length) return;
    setState("busy");
    const res = await fetch("/api/staff-requests", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(p) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { setIssues(d.issues ?? {}); setError(d.error ?? "Talep gönderilemedi."); setState("err"); return; }
    setState("ok");
  }

  if (state === "ok")
    return (
      <div className="card center">
        <div style={{ fontSize: 48 }} aria-hidden>✅</div>
        <h2>Personel talebiniz alındı</h2>
        <p className="muted">Ekibimiz ihtiyacınızı inceleyip size fiyat teklifiyle dönüş yapacak.</p>
      </div>
    );

  const E = ({ k }: { k: string }) => (issues[k] ? <span className="error">{issues[k]}</span> : null);
  const total = Object.values(counts).reduce((s, n) => s + (n ?? 0), 0);

  return (
    <form className="calc-layout" onSubmit={submit} noValidate>
      <div className="card form">
        <h2 style={{ fontSize: "1.2rem" }}>Hangi pozisyonda kaç personel?</h2>
        <div className={issues.positions ? "has-error" : ""}>
          {STAFF_POSITIONS.map((p) => (
            <div className="stepper-row" key={p.code}>
              <span>{p.label}</span>
              <span className="stepper">
                <button type="button" aria-label={`${p.label} azalt`} onClick={() => setCounts({ ...counts, [p.code]: Math.max(0, (counts[p.code] ?? 0) - 1) })}>−</button>
                <output>{counts[p.code] ?? 0}</output>
                <button type="button" aria-label={`${p.label} artır`} onClick={() => setCounts({ ...counts, [p.code]: Math.min(500, (counts[p.code] ?? 0) + 1) })}>+</button>
              </span>
            </div>
          ))}
          <E k="positions" />
        </div>
        <h2 style={{ fontSize: "1.2rem", marginTop: 8 }}>İş bilgileri</h2>
        <div className="row">
          <div className="field"><label>Şehir</label><input value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /><E k="city" /></div>
          <div className="field"><label>İlçe</label><input value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} /><E k="district" /></div>
        </div>
        <div className="row">
          <div className="field"><label>İş başlangıç tarihi</label><input type="date" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} /><E k="startDate" /></div>
          <div className="field"><label>Günlük çalışma</label>
            <select value={shift} onChange={(e) => setShift(e.target.value as "tam_gun" | "manuel")}><option value="tam_gun">Tam gün (8 saat)</option><option value="manuel">Saati ben gireyim</option></select>
            {shift === "manuel" && <input type="number" min={1} max={16} value={f.dailyHours} onChange={(e) => setF({ ...f, dailyHours: Number(e.target.value) })} aria-label="Günlük çalışma saati" style={{ marginTop: 6 }} />}
            {shift === "manuel" && f.dailyHours > 8 && <small className="muted">8 saati aşan {f.dailyHours - 8} saat ek mesai ücretiyle hesaplanır.</small>}
            <E k="dailyHours" /></div>
        </div>
        <div className="row">
          <div className="field"><label>Çalışma süresi</label><input type="number" min={1} value={f.durationValue} onChange={(e) => setF({ ...f, durationValue: Number(e.target.value) })} /><E k="durationValue" /></div>
          <div className="field"><label>Birim</label><select value={f.durationUnit} onChange={(e) => setF({ ...f, durationUnit: e.target.value as "gun" | "ay" })}><option value="gun">Gün</option><option value="ay">Ay</option></select></div>
        </div>
        <label className="check"><input type="checkbox" checked={f.accommodation} onChange={(e) => setF({ ...f, accommodation: e.target.checked })} /> Konaklama işletme tarafından sağlanacak</label>
        <label className="check"><input type="checkbox" checked={f.meals} onChange={(e) => setF({ ...f, meals: e.target.checked })} /> Yemek işletme tarafından sağlanacak</label>
        <fieldset className="field" style={{ border: 0, padding: 0 }}><legend style={{ fontWeight: 700 }}>Malzeme talebi (isteğe bağlı)</legend>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {MATERIAL_OPTIONS.map((m) => <label key={m} className="check" style={{ margin: 0 }}><input type="checkbox" checked={mats.includes(m)} onChange={(e) => setMats(e.target.checked ? [...mats, m] : mats.filter((x) => x !== m))} /> {m}</label>)}
          </div>
          <input style={{ marginTop: 8 }} value={matsNote} onChange={(e) => setMatsNote(e.target.value)} placeholder="Listede olmayan malzeme (elle yazın)" aria-label="Listede olmayan malzeme" />
        </fieldset>
        <div className="field"><label>Özel açıklamalar</label><textarea rows={3} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Vardiya düzeni, kıyafet, deneyim beklentisi..." /></div>
        <h2 style={{ fontSize: "1.2rem", marginTop: 8 }}>İletişim</h2>
        <div className="row">
          <div className="field"><label>İşletme adı</label><input value={f.companyName} onChange={(e) => setF({ ...f, companyName: e.target.value })} /><E k="companyName" /></div>
          <div className="field"><label>Yetkili kişi</label><input value={f.contactName} onChange={(e) => setF({ ...f, contactName: e.target.value })} /><E k="contactName" /></div>
        </div>
        <div className="row">
          <div className="field"><label>Cep telefonu</label><input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="05xx xxx xx xx" /><E k="phone" /></div>
          <div className="field"><label>E-posta (isteğe bağlı)</label><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        </div>
        <label className="check"><input type="checkbox" checked={f.kvkkConsent} onChange={(e) => setF({ ...f, kvkkConsent: e.target.checked })} /><span><Link href="/kvkk" target="_blank">KVKK Aydınlatma Metni</Link>&apos;ni okudum, kabul ediyorum.</span></label>
        <E k="kvkkConsent" />
      </div>
      <aside className="card price-box">
        <h3>Talep özeti</h3>
        <p className="muted">Toplam <b>{total}</b> personel</p>
        <ul className="price-lines">
          {STAFF_POSITIONS.filter((p) => (counts[p.code] ?? 0) > 0).map((p) => (<li key={p.code}><span>{p.label}</span><b>{counts[p.code]} kişi</b></li>))}
        </ul>
        <p className="muted" style={{ fontSize: "0.88rem" }}>Fiyat teklifi; pozisyon, süre, şehir ve konaklama durumuna göre hazırlanıp size iletilir.</p>
        {state === "err" && <div className="notice notice-err" role="alert">{error}</div>}
        <button className="btn btn-gold btn-block" style={{ marginTop: 10 }} disabled={state === "busy"}>{state === "busy" ? "Gönderiliyor…" : "Personel talebini gönder"}</button>
      </aside>
    </form>
  );
}
