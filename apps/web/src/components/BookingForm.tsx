"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { calculateQuote, formatTL, type PriceTable, type QuoteInput } from "@safak/pricing";
import { DRAFT_KEY } from "./Calculator";

interface Slot { slot_id: number; label: string; available: boolean; capacity: number; booked: number }

function nextDays(n: number) {
  const out: string[] = [];
  const d = new Date();
  for (let i = 1; i <= n; i++) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
    out.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`);
  }
  return out;
}
const dayLabel = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString("tr-TR", { weekday: "short", day: "numeric", month: "short" });

export function BookingForm({ prices, published, defaultPhone }: { prices: PriceTable; published: boolean; defaultPhone?: string }) {
  const [draft, setDraft] = useState<QuoteInput | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [day, setDay] = useState<string>();
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slotId, setSlotId] = useState<number>();
  const [f, setF] = useState({ city: "", district: "", address: "", phone: defaultPhone ?? "", note: "", kvkkConsent: false });
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string; code?: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try { setDraft(JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null")); } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!day) return;
    setSlots(null); setSlotId(undefined);
    fetch(`/api/availability?gun=${day}`).then((r) => r.json()).then((d) => setSlots(d.slots ?? [])).catch(() => setSlots([]));
  }, [day]);

  const quote = useMemo(() => (draft ? calculateQuote(draft, prices, published) : null), [draft, prices, published]);
  const days = useMemo(() => nextDays(30), []);

  if (!loaded) return null;
  if (!draft || !quote) {
    return (
      <div className="card">
        <p>Önce hizmet bilgilerinizi girip fiyatınızı hesaplayın.</p>
        <Link href="/fiyat-hesapla" className="btn btn-gold">Fiyat Hesapla</Link>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!day) local.day = "Tarih seçin.";
    if (!slotId) local.slotId = "Saat aralığı seçin.";
    if (!f.city.trim()) local.city = "Şehir girin.";
    if (!f.district.trim()) local.district = "İlçe girin.";
    if (f.address.trim().length < 10) local.address = "Açık adresinizi girin.";
    if (!f.kvkkConsent) local.kvkk = "KVKK aydınlatma metnini onaylamalısınız.";
    setIssues(local);
    if (Object.keys(local).length) return;
    setBusy(true); setMsg(null);
    const res = await fetch("/api/bookings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ quote: draft, day, slotId, ...f }) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setIssues(d.issues ?? {});
      setMsg({ kind: "err", text: d.error ?? "Bir hata oluştu." });
      if (res.status === 409 && day) setDay(day.slice()); // müsaitliği tazele
      return;
    }
    sessionStorage.removeItem(DRAFT_KEY);
    setMsg({ kind: "ok", text: "Randevu talebiniz alındı.", code: d.booking.code });
  }

  if (msg?.kind === "ok") {
    return (
      <div className="card center">
        <div style={{ fontSize: 48 }} aria-hidden>✅</div>
        <h2>Randevu talebiniz alındı</h2>
        <p>Takip kodu: <b>{msg.code}</b></p>
        <p className="muted">Ekibimiz talebinizi onayladığında size bildirim gönderilecek. Durumu &quot;Randevularım&quot; sayfasından takip edebilirsiniz.</p>
        <p className="muted" style={{ fontSize: "0.85rem" }}>Online ödeme alınmadı; ödeme yöntemi onay aşamasında size iletilir.</p>
        <Link href="/hesabim" className="btn btn-navy">Randevularım</Link>
      </div>
    );
  }

  return (
    <form className="calc-layout" onSubmit={submit} noValidate>
      <div className="card form">
        <div className="steps" aria-hidden><span className="on">1</span><i /><span className="on">2</span><i /><span className={slotId ? "on" : ""}>3</span></div>
        <div className={`field${issues.day ? " has-error" : ""}`}>
          <label>Tarih seçin</label>
          <div className="chips">
            {days.map((d) => (
              <button type="button" key={d} className="chip" aria-pressed={day === d} onClick={() => setDay(d)}>{dayLabel(d)}</button>
            ))}
          </div>
          {issues.day && <span className="error">{issues.day}</span>}
        </div>
        {day && (
          <div className={`field${issues.slotId ? " has-error" : ""}`}>
            <label>Saat aralığı</label>
            {slots === null ? <span className="muted">Müsaitlik kontrol ediliyor…</span> : slots.length === 0 ? <span className="muted">Bu gün için uygun saat yok.</span> : (
              <div className="chips">
                {slots.map((s) => (
                  <button type="button" key={s.slot_id} className="chip" disabled={!s.available} aria-pressed={slotId === s.slot_id} onClick={() => setSlotId(s.slot_id)} title={s.available ? "Müsait" : "Dolu"}>
                    {s.label}{!s.available && " (dolu)"}
                  </button>
                ))}
              </div>
            )}
            {issues.slotId && <span className="error">{issues.slotId}</span>}
          </div>
        )}
        <div className="row">
          <div className={`field${issues.city ? " has-error" : ""}`}>
            <label htmlFor="city">Şehir</label>
            <input id="city" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} autoComplete="address-level1" />
            {issues.city && <span className="error">{issues.city}</span>}
          </div>
          <div className={`field${issues.district ? " has-error" : ""}`}>
            <label htmlFor="district">İlçe</label>
            <input id="district" value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} autoComplete="address-level2" />
            {issues.district && <span className="error">{issues.district}</span>}
          </div>
        </div>
        <div className={`field${issues.address ? " has-error" : ""}`}>
          <label htmlFor="address">Açık adres</label>
          <textarea id="address" rows={3} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} autoComplete="street-address" />
          {issues.address && <span className="error">{issues.address}</span>}
        </div>
        <div className={`field${issues.phone ? " has-error" : ""}`}>
          <label htmlFor="phone">Cep telefonu</label>
          <input id="phone" type="tel" inputMode="tel" placeholder="05xx xxx xx xx" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" />
          {issues.phone && <span className="error">{issues.phone}</span>}
        </div>
        <div className="field">
          <label htmlFor="note">Özel açıklama (isteğe bağlı)</label>
          <textarea id="note" rows={3} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Evcil hayvan, anahtar teslimi, park yeri..." />
        </div>
        <label className={`check${issues.kvkk ? " has-error" : ""}`}>
          <input type="checkbox" checked={f.kvkkConsent} onChange={(e) => setF({ ...f, kvkkConsent: e.target.checked })} />
          <span><Link href="/kvkk" target="_blank">KVKK Aydınlatma Metni</Link>&apos;ni okudum; adres ve iletişim bilgilerimin hizmetin yerine getirilmesi amacıyla işlenmesini kabul ediyorum.</span>
        </label>
        {issues.kvkk && <span className="error">{issues.kvkk}</span>}
      </div>
      <aside className="card price-box">
        <span className="muted">{quote.quoteOnly ? "Keşif randevusu" : published ? "Toplam fiyat" : "Tahmini tutar"}</span>
        {!quote.quoteOnly && <div className="price-total">{formatTL(quote.total)}</div>}
        {!published && !quote.quoteOnly && <div className="notice notice-warn">Tutar bilgi amaçlıdır; kesin fiyat onayda bildirilir.</div>}
        <ul className="price-lines">
          {quote.lines.map((l) => (<li key={l.key + l.label}><span>{l.label}</span><b>{formatTL(l.amount)}</b></li>))}
        </ul>
        <Link href="/fiyat-hesapla" className="muted" style={{ fontSize: "0.88rem" }}>← Bilgileri düzenle</Link>
        {msg?.kind === "err" && <div className="notice notice-err" role="alert" style={{ marginTop: 12 }}>{msg.text}</div>}
        <button className="btn btn-gold btn-block" style={{ marginTop: 14 }} disabled={busy}>{busy ? "Gönderiliyor…" : "Randevuyu oluştur"}</button>
      </aside>
    </form>
  );
}
