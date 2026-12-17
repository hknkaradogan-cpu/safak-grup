"use client";
import { useState } from "react";
import Link from "next/link";

interface FieldDef { name: string; label: string; type?: "text" | "tel" | "email" | "textarea" | "select"; options?: string[]; required?: boolean }

/** İletişim ve iş başvurusu gibi basit formlar için ortak bileşen */
export function SimpleForm({ endpoint, fields, submitLabel, successText }: { endpoint: string; fields: FieldDef[]; submitLabel: string; successText: string }) {
  const [v, setV] = useState<Record<string, string>>({});
  const [kvkk, setKvkk] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "ok">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const missing = fields.find((f) => f.required && !v[f.name]?.trim());
    if (missing) return setError(`${missing.label} zorunludur.`);
    if (!kvkk) return setError("KVKK aydınlatma metnini onaylamalısınız.");
    setState("busy");
    const res = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...v, kvkkConsent: kvkk }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { setError(d.error ?? "Gönderilemedi."); setState("idle"); return; }
    setState("ok");
  }

  if (state === "ok") return <div className="notice notice-ok">{successText}</div>;
  return (
    <form className="form" onSubmit={submit} noValidate>
      {fields.map((f) => (
        <div className="field" key={f.name}>
          <label htmlFor={f.name}>{f.label}{f.required ? " *" : ""}</label>
          {f.type === "textarea" ? (
            <textarea id={f.name} rows={4} value={v[f.name] ?? ""} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} />
          ) : f.type === "select" ? (
            <select id={f.name} value={v[f.name] ?? ""} onChange={(e) => setV({ ...v, [f.name]: e.target.value })}>
              <option value="">Seçiniz</option>
              {f.options?.map((o) => <option key={o}>{o}</option>)}
            </select>
          ) : (
            <input id={f.name} type={f.type ?? "text"} value={v[f.name] ?? ""} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} />
          )}
        </div>
      ))}
      <label className="check"><input type="checkbox" checked={kvkk} onChange={(e) => setKvkk(e.target.checked)} /><span><Link href="/kvkk" target="_blank">KVKK Aydınlatma Metni</Link>&apos;ni okudum, kabul ediyorum.</span></label>
      {error && <div className="notice notice-err" role="alert">{error}</div>}
      <button className="btn btn-navy" disabled={state === "busy"}>{state === "busy" ? "Gönderiliyor…" : submitLabel}</button>
    </form>
  );
}
