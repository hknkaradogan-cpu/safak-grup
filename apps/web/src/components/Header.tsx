"use client";
import Link from "next/link";
import { useState } from "react";
import { NAV } from "@/lib/site";

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="May Şafak Grup ana sayfa">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="" width={44} height={44} className="logo-img" />
      <span>
        <b>
          MAY <span>ŞAFAK</span> GRUP
        </b>
        <small>Temizlik ve Personel Hizmetleri</small>
      </span>
    </Link>
  );
}

export function Header({ loggedIn, role }: { loggedIn: boolean; role?: string | null }) {
  const [open, setOpen] = useState(false);
  const panel = role === "yonetici" || role === "ekip_sefi" ? "/yonetim" : role === "personel" ? "/personel-paneli" : "/hesabim";
  return (
    <header className="header">
      <div className="container">
        <Logo />
        <nav className="nav" aria-label="Ana menü">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}>
              {n.label}
            </Link>
          ))}
          <Link href={loggedIn ? panel : "/giris"}>{loggedIn ? "Hesabım" : "Giriş"}</Link>
        </nav>
        <Link href="/fiyat-hesapla" className="btn btn-gold btn-sm">
          Teklif Al ➤
        </Link>
        <button className="menu-toggle" aria-label="Menüyü aç" aria-expanded={open} onClick={() => setOpen(!open)}>
          ☰
        </button>
      </div>
      {open && (
        <nav className="mobile-nav" aria-label="Mobil menü" onClick={() => setOpen(false)}>
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}>
              {n.label}
            </Link>
          ))}
          <Link href="/insan-kaynaklari">İnsan Kaynakları</Link>
          <Link href={loggedIn ? panel : "/giris"}>{loggedIn ? "Hesabım" : "Giriş / Üye ol"}</Link>
        </nav>
      )}
    </header>
  );
}
