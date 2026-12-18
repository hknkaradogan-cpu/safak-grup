// Arama sayfasını telefonda WebView içinde çalıştırır (kamera/mikrofon izni WebView üzerinden istenir).
import { forwardRef, useImperativeHandle, useRef, type ComponentType, type Ref } from "react";
import { WebView } from "react-native-webview";
import { CALL_PAGE } from "@/lib/callPage";

// Kütüphanenin sınıf tipleri React 19 ile uyuşmadığı için gevşek tiple kullanılır
const WV = WebView as unknown as ComponentType<Record<string, unknown> & { ref?: Ref<{ injectJavaScript(js: string): void }> }>;

export interface CallFrameHandle { post(m: unknown): void }
export const CallFrame = forwardRef<CallFrameHandle, { onMessage: (m: Record<string, any>) => void }>(function CallFrame({ onMessage }, ref) { // eslint-disable-line @typescript-eslint/no-explicit-any
  const wv = useRef<{ injectJavaScript(js: string): void }>(null);
  useImperativeHandle(ref, () => ({ post: (m) => wv.current?.injectJavaScript(`window.__in(${JSON.stringify(m)});true;`) }), []);
  return (
    <WV ref={wv} source={{ html: CALL_PAGE, baseUrl: "https://localhost/" }} originWhitelist={["*"]} style={{ flex: 1, backgroundColor: "#071b47" }}
      javaScriptEnabled mediaPlaybackRequiresUserAction={false} allowsInlineMediaPlayback mediaCapturePermissionGrantType="grant"
      onMessage={(e: { nativeEvent: { data: string } }) => { try { onMessage(JSON.parse(e.nativeEvent.data)); } catch { /* yok say */ } }} />
  );
});
