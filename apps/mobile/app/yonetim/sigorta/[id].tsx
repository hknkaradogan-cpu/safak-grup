// Yönetici: personelin sigorta bilgileri ve "SGK girişi yapıldı" işareti. Yalnızca yönetici görür.
import { KScroll } from "@/components/KScroll";
import { useCallback, useState } from "react";
import { Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";
import { Badge, Btn, Card, DemoBanner, Field, H, Muted, Notice } from "@/components/ui";
import { insuranceOf, markSgkDone, type InsuranceView } from "@/lib/data";
import { useApp } from "@/lib/store";
import { DEMO } from "@/lib/supabase";
import { C } from "@/lib/theme";

const today = () => { const d = new Date(); return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`; };

export default function InsuranceAdmin() {
  const { id, ad } = useLocalSearchParams<{ id: string; ad?: string }>();
  const { profile } = useApp();
  const [r, setR] = useState<InsuranceView | null | undefined>(undefined);
  const [date, setDate] = useState(today());
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const load = useCallback(() => { insuranceOf(id).then(setR).catch((e) => setMsg({ kind: "err", text: e.message })); }, [id]);
  useFocusEffect(load);
  if (profile?.role !== "yonetici") return <View style={{ padding: 16 }}><Notice kind="err">Sigorta bilgilerini yalnızca yönetici görebilir.</Notice></View>;
  const Row = ({ l, v }: { l: string; v?: string | null }) => (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: "#eef1f7" }}>
      <Text style={{ color: C.muted }}>{l}</Text><Text selectable style={{ color: C.ink, fontWeight: "700", flex: 1, textAlign: "right" }}>{v || "—"}</Text>
    </View>
  );
  return (
    <KScroll contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Stack.Screen options={{ title: `Sigorta · ${ad ?? ""}` }} />
      {DEMO && <DemoBanner />}
      {r === null && <Notice kind="info">{ad} henüz sigorta bilgilerini göndermedi. Personel, uygulamada "Sigorta bilgilerim" bölümünden gönderir.</Notice>}
      {r && (
        <>
          <Card>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <H icon="shield-checkmark">SGK işe giriş bilgileri</H>
              <Badge text={r.sgk_status === "giris_yapildi" ? "Giriş yapıldı" : "Bekliyor"} kind={r.sgk_status === "giris_yapildi" ? "ok" : "gold"} />
            </View>
            <Row l="T.C. kimlik no" v={r.tc_no} /><Row l="Doğum tarihi" v={r.birth_date} /><Row l="Doğum yeri" v={r.birth_place} />
            <Row l="Baba adı" v={r.father_name} /><Row l="Anne adı" v={r.mother_name} /><Row l="Adres" v={r.address} />
            <Row l="Öğrenim" v={r.education} /><Row l="IBAN" v={r.iban} /><Row l="Acil durum" v={`${r.emergency_name} · ${r.emergency_phone}`} />
            <Muted>Gönderim: {new Date(r.submitted_at).toLocaleString("tr-TR")}. Bilgileri basılı tutarak kopyalayabilirsiniz.</Muted>
          </Card>
          <Card>
            <H icon="checkmark-done">SGK girişini işaretle</H>
            <Muted>e-Bildirge (SGK İşveren Sistemi) üzerinden işe giriş bildirgesini verdikten sonra işaretleyin. Bildirge işe başlamadan önce verilmelidir.</Muted>
            {r.sgk_status === "giris_yapildi" ? <Notice kind="ok">SGK girişi yapıldı · işe giriş: {r.sgk_entry_date}</Notice> : (
              <>
                <Field label="İşe giriş tarihi (GG.AA.YYYY)" value={date} onChangeText={setDate} />
                <Btn kind="gold" icon="checkmark-circle" title="SGK girişini yaptım" onPress={async () => { try { await markSgkDone(id, date); setMsg({ kind: "ok", text: "Kaydedildi; personel kendi ekranında görür." }); load(); } catch (e) { setMsg({ kind: "err", text: (e as Error).message }); } }} />
              </>
            )}
          </Card>
        </>
      )}
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
    </KScroll>
  );
}
