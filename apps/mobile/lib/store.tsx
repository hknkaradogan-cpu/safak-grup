// Uygulama durumu: oturum, profil, güncel tarife ve hesaplama taslağı
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import type { QuoteInput } from "@safak/pricing";
import { fetchConfig, type AppConfig } from "./api";
import { supabase } from "./supabase";

type Role = "musteri" | "personel" | "ekip_sefi" | "yonetici";
interface Profile { id: string; role: Role; full_name: string | null; phone: string | null }
interface Ctx {
  session: Session | null;
  profile: Profile | null;
  config: AppConfig | null;
  configError: string | null;
  reloadConfig: () => Promise<void>;
  draft: QuoteInput | null;
  setDraft: (d: QuoteInput | null) => void;
}

const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [draft, setDraft] = useState<QuoteInput | null>(null);

  const reloadConfig = useCallback(async () => {
    try {
      const c = await fetchConfig();
      setConfig(c);
      setConfigError(c.error ?? null);
    } catch (e) {
      setConfigError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    reloadConfig();
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    // Yönetici fiyat değiştirince uygulama yeni tarifeyi otomatik alır
    const ch = supabase.channel("prices").on("postgres_changes", { event: "*", schema: "public", table: "price_items" }, reloadConfig).subscribe();
    return () => { data.subscription.unsubscribe(); supabase.removeChannel(ch); };
  }, [reloadConfig]);

  useEffect(() => {
    if (!session) { setProfile(null); return; }
    supabase.from("profiles").select("id, role, full_name, phone").eq("id", session.user.id).single().then(({ data }) => setProfile(data as Profile));
  }, [session]);

  return <AppCtx.Provider value={{ session, profile, config, configError, reloadConfig, draft, setDraft }}>{children}</AppCtx.Provider>;
}
