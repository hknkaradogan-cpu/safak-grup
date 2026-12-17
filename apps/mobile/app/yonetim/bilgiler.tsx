// Yönetici: site adı, telefonlar, e-postalar, adres (sitenin alt kısmında ve uygulamada görünür)
import { KScroll } from "@/components/KScroll";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Btn, Card, Field, H, Muted, Notice } from "@/components/ui";
import { api, type Company } from "@/lib/api";
import { useApp } from "@/lib/store";
import { C } from "@/lib/theme";
import { APP_VERSION } from "@/components/UpdateGate";

function ListEditor({ label, values, onChange, keyboardType, placeholder }: { label: string; values: string[]; onChange: (v: string[]) => void; keyboardType: "phone-pad" | "email-address"; placeholder: string }) {
  const list = values.length ? values : [""];
  return (
    <View style={{ marginBottom: 8 }}>
      {list.map((v, i) => (
        <View key={i} style={{ flexDirection: "row", gap: 8, alignItems: "flex-end" }}>
          <View style={{ flex: 1 }}><Field label={`${label} ${list.length > 1 ? i + 1 : ""}`} value={v} keyboardType={keyboardType} autoCapitalize="none" placeholder={placeholder} onChangeText={(t) => onChange(list.map((x, j) => (j === i ? t : x)))} /></View>
          {list.length > 1 && <Pressable onPress={() => onChange(list.filter((_, j) => j !== i))} style={{ padding: 12, marginBottom: 12 }}><Text style={{ color: C.err, fontWeight: "900", fontSize: 18 }}>✕</Text></Pressable>}
        </View>
      ))}
      {list.length < 6 && <Btn kind="outline" title={`+ ${label} ekle`} onPress={() => onChange([...list, ""])} />}
    </View>
  );
}

/** Telefon + kime ait olduğu (ör. "Hakan Bey – Yönetici", "Rezervasyon hattı") */
function PhoneEditor({ phones, names, onChange }: { phones: string[]; names: string[]; onChange: (p: string[], n: string[]) => void }) {
  const list = phones.length ? phones : [""];
  const nm = list.map((_, i) => names[i] ?? "");
  return (
    <View style={{ marginBottom: 8 }}>
      {list.map((v, i) => (
        <View key={i} style={{ backgroundColor: "#f6f8fc", borderRadius: 12, padding: 10, marginBottom: 8 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontWeight: "800", color: C.navy800 }}>Telefon {list.length > 1 ? i + 1 : ""}</Text>
            {list.length > 1 && <Pressable accessibilityLabel={`Telefon ${i + 1} sil`} onPress={() => onChange(list.filter((_, j) => j !== i), nm.filter((_, j) => j !== i))} style={{ padding: 6 }}><Text style={{ color: C.err, fontWeight: "900", fontSize: 18 }}>✕</Text></Pressable>}
          </View>
          <Field label="Numara" value={v} keyboardType="phone-pad" placeholder="0850 xxx xx xx" onChangeText={(t) => onChange(list.map((x, j) => (j === i ? t : x)), nm)} />
          <Field label="Kime ait? (isim / görev)" value={nm[i]} placeholder="ör. Hakan Bey – Yönetici" onChangeText={(t) => onChange(list, nm.map((x, j) => (j === i ? t : x)))} />
        </View>
      ))}
      {list.length < 6 && <Btn kind="outline" title="+ Telefon ekle" onPress={() => onChange([...list, ""], [...nm, ""])} />}
    </View>
  );
}

export default function CompanyInfo() {
  const { reloadConfig } = useApp();
  const [c, setC] = useState<Company | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api<Company>("/api/admin/company").then(setC).catch((e) => setMsg({ kind: "err", text: e.message })); }, []);
  if (!c) return <View style={{ padding: 16 }}>{msg ? <Notice kind="err">{msg.text}</Notice> : <Muted>Yükleniyor…</Muted>}</View>;

  async function save() {
    setBusy(true);
    try {
      const saved = await api<Company>("/api/admin/company", { method: "PUT", body: JSON.stringify({ ...c, emails: c!.emails.filter(Boolean) }) });
      setC(saved); reloadConfig();
      setMsg({ kind: "ok", text: "Kaydedildi. Sitenin alt kısmında ve uygulamada görünür." });
    } catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
    setBusy(false);
  }

  return (
    <KScroll contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Card>
        <H>Site bilgileri</H>
        <Field label="Site / firma adı" value={c.name} onChangeText={(v) => setC({ ...c, name: v })} />
        <Field label="Slogan" value={c.slogan} onChangeText={(v) => setC({ ...c, slogan: v })} />
      </Card>
      <Card>
        <H>Telefon numaraları</H>
        <PhoneEditor phones={c.phones} names={c.phoneNames ?? []} onChange={(phones, phoneNames) => setC({ ...c, phones, phoneNames })} />
        <Field label="WhatsApp" keyboardType="phone-pad" value={c.whatsapp} onChangeText={(v) => setC({ ...c, whatsapp: v })} placeholder="05xx xxx xx xx" />
      </Card>
      <Card>
        <H>E-posta adresleri</H>
        <ListEditor label="E-posta" keyboardType="email-address" placeholder="info@alanadiniz.com" values={c.emails} onChange={(emails) => setC({ ...c, emails })} />
      </Card>
      <Card>
        <H>Adres</H>
        <Field label="Şehir" value={c.city} onChangeText={(v) => setC({ ...c, city: v })} />
        <Field label="Açık adres" multiline value={c.address} onChangeText={(v) => setC({ ...c, address: v })} />
      </Card>
      <Card>
        <H>Mobil uygulama</H>
        <Muted>Mağaza bağlantıları web sitesinde ve uygulamada "İndir / Güncelle" düğmesi olarak görünür.</Muted>
        <Field label="Personel e-posta uzantısı (ör. maysafak.com)" autoCapitalize="none" keyboardType="url" placeholder="maysafak.com" value={c.staffEmailDomain ?? ""} onChangeText={(v) => setC({ ...c, staffEmailDomain: v })} />
        <Field label="Paylaşım / indirme sayfası bağlantısı" autoCapitalize="none" keyboardType="url" placeholder="https://..." value={c.shareUrl ?? ""} onChangeText={(v) => setC({ ...c, shareUrl: v })} />
        <Field label="Google Play bağlantısı" autoCapitalize="none" keyboardType="url" placeholder="https://play.google.com/store/apps/details?id=com.safakgrup.app" value={c.playStoreUrl ?? ""} onChangeText={(v) => setC({ ...c, playStoreUrl: v })} />
        <Field label="App Store bağlantısı" autoCapitalize="none" keyboardType="url" placeholder="https://apps.apple.com/tr/app/..." value={c.appStoreUrl ?? ""} onChangeText={(v) => setC({ ...c, appStoreUrl: v })} />
        <Field label="En düşük sürüm (bunun altı güncellemek zorunda)" placeholder="1.1.0" value={c.minAppVersion ?? ""} onChangeText={(v) => setC({ ...c, minAppVersion: v })} />
        <Field label="Güncel sürüm (bilgi şeridi)" placeholder="1.2.0" value={c.latestAppVersion ?? ""} onChangeText={(v) => setC({ ...c, latestAppVersion: v })} />
        <Muted>Şu an bu cihazdaki sürüm: {APP_VERSION}</Muted>
      </Card>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <Btn kind="gold" icon="save" title="Kaydet" onPress={save} loading={busy} />
    </KScroll>
  );
}
