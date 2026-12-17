"use client";
// Belgelerimiz: ruhsat, iş yeri açma belgesi, sigorta poliçesi, sertifikalar (müşteriler güvenle görsün)
import { useEffect, useState } from "react";
import { adminFetch } from "@/components/admin/adminFetch";

interface Doc { id: string; title: string; url: string; kind: "image" | "pdf" }

export default function DocumentsAdmin() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [title, setTitle] = useState("");
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { fetch("/api/documents").then((r) => r.json()).then((d) => setDocs(d.documents ?? [])); }, []);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setMsg(null);
    try {
      const fd = new FormData(); fd.set("title", title); fd.set("file", files[0]);
      const d = await adminFetch<{ documents: Doc[] }>("/api/admin/documents", { method: "POST", body: fd });
      setDocs(d.documents); setTitle("");
      setMsg({ kind: "ok", text: "Belge yüklendi; Referanslar sayfasında ve uygulamada görünüyor." });
    } catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
    setBusy(false);
  }
  async function remove(id: string) {
    if (!confirm("Belge silinsin mi?")) return;
    const d = await adminFetch<{ documents: Doc[] }>(`/api/admin/documents?id=${id}`, { method: "DELETE" });
    setDocs(d.documents);
  }
  return (
    <>
      <section className="card form">
        <h3>Yeni belge ekle</h3>
        <p className="muted" style={{ margin: 0 }}>Örnek: İş Yeri Açma ve Çalışma Ruhsatı, Vergi Levhası, Mesleki Sorumluluk Sigortası, Hijyen Eğitimi Sertifikası. JPG, PNG, WEBP veya PDF · en fazla 10 MB.</p>
        <div className="notice notice-warn">Belgeler herkese açık görünür. T.C. kimlik no, ev adresi gibi kişisel bilgileri yüklemeden önce kapatın.</div>
        <div className="field"><label htmlFor="t">Belge başlığı</label><input id="t" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="İş Yeri Açma ve Çalışma Ruhsatı" /></div>
        <label className="btn btn-navy btn-sm" style={{ cursor: "pointer", justifySelf: "start" }}>
          {busy ? "Yükleniyor…" : "📄 Belge seç ve yükle"}
          <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" hidden onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
        </label>
        {msg && <div className={`notice notice-${msg.kind}`}>{msg.text}</div>}
      </section>
      <div className="grid grid-3">
        {docs.map((d) => (
          <figure key={d.id} className="card" style={{ margin: 0, display: "grid", gap: 8 }}>
            {d.kind === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={d.url} alt={d.title} style={{ width: "100%", aspectRatio: "3/4", objectFit: "cover", borderRadius: 10 }} />
            ) : (
              <a href={d.url} target="_blank" rel="noreferrer" className="doc-pdf">PDF</a>
            )}
            <figcaption><b>{d.title}</b></figcaption>
            <button className="btn btn-outline btn-sm" onClick={() => remove(d.id)}>Sil</button>
          </figure>
        ))}
      </div>
    </>
  );
}
