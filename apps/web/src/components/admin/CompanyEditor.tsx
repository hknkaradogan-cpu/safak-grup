"use client";
// Sitenin en altında ve mobil uygulamada görünen şirket bilgileri: site adı, telefonlar, e-postalar, adres
import { useEffect, useState } from "react";
import { adminFetch } from "./adminFetch";

interface Company { name: string; slogan: string; phones: string[]; phoneNames?: string[]; emails: string[]; whatsapp: string; address: string; city: string; playStoreUrl: string; appStoreUrl: string; shareUrl?: string; staffEmailDomain?: string; minAppVersion: string; latestAppVersion: string }

function ListField({ label, values, onChange, placeholder, type }: { label: string; values: string[]; onChange: (v: string[]) => void; placeholder: string; type: string }) {
  const list = values.length ? values : [""];
  return (
    <div className="field">
      <label>{label}</label>
      {list.map((v, i) => (
        <div key={i} style={{ display: "flex", gap: 8 }}>
          <input type={type} value={v} placeholder={placeholder} onChange={(e) => onChange(list.map((x, j) => (j === i ? e.target.value : x)))} />
          {list.length > 1 && <button type="button" className="btn btn-outline btn-sm" aria-label="Sil" onClick={() => onChange(list.filter((_, j) => j !== i))}>✕</button>}
        </div>
      ))}
      {list.length < 6 && <button type="button" className="btn btn-outline btn-sm" style={{ justifySelf: "start" }} onClick={() => onChange([...list, ""])}>+ {label.replace(/lar$|ler$/, "")} ekle</button>}
    </div>
  );
}

export function CompanyEditor() {
  const [c, setC] = useState<Company | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { adminFetch<Company>("/api/admin/company").then(setC).catch((e) => setMsg({ kind: "err", text: e.message })); }, []);
  if (!c) return <div className="card">{msg ? <div className="notice notice-err">{msg.text}</div> : "Yükleniyor…"}</div>;

  async function save() {
    setBusy(true);
    try {
      const saved = await adminFetch<Company>("/api/admin/company", { method: "PUT", body: JSON.stringify({ ...c, ...(() => { const ph = c!.phones.map((p, i) => [p.trim(), (c!.phoneNames?.[i] ?? "").trim()]).filter(([p]) => p); return { phones: ph.map((x) => x[0]), phoneNames: ph.map((x) => x[1]) }; })(), emails: c!.emails.filter(Boolean) }) });
      setC(saved);
      setMsg({ kind: "ok", text: "Kaydedildi. Sitenin alt kısmında ve mobil uygulamada hemen görünür." });
    } catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
    setBusy(false);
  }

  return (
    <section className="card form">
      <h3>Site ve iletişim bilgileri</h3>
      <p className="muted" style={{ margin: 0, fontSize: "0.88rem" }}>Bu bilgiler sitenin en alt kısmında, İletişim sayfasında, Google bilgilerinde ve mobil uygulamada görünür.</p>
      <div className="row">
        <div className="field"><label>Site / firma adı</label><input value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} /></div>
        <div className="field"><label>Slogan</label><input value={c.slogan} onChange={(e) => setC({ ...c, slogan: e.target.value })} /></div>
      </div>
      <div className="row">
        <div className="field">
          <label>Telefonlar</label>
          {(c.phones.length ? c.phones : [""]).map((v, i, arr) => (
            <div key={i} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input type="tel" value={v} placeholder="0850 xxx xx xx" aria-label={`Telefon ${i + 1}`} style={{ flex: "1 1 160px" }} onChange={(e) => setC({ ...c, phones: arr.map((x, j) => (j === i ? e.target.value : x)), phoneNames: arr.map((_, j) => c.phoneNames?.[j] ?? "") })} />
              <input value={c.phoneNames?.[i] ?? ""} placeholder="Kime ait? (ör. Hakan Bey – Yönetici)" aria-label={`Telefon ${i + 1} kime ait`} style={{ flex: "1 1 200px" }} onChange={(e) => setC({ ...c, phones: [...arr], phoneNames: arr.map((_, j) => (j === i ? e.target.value : c.phoneNames?.[j] ?? "")) })} />
              {arr.length > 1 && <button type="button" className="btn btn-outline btn-sm" aria-label="Sil" onClick={() => setC({ ...c, phones: arr.filter((_, j) => j !== i), phoneNames: arr.map((_, j) => c.phoneNames?.[j] ?? "").filter((_, j) => j !== i) })}>✕</button>}
            </div>
          ))}
          {c.phones.length < 6 && <button type="button" className="btn btn-outline btn-sm" style={{ justifySelf: "start" }} onClick={() => setC({ ...c, phones: [...(c.phones.length ? c.phones : [""]), ""], phoneNames: [...(c.phones.length ? c.phones : [""]).map((_, j) => c.phoneNames?.[j] ?? ""), ""] })}>+ Telefon ekle</button>}
        </div>
        <ListField label="E-postalar" type="email" placeholder="info@alanadiniz.com" values={c.emails} onChange={(emails) => setC({ ...c, emails })} />
      </div>
      <div className="row">
        <div className="field"><label>WhatsApp</label><input type="tel" value={c.whatsapp} placeholder="05xx xxx xx xx" onChange={(e) => setC({ ...c, whatsapp: e.target.value })} /></div>
        <div className="field"><label>Şehir</label><input value={c.city} onChange={(e) => setC({ ...c, city: e.target.value })} /></div>
      </div>
      <div className="field"><label>Adres</label><textarea rows={2} value={c.address} onChange={(e) => setC({ ...c, address: e.target.value })} /></div>
      <h3 style={{ marginTop: 10 }}>Mobil uygulama</h3>
      <p className="muted" style={{ margin: 0, fontSize: "0.88rem" }}>Mağaza bağlantıları sitede ve uygulamada "İndir" düğmesi olarak görünür. En düşük sürümün altındaki uygulamalar açılışta güncelleme ister.</p>
      <div className="row">
        <div className="field"><label>Personel e-posta uzantısı</label><input placeholder="maysafak.com" value={c.staffEmailDomain ?? ""} onChange={(e) => setC({ ...c, staffEmailDomain: e.target.value })} /></div>
        <div className="field"><label>Paylaşım / indirme sayfası bağlantısı</label><input type="url" placeholder="https://..." value={c.shareUrl ?? ""} onChange={(e) => setC({ ...c, shareUrl: e.target.value })} /></div>
        <div className="field"><label>Google Play bağlantısı</label><input type="url" placeholder="https://play.google.com/store/apps/details?id=com.safakgrup.app" value={c.playStoreUrl} onChange={(e) => setC({ ...c, playStoreUrl: e.target.value })} /></div>
        <div className="field"><label>App Store bağlantısı</label><input type="url" placeholder="https://apps.apple.com/tr/app/..." value={c.appStoreUrl} onChange={(e) => setC({ ...c, appStoreUrl: e.target.value })} /></div>
      </div>
      <div className="row">
        <div className="field"><label>En düşük sürüm (zorunlu güncelleme)</label><input placeholder="1.1.0" value={c.minAppVersion} onChange={(e) => setC({ ...c, minAppVersion: e.target.value })} /></div>
        <div className="field"><label>Güncel sürüm</label><input placeholder="1.1.0" value={c.latestAppVersion} onChange={(e) => setC({ ...c, latestAppVersion: e.target.value })} /></div>
      </div>
      {msg && <div className={`notice notice-${msg.kind}`}>{msg.text}</div>}
      <button className="btn btn-gold" onClick={save} disabled={busy}>{busy ? "Kaydediliyor…" : "Kaydet"}</button>
    </section>
  );
}
