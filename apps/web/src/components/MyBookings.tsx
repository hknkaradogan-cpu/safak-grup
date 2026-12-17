"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { formatTL } from "@safak/pricing";
import { supabaseBrowser } from "@/lib/supabase/client";
import { CATEGORY_LABEL, STATUS_BADGE, STATUS_LABEL, fmtDate } from "@/lib/labels";
import { Timeline } from "./Timeline";

interface Booking {
  id: string; code: string; category: string; total: number; price_published: boolean; day: string; status: string;
  address: string; district: string; city: string;
  time_slots: { label: string } | null;
  booking_events: { status: string; created_at: string }[];
  reviews: { id: number }[];
}

export function MyBookings() {
  const [rows, setRows] = useState<Booking[] | null>(null);
  const [err, setErr] = useState<string>();

  const load = useCallback(async () => {
    const { data, error } = await supabaseBrowser()
      .from("bookings")
      .select("id, code, category, total, price_published, day, status, address, district, city, time_slots(label), booking_events(status, created_at), reviews(id)")
      .order("created_at", { ascending: false });
    if (error) setErr(error.message);
    setRows((data as unknown as Booking[]) ?? []);
  }, []);

  useEffect(() => {
    load();
    // Canlı takip: durum değişince ekran güncellenir
    const ch = supabaseBrowser().channel("my-bookings").on("postgres_changes", { event: "*", schema: "public", table: "bookings" }, load).subscribe();
    return () => { supabaseBrowser().removeChannel(ch); };
  }, [load]);

  async function cancel(id: string) {
    if (!confirm("Bu randevuyu iptal etmek istediğinize emin misiniz?")) return;
    const { error } = await supabaseBrowser().rpc("customer_cancel_booking", { p_booking: id });
    if (error) alert(error.message);
    load();
  }

  async function review(id: string) {
    const rating = Number(prompt("Hizmetimize 1 ile 5 arasında puan verin:", "5"));
    if (!(rating >= 1 && rating <= 5)) return;
    const comment = prompt("Yorumunuz (isteğe bağlı):") ?? "";
    const { error } = await supabaseBrowser().from("reviews").insert({ booking_id: id, rating, comment });
    alert(error ? error.message : "Teşekkürler! Yorumunuz onaydan sonra yayınlanacak.");
    load();
  }

  if (err) return <div className="notice notice-err">{err}</div>;
  if (!rows) return <p className="muted">Yükleniyor…</p>;
  if (!rows.length)
    return (
      <div className="card">
        <p>Henüz randevunuz yok.</p>
        <Link href="/fiyat-hesapla" className="btn btn-gold">Fiyat hesapla ve randevu al</Link>
      </div>
    );

  return (
    <div className="grid grid-2">
      {rows.map((b) => (
        <article key={b.id} className="card">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
            <b>{CATEGORY_LABEL[b.category]} · #{b.code}</b>
            <span className={`badge ${STATUS_BADGE[b.status]}`}>{STATUS_LABEL[b.status]}</span>
          </div>
          <p className="muted" style={{ margin: "6px 0 12px" }}>
            {fmtDate(b.day)} · {b.time_slots?.label}<br />{b.district}, {b.city}
          </p>
          <p style={{ margin: "0 0 12px" }}>
            <b>{formatTL(Number(b.total))}</b> {!b.price_published && <span className="badge badge-warn">tahmini</span>}
          </p>
          <Timeline status={b.status} events={b.booking_events} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {(b.status === "beklemede" || b.status === "onaylandi") && <button className="btn btn-outline btn-sm" onClick={() => cancel(b.id)}>İptal et</button>}
            {b.status === "tamamlandi" && !b.reviews.length && <button className="btn btn-gold btn-sm" onClick={() => review(b.id)}>Değerlendir</button>}
          </div>
        </article>
      ))}
    </div>
  );
}
