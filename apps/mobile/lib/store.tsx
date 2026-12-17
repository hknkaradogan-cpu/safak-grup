// Uygulama durumu: oturum, profil, güncel tarife ve hesaplama taslağı
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { QuoteInput } from "@safak/pricing";
import { fetchConfig, type AppConfig } from "./api";
import { demoSignIn, demoSignOut, demoUser, type Role } from "./demo";
import { DEMO, supabase } from "./supabase";

export interface Profile { id: string; role: Role; full_name: string | null; phone: string | null }
interface Ctx {
  /** Giriş yapmış kullanıcının kimliği (yoksa null) */
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  config: AppConfig | null;
  configError: string | null;
  reloadConfig: () => Promise<void>;
  draft: QuoteInput | null;
  setDraft: (d: QuoteInput | null) => void;
  /** Önizleme sürümünde rol seçerek giriş */
  demoLogin: (r: Role) => Promise<void>;
  signOut: () => Promise<void>;
}

const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [draft, setDraft] = useState<QuoteInput | null>(null);

  const reloadConfig = useCallback(async () => {
    try {
      const c = await fetchConfig();
      setConfig(c);
      setConfigError(DEMO ? null : c.error ?? null);
    } catch (e) {
      setConfigError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    reloadConfig();
    if (DEMO) {
      demoUser().then((u) => {
        if (!u) return;
        setUserId(`demo-${u.role}`); setProfile({ id: `demo-${u.role}`, role: u.role, full_name: u.full_name, phone: u.phone });
      });
      return;
    }
    const apply = (uid: string | null, mail: string | null) => { setUserId(uid); setEmail(mail); };
    supabase.auth.getSession().then(({ data }) => apply(data.session?.user.id ?? null, data.session?.user.email ?? null));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => apply(s?.user.id ?? null, s?.user.email ?? null));
    // Yönetici fiyat değiştirince uygulama yeni tarifeyi otomatik alır
    const ch = supabase.channel("prices").on("postgres_changes", { event: "*", schema: "public", table: "price_items" }, reloadConfig).subscribe();
    return () => { data.subscription.unsubscribe(); supabase.removeChannel(ch); };
  }, [reloadConfig]);

  useEffect(() => {
    if (DEMO) return;
    if (!userId) { setProfile(null); return; }
    supabase.from("profiles").select("id, role, full_name, phone").eq("id", userId).single().then(({ data }) => setProfile(data as Profile));
  }, [userId]);

  const demoLogin = useCallback(async (r: Role) => {
    const u = await demoSignIn(r);
    setUserId(`demo-${r}`); setProfile({ id: `demo-${r}`, role: r, full_name: u.full_name, phone: u.phone });
  }, []);
  const signOut = useCallback(async () => {
    if (DEMO) { await demoSignOut(); setUserId(null); setProfile(null); return; }
    await supabase.auth.signOut();
  }, []);

  return <AppCtx.Provider value={{ userId, email, profile, config, configError, reloadConfig, draft, setDraft, demoLogin, signOut }}>{children}</AppCtx.Provider>;
}
