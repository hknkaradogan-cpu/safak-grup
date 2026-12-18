// Uygulama durumu: oturum, profil (adres dahil), güncel tarife ve hesaplama taslağı
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import type { QuoteInput } from "@safak/pricing";
import { fetchConfig, type AppConfig } from "./api";
import * as demo from "./demo";
import { DEMO, supabase } from "./supabase";
import { shouldForget } from "./remember";

export type Role = demo.Role | "personel_aday";
export interface Profile { id: string; role: Role; full_name: string | null; phone: string | null; city: string; district: string; address: string; username?: string; mustChange?: boolean }
export type LoginKind = "musteri" | "personel" | "yonetici";
export interface RegisterForm { full_name: string; phone: string; password: string; email?: string; city?: string; district?: string; address?: string }

interface Ctx {
  userId: string | null;
  profile: Profile | null;
  config: AppConfig | null;
  configError: string | null;
  reloadConfig: () => Promise<void>;
  draft: QuoteInput | null;
  setDraft: (d: QuoteInput | null) => void;
  /** Şifreli giriş. Önizleme: telefon (müşteri/personel) veya kullanıcı adı (yönetici). Gerçek sürüm: e-posta. */
  login: (kind: LoginKind, identifier: string, password: string) => Promise<void>;
  /** Müşteri kaydı oturumu açar; personel kaydı yönetici onayına düşer (null döner) */
  register: (kind: "musteri" | "personel", f: RegisterForm) => Promise<"girildi" | "onay_bekliyor">;
  updateAddress: (f: { city: string; district: string; address: string; phone?: string }) => Promise<void>;
  signOut: () => Promise<void>;
  /** Kullanıcı adı / şifre değiştir (mevcut şifre ile) */
  changeCredentials: (current: string, f: { username?: string; password?: string }) => Promise<void>;
  /** Yönetici bir şey değiştirince kısa süre görünen bilgi ("Fiyatlar güncellendi") */
  liveNotice: string | null;
}

const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);

export class AuthError extends Error { constructor(m: string, public issues?: Record<string, string>) { super(m); } }

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [draft, setDraft] = useState<QuoteInput | null>(null);

  const [liveNotice, setLiveNotice] = useState<string | null>(null);
  const lastPrices = useRef<string | null>(null);
  const reloadConfig = useCallback(async () => {
    try {
      const c = await fetchConfig();
      const sig = JSON.stringify(c.prices) + c.published;
      if (lastPrices.current && lastPrices.current !== sig) {
        setLiveNotice("Fiyatlar güncellendi");
        setTimeout(() => setLiveNotice(null), 3500);
      }
      lastPrices.current = sig;
      setConfig(c);
      setConfigError(DEMO ? null : c.error ?? null);
    } catch (e) {
      setConfigError((e as Error).message);
    }
  }, []);

  const applyDemo = (a: demo.PublicAccount | null) => {
    setUserId(a?.id ?? null);
    setProfile(a ? { ...a, phone: a.phone } : null);
  };

  const loadRealProfile = useCallback(async (uid: string | null) => {
    setUserId(uid);
    if (!uid) return setProfile(null);
    const { data } = await supabase.from("profiles").select("id, role, full_name, phone, city, district, address").eq("id", uid).single();
    setProfile(data ? { ...(data as Profile), city: data.city ?? "", district: data.district ?? "", address: data.address ?? "" } : null);
  }, []);

  // Müşteri hiçbir şey yapmadan güncel fiyat: uygulama öne gelince ve her 30 saniyede bir tazele
  useEffect(() => {
    const t = setInterval(() => { if (AppState.currentState === "active") reloadConfig(); }, 30_000);
    const sub = AppState.addEventListener("change", (st) => { if (st === "active") reloadConfig(); });
    return () => { clearInterval(t); sub.remove(); };
  }, [reloadConfig]);

  useEffect(() => {
    reloadConfig();
    // "Beni hatırla" kapalıysa açılışta önceki oturum kapatılır
    const start = shouldForget().then(async (forget) => {
      if (!forget) return;
      if (DEMO) await demo.demoLogout(); else await supabase.auth.signOut();
    }).catch(() => {});
    if (DEMO) { start.then(() => demo.demoCurrent()).then(applyDemo); return; }
    start.then(() => supabase.auth.getSession()).then(({ data }) => loadRealProfile(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => { loadRealProfile(s?.user.id ?? null); });
    // Realtime: yönetici kaydettiği anda (fiyat, ayar, fotoğraf) açık uygulamalar yenilenir
    const ch = supabase.channel("prices")
      .on("postgres_changes", { event: "*", schema: "public", table: "price_items" }, reloadConfig)
      .on("postgres_changes", { event: "*", schema: "public", table: "settings" }, reloadConfig)
      .subscribe();
    return () => { data.subscription.unsubscribe(); supabase.removeChannel(ch); };
  }, [reloadConfig, loadRealProfile]);

  const login = useCallback(async (kind: LoginKind, identifier: string, password: string) => {
    if (DEMO) {
      try { applyDemo(await demo.demoLogin(kind, identifier, password)); } catch (e) { throw new AuthError((e as Error).message); }
      return;
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email: identifier.trim(), password });
    if (error || !data.user) throw new AuthError("E-posta veya şifre hatalı.");
    const { data: p } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
    const role = p?.role as Role | undefined;
    const ok = kind === "yonetici" ? role === "yonetici" : kind === "personel" ? role === "personel" || role === "ekip_sefi" || role === "personel_aday" : role === "musteri";
    if (!ok) { await supabase.auth.signOut(); throw new AuthError(kind === "yonetici" ? "Bu hesap yönetici değil." : kind === "personel" ? "Bu hesap personel hesabı değil." : "Bu bir personel/yönetici hesabı. Lütfen ilgili sekmeden giriş yapın."); }
    if (role === "personel_aday") { await supabase.auth.signOut(); throw new AuthError("Personel kaydınız yönetici onayı bekliyor."); }
    await loadRealProfile(data.user.id);
  }, [loadRealProfile]);

  const register = useCallback(async (kind: "musteri" | "personel", f: RegisterForm): Promise<"girildi" | "onay_bekliyor"> => {
    if (DEMO) {
      try {
        const a = await demo.demoRegister(kind, f);
        if (a) { applyDemo(a); return "girildi"; }
        return "onay_bekliyor";
      } catch (e) { throw new AuthError((e as Error).message, (e as demo.DemoError).issues); }
    }
    if (!f.email) throw new AuthError("E-posta girin.", { email: "E-posta girin." });
    const { data, error } = await supabase.auth.signUp({
      email: f.email.trim(), password: f.password,
      options: { data: { full_name: f.full_name, phone: f.phone, city: f.city, district: f.district, address: f.address, kvkk_consent: "true", staff_application: kind === "personel" ? "true" : "false" } },
    });
    if (error) throw new AuthError(error.message);
    if (kind === "personel") { await supabase.auth.signOut(); return "onay_bekliyor"; }
    if (!data.session) throw new AuthError("Kaydınız alındı. E-postanızdaki bağlantıyla hesabınızı doğrulayıp giriş yapın.");
    await loadRealProfile(data.user!.id);
    return "girildi";
  }, [loadRealProfile]);

  const updateAddress = useCallback(async (f: { city: string; district: string; address: string; phone?: string }) => {
    if (DEMO) { applyDemo(await demo.demoUpdateAddress(f)); return; }
    if (!userId) return;
    await supabase.from("profiles").update({ city: f.city, district: f.district, address: f.address, ...(f.phone ? { phone: f.phone } : {}) }).eq("id", userId);
    await loadRealProfile(userId);
  }, [userId, loadRealProfile]);

  const signOut = useCallback(async () => {
    if (DEMO) { await demo.demoLogout(); applyDemo(null); return; }
    await supabase.auth.signOut();
  }, []);

  const changeCredentials = useCallback(async (current: string, f: { username?: string; password?: string }) => {
    if (DEMO) {
      try { applyDemo(await demo.demoChangeCredentials(current, f)); } catch (e) { throw new AuthError((e as Error).message); }
      return;
    }
    const { data: u } = await supabase.auth.getUser();
    if (!u.user?.email) throw new AuthError("Oturum bulunamadı.");
    const { error: e1 } = await supabase.auth.signInWithPassword({ email: u.user.email, password: current });
    if (e1) throw new AuthError("Mevcut şifre hatalı.");
    if (f.password) { const { error } = await supabase.auth.updateUser({ password: f.password }); if (error) throw new AuthError(error.message); }
    if (f.username && f.username !== u.user.email) { const { error } = await supabase.auth.updateUser({ email: f.username }); if (error) throw new AuthError(error.message); }
  }, []);

  return <AppCtx.Provider value={{ userId, profile, config, configError, reloadConfig, draft, setDraft, login, register, updateAddress, signOut, changeCredentials, liveNotice }}>{children}</AppCtx.Provider>;
}
