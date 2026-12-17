// Cüzdanım: uygulama içi bakiye. Gerçek sürümde bakiye lisanslı ödeme kuruluşunda tutulur;
// May Şafak Grup müşteri parasını kendi hesabında bekletmez.
import { KScroll } from "@/components/KScroll";
import { useCallback, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Linking, Text, View } from "react-native";
import { formatTL } from "@safak/pricing";
import { CountUp, FadeIn } from "@/components/fx";
import { Btn, Card, Chips, DemoBanner, Field, H, Muted, Notice } from "@/components/ui";
import { getWallet, topUpWallet } from "@/lib/data";
import { fmtDT } from "@/lib/labels";
import { useApp } from "@/lib/store";
import { DEMO } from "@/lib/supabase";
import { C } from "@/lib/theme";

export default function Wallet() {
  const { gerekli } = useLocalSearchParams<{ gerekli?: string }>();
  const { profile } = useApp();
  const [w, setW] = useState<Awaited<ReturnType<typeof getWallet>>>();
  const [amount, setAmount] = useState(gerekli ? String(Math.ceil(Number(gerekli))) : "");
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => { getWallet().then(setW).catch(() => {}); }, []);
  useFocusEffect(load);

  if (profile?.role !== "musteri") return <View style={{ padding: 16 }}><Notice kind="info">Cüzdan müşteri hesapları içindir.</Notice><Btn icon="log-in" title="Giriş yap" onPress={() => router.push({ pathname: "/giris", params: { tur: "musteri" } })} /></View>;

  async function topUp() {
    setBusy(true); setMsg(null);
    try {
      const r = await topUpWallet(Number(amount.replace(/\D/g, "")));
      if (r.redirectUrl) await Linking.openURL(r.redirectUrl);
      else { setMsg({ kind: "ok", text: `Bakiye yüklendi${DEMO ? " (önizleme, gerçek para yok)" : ""}.` }); setAmount(""); load(); }
    } catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
    setBusy(false);
  }

  return (
    <KScroll contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {DEMO && <DemoBanner />}
      <FadeIn>
        <Card style={{ backgroundColor: C.navy800 }}>
          <Text style={{ color: "#c7d6fb", fontWeight: "700" }}>Cüzdan bakiyeniz</Text>
          <CountUp value={w?.balance ?? 0} style={{ color: C.white, fontSize: 36, fontWeight: "900" }} />
          <Text style={{ color: "#c7d6fb" }}>Randevu öderken "Cüzdan bakiyesi"ni seçebilirsiniz. İptal edilen işin parası cüzdana geri döner.</Text>
        </Card>
      </FadeIn>
      {w && !w.enabled ? (
        <Notice kind="info">Cüzdan, ödeme kuruluşu (iyzico / PayTR) anlaşması tamamlanınca açılacak. Şimdilik kartla ödeyebilirsiniz.</Notice>
      ) : (
        <Card>
          <H icon="add-circle">Bakiye yükle</H>
          <Chips options={[250, 500, 1000, 2500].map((v) => ({ code: String(v), label: formatTL(v) }))} value={amount} onChange={setAmount} />
          <Field label="Tutar (TL)" keyboardType="number-pad" value={amount} onChangeText={setAmount} placeholder="ör. 1500" />
          {DEMO ? <Notice kind="warn">Önizleme: kart bilgisi istenmez, yüklenen bakiye sanaldır.</Notice> : <Notice kind="info">Yükleme, ödeme kuruluşunun güvenli kart sayfasında yapılır.</Notice>}
          {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
          <Btn kind="gold" icon="lock-closed" title={`${amount ? formatTL(Number(amount.replace(/\D/g, "")) || 0) : ""} yükle`} onPress={topUp} loading={busy} disabled={!Number(amount)} />
          {gerekli ? <Btn kind="outline" icon="arrow-back" title="Ödemeye dön" onPress={() => router.back()} style={{ marginTop: 10 }} /> : null}
        </Card>
      )}
      <Card>
        <H icon="receipt">Hareketler</H>
        {!w?.tx.length && <Muted>Henüz hareket yok.</Muted>}
        {w?.tx.map((t, i) => (
          <View key={i} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#eef1f7" }}>
            <View style={{ flex: 1 }}><Text style={{ color: C.ink, fontWeight: "700" }}>{t.note}</Text><Muted>{fmtDT(t.at)}</Muted></View>
            <Text style={{ fontWeight: "900", color: t.amount >= 0 ? C.ok : C.ink }}>{t.amount >= 0 ? "+" : "−"}{formatTL(Math.abs(t.amount))}</Text>
          </View>
        ))}
      </Card>
    </KScroll>
  );
}
