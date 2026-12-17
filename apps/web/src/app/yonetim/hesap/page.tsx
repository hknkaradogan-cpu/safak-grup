"use client";
// Yönetici hesap ayarları: e-posta (kullanıcı adı) ve şifre değiştirme
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function Account() {
  const sb = supabaseBrowser();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState({ a: "", b: "" });
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  useEffect(() => { sb.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? "")); }, [sb]);

  async function savePw(e: React.FormEvent) {
    e.preventDefault();
    if (pw.a.length < 8) return setMsg({ kind: "err", text: "Şifre en az 8 karakter olmalı." });
    if (pw.a !== pw.b) return setMsg({ kind: "err", text: "Şifreler aynı değil." });
    const { error } = await sb.auth.updateUser({ password: pw.a });
    setMsg(error ? { kind: "err", text: error.message } : { kind: "ok", text: "Şifreniz değiştirildi." });
    if (!error) setPw({ a: "", b: "" });
  }
  async function saveEmail() {
    const { error } = await sb.auth.updateUser({ email: email.trim() });
    setMsg(error ? { kind: "err", text: error.message } : { kind: "ok", text: "Yeni adrese doğrulama bağlantısı gönderildi. Onayladığınızda giriş adresiniz değişir." });
  }
  return (
    <div className="grid grid-2">
      <section className="card form">
        <h3>Giriş e-postası (kullanıcı adı)</h3>
        <div className="field"><label htmlFor="em">E-posta</label><input id="em" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <button className="btn btn-outline btn-sm" onClick={saveEmail}>E-postayı değiştir</button>
      </section>
      <form className="card form" onSubmit={savePw}>
        <h3>Şifre değiştir</h3>
        <div className="field"><label htmlFor="p1">Yeni şifre</label><input id="p1" type="password" autoComplete="new-password" value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} /></div>
        <div className="field"><label htmlFor="p2">Yeni şifre (tekrar)</label><input id="p2" type="password" autoComplete="new-password" value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} /></div>
        <button className="btn btn-gold btn-sm">Şifreyi kaydet</button>
      </form>
      {msg && <div className={`notice notice-${msg.kind}`}>{msg.text}</div>}
    </div>
  );
}
