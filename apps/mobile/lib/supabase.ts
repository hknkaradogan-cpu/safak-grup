import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState } from "react-native";

export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/$/, "");
export const configured = Boolean(SUPABASE_URL && SUPABASE_ANON && API_URL);
/** Önizleme sürümü: sunucu yoksa veya EXPO_PUBLIC_DEMO=1 ise veriler cihazda tutulur */
export const DEMO = process.env.EXPO_PUBLIC_DEMO === "1" || !configured;

export const supabase = createClient(SUPABASE_URL || "https://onizleme.invalid", SUPABASE_ANON || "onizleme", {
  auth: { storage: AsyncStorage, autoRefreshToken: !DEMO, persistSession: !DEMO, detectSessionInUrl: false },
});

if (!DEMO) {
  AppState.addEventListener("change", (s) => {
    if (s === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
