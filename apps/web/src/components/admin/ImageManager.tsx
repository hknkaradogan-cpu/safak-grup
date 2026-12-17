"use client";
// Site fotoğrafları: ana sayfa, her hizmet ve galeri için fotoğraf yükleme
import { useEffect, useState } from "react";
import { adminFetch } from "./adminFetch";

interface Img { id: string; slot: string; url: string; caption?: string }
interface Slot { slot: string; label: string }

export function ImageManager() {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [images, setImages] = useState<Img[]>([]);
  const [busy, setBusy] = useState<string>();
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => { adminFetch<{ slots: Slot[]; images: Img[] }>("/api/admin/images").then((d) => { setSlots(d.slots); setImages(d.images); }).catch((e) => setMsg({ kind: "err", text: e.message })); }, []);

  async function upload(slot: string, files: FileList | null) {
    if (!files?.length) return;
    setBusy(slot); setMsg(null);
    try {
      for (const f of Array.from(files).slice(0, slot === "galeri" ? 10 : 1)) {
        const fd = new FormData();
        fd.set("slot", slot); fd.set("file", f);
        const d = await adminFetch<{ images: Img[] }>("/api/admin/images", { method: "POST", body: fd });
        setImages(d.images);
      }
      setMsg({ kind: "ok", text: "Fotoğraf yüklendi ve sitede yayında." });
    } catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
    setBusy(undefined);
  }
  async function remove(id: string) {
    if (!confirm("Fotoğraf silinsin mi?")) return;
    const d = await adminFetch<{ images: Img[] }>(`/api/admin/images?id=${id}`, { method: "DELETE" });
    setImages(d.images);
  }

  return (
    <>
      <div className="notice notice-info">JPG, PNG veya WEBP · en fazla 8 MB. Yatay (geniş) fotoğraflar en iyi sonucu verir. Galeri dışındaki alanlarda yeni fotoğraf eskisinin yerine geçer.</div>
      {msg && <div className={`notice notice-${msg.kind}`}>{msg.text}</div>}
      <div className="grid grid-3">
        {slots.map((s) => {
          const list = images.filter((i) => i.slot === s.slot);
          return (
            <section key={s.slot} className="card" style={{ display: "grid", gap: 10, alignContent: "start" }}>
              <b>{s.label}</b>
              {list.length === 0 ? (
                <div style={{ aspectRatio: "4/3", borderRadius: 10, border: "2px dashed var(--line)", display: "grid", placeItems: "center", color: "var(--muted)", fontSize: "0.9rem" }}>Fotoğraf yok</div>
              ) : (
                <div style={{ display: "grid", gap: 8, gridTemplateColumns: list.length > 1 ? "1fr 1fr" : "1fr" }}>
                  {list.map((i) => (
                    <div key={i.id} style={{ position: "relative" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={i.url} alt={s.label} style={{ width: "100%", aspectRatio: "4/3", objectFit: "cover", borderRadius: 10 }} />
                      <button onClick={() => remove(i.id)} aria-label="Fotoğrafı sil" style={{ position: "absolute", top: 6, right: 6, border: 0, borderRadius: 999, background: "rgba(0,0,0,.6)", color: "#fff", width: 28, height: 28, cursor: "pointer" }}>✕</button>
                    </div>
                  ))}
                </div>
              )}
              <label className="btn btn-navy btn-sm" style={{ cursor: "pointer" }}>
                {busy === s.slot ? "Yükleniyor…" : s.slot === "galeri" ? "📷 Fotoğraf ekle" : list.length ? "📷 Fotoğrafı değiştir" : "📷 Fotoğraf yükle"}
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple={s.slot === "galeri"} hidden onChange={(e) => { upload(s.slot, e.target.files); e.target.value = ""; }} />
              </label>
            </section>
          );
        })}
      </div>
    </>
  );
}
