// Arama sayfasını web sürümünde iframe içinde çalıştırır.
import { createElement, forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { CALL_PAGE } from "@/lib/callPage";

export interface CallFrameHandle { post(m: unknown): void }
export const CallFrame = forwardRef<CallFrameHandle, { onMessage: (m: Record<string, any>) => void }>(function CallFrame({ onMessage }, ref) { // eslint-disable-line @typescript-eslint/no-explicit-any
  const frame = useRef<HTMLIFrameElement | null>(null);
  const cb = useRef(onMessage); cb.current = onMessage;
  useImperativeHandle(ref, () => ({ post: (m) => frame.current?.contentWindow?.postMessage({ __arama_in: m }, "*") }), []);
  useEffect(() => {
    const h = (e: MessageEvent) => { if (e.source === frame.current?.contentWindow && e.data?.__arama) { try { cb.current(JSON.parse(e.data.__arama)); } catch { /* yok say */ } } };
    window.addEventListener("message", h);
    return () => window.removeEventListener("message", h);
  }, []);
  return createElement("iframe", { ref: frame, srcDoc: CALL_PAGE, title: "Arama", allow: "camera; microphone; autoplay", style: { border: 0, width: "100%", height: "100%", flex: 1, background: "#071b47" } });
});
