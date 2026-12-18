// Uygulama içi arama için sinyal kanalı: iki taraf bağlantı bilgisini (offer/answer/ICE) bu kanaldan değiş tokuş eder.
// Görüntü ve ses telefondan telefona doğrudan (WebRTC) akar; sunucudan geçmez.
// Gerçek sürüm: Supabase Realtime yayın kanalı. Önizleme (DEMO): yalnız aynı tarayıcıdaki sekmeler arasında çalışır.
import { DEMO, supabase } from "./supabase";

export interface Signal { send(d: unknown): void; close(): void }

/** Arama kimliği: tahmin edilemez rastgele değer */
export function newCallId() {
  const b = new Uint8Array(12);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(b);
  else for (let i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256);
  return Array.from(b, (x) => x.toString(36).padStart(2, "0")).join("").slice(0, 20);
}

/** Arama mesajı gövdesi: "📞 Sesli arama [arama:<id>:ses]" */
export const callBody = (id: string, mode: "ses" | "video") => `${mode === "ses" ? "📞 Sesli arama" : "📹 Görüntülü arama"} [arama:${id}:${mode}]`;
export function parseCall(body: string): { id: string; mode: "ses" | "video" } | null {
  const m = /\[arama:([a-z0-9]{8,32}):(ses|video)\]/.exec(body);
  return m ? { id: m[1], mode: m[2] as "ses" | "video" } : null;
}

/** Bağlantı için STUN sunucusu (+ ayarlanmışsa TURN). TURN olmadan bazı mobil şebekelerde bağlantı kurulamayabilir. */
export function iceServers() {
  const list: { urls: string | string[]; username?: string; credential?: string }[] = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }];
  const turn = process.env.EXPO_PUBLIC_TURN_URL;
  if (turn) list.push({ urls: turn, username: process.env.EXPO_PUBLIC_TURN_USER, credential: process.env.EXPO_PUBLIC_TURN_PASS });
  return list;
}

/** Cihazlar arası arama bu sürümde mümkün mü? */
export function callsAvailable(): boolean {
  return !DEMO || typeof BroadcastChannel !== "undefined";
}

export function openSignal(callId: string, onMsg: (d: unknown) => void): Signal | null {
  if (DEMO) {
    if (typeof BroadcastChannel === "undefined") return null;
    const bc = new BroadcastChannel(`safak-arama-${callId}`);
    bc.onmessage = (e) => onMsg(e.data);
    return { send: (d) => bc.postMessage(d), close: () => bc.close() };
  }
  const ch = supabase.channel(`arama-${callId}`, { config: { broadcast: { self: false } } });
  ch.on("broadcast", { event: "s" }, (p) => onMsg(p.payload)).subscribe();
  return { send: (d) => { void ch.send({ type: "broadcast", event: "s", payload: d as Record<string, unknown> }); }, close: () => { void supabase.removeChannel(ch); } };
}
