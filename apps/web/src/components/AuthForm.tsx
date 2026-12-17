"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { isValidTrPhone } from "@safak/pricing";
import { browserConfigured, supabaseBrowser } from "@/lib/supabase/client";

export function AuthForm({ mode }: { mode: "giris" | "kayit" }) {
  const router = useRouter();
  const next = useSearchParams().get("sonra") || "/hesabim";
  const [f, setF] = useState({ email: "", password: "", fullName: "", phone: "", kvkk: false });
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!browserConfigured) return setMsg({ kind: "err", text: "Sistem kurulumu tamamlanmadı (Supabase anahtarları eksik)." });
    const sb = supabaseBrowser();
    if (mode === "kayit") {
      if (!f.fullName.trim()) return setMsg({ kind: "err", text: "Ad soyad girin." });
      if (!isValidTrPhone(f.phone)) return setMsg({ kind: "err", text: "Geçerli bir cep telefonu girin." });
      if (f.password.length < 8) return setMsg({ kind: "err", text: "Şifre en az 8 karakter olmalı." });
      if (!f.kvkk) return setMsg({ kind: "err", text: "KVKK aydınlatma metnini onaylamalısınız." });
      setBusy(true);
      const { data, error } = await sb.auth.signUp({
        email: f.email.trim(),
        password: f.password,
        options: {
          data: { full_name: f.fullName.trim(), phone: f.phone.replace(/\s/g, ""), kvkk_consent: "true" },
          emailRedirectTo: `${window.location.origin}/auth/callback?sonra=${encodeURIComponent(next)}`,
        },
      });
      setBusy(false);
      if (error) return setMsg({ kind: "err", text: error.message });
      if (!data.session) return setMsg({ kind: "ok", text: "Kaydınız alındı. E-postanıza gelen bağlantıya tıklayarak hesabınızı doğrulayın." });
    } else {
      setBusy(true);
      const { error } = await sb.auth.signInWithPassword({ email: f.email.trim(), password: f.password });
      setBusy(false);
      if (error) return setMsg({ kind: "err", text: "E-posta veya şifre hatalı." });
    }
    router.push(next);
    router.refresh();
  }

  async function reset() {
    if (!f.email) return setMsg({ kind: "err", text: "Önce e-posta adresinizi yazın." });
    await supabaseBrowser().auth.resetPasswordForEmail(f.email.trim(), { redirectTo: `${window.location.origin}/auth/callback?sonra=/hesabim` });
    setMsg({ kind: "ok", text: "Şifre sıfırlama bağlantısı e-postanıza gönderildi." });
  }

  return (
    <form className="card form" onSubmit={submit} style={{ maxWidth: 460, margin: "0 auto" }}>
      <h2>{mode === "giris" ? "Giriş yap" : "Üye ol"}</h2>
      {mode === "kayit" && (
        <>
          <div className="field"><label htmlFor="n">Ad soyad</label><input id="n" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} autoComplete="name" /></div>
          <div className="field"><label htmlFor="p">Cep telefonu</label><input id="p" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="05xx xxx xx xx" autoComplete="tel" /></div>
        </>
      )}
      <div className="field"><label htmlFor="e">E-posta</label><input id="e" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></div>
      <div className="field"><label htmlFor="s">Şifre</label><input id="s" type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete={mode === "giris" ? "current-password" : "new-password"} /></div>
      {mode === "kayit" && (
        <label className="check">
          <input type="checkbox" checked={f.kvkk} onChange={(e) => setF({ ...f, kvkk: e.target.checked })} />
          <span><Link href="/kvkk" target="_blank">KVKK Aydınlatma Metni</Link>&apos;ni okudum ve kabul ediyorum.</span>
        </label>
      )}
      {msg && <div className={`notice notice-${msg.kind === "ok" ? "ok" : "err"}`} role="alert">{msg.text}</div>}
      <button className="btn btn-navy btn-block" disabled={busy}>{busy ? "Lütfen bekleyin…" : mode === "giris" ? "Giriş yap" : "Üye ol"}</button>
      {mode === "giris" ? (
        <p className="center muted" style={{ margin: 0 }}>
          Hesabınız yok mu? <Link href={`/kayit?sonra=${encodeURIComponent(next)}`}>Üye olun</Link> · <button type="button" onClick={reset} style={{ background: "none", border: 0, color: "inherit", textDecoration: "underline", cursor: "pointer" }}>Şifremi unuttum</button>
        </p>
      ) : (
        <p className="center muted" style={{ margin: 0 }}>Zaten üye misiniz? <Link href={`/giris?sonra=${encodeURIComponent(next)}`}>Giriş yapın</Link></p>
      )}
    </form>
  );
}
