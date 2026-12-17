// Yönetici: fiyatları telefondan yazıp kaydetme. Kaydedilen fiyat web ve uygulamada hemen geçerli olur.
import { KScroll } from "@/components/KScroll";
import { useEffect, useMemo, useState } from "react";
import { Switch, Text, TextInput, View } from "react-native";
import { calculateQuote, formatTL } from "@safak/pricing";
import { Btn, Card, H, Muted, Notice } from "@/components/ui";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";
import { useConfirm } from "@/components/confirm";
import { C } from "@/lib/theme";

interface Row { key: string; grp: string; label: string; unit: string; amount: number }

export default function PriceEditor() {
  const { reloadConfig } = useApp();
  const ask = useConfirm();
  const [rows, setRows] = useState<Row[]>([]);
  const [published, setPublished] = useState(false);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ rows: Row[]; published: boolean }>("/api/admin/prices").then((d) => { setRows(d.rows); setPublished(d.published); }).catch((e) => setMsg({ kind: "err", text: e.message }));
  }, []);

  const table = useMemo(() => Object.fromEntries(rows.map((r) => [r.key, edits[r.key] !== undefined && edits[r.key] !== "" ? Number(edits[r.key].replace(",", ".")) : r.amount])), [rows, edits]);
  const preview = calculateQuote({ category: "ev", data: { residenceType: "daire", roomType: "3+1", squareMeters: 100, bathroomCount: 1, toiletCount: 1, kitchenCount: 1, salonCount: 1, bedroomCount: 3, windowCount: 6, balconyCount: 1, floor: 2, hasElevator: true, furnished: false, condition: "iyi", level: "detayli", extras: { cam: 1, balkon: 1 } } }, table, published);
  const changed = Object.entries(edits).filter(([k, v]) => v !== "" && Number(v.replace(",", ".")) !== rows.find((r) => r.key === k)?.amount);
  const groups = useMemo(() => {
    const m = new Map<string, Row[]>();
    for (const r of rows) if (!q || `${r.label} ${r.grp}`.toLocaleLowerCase("tr").includes(q.toLocaleLowerCase("tr"))) m.set(r.grp, [...(m.get(r.grp) ?? []), r]);
    return [...m.entries()];
  }, [rows, q]);

  async function save() {
    const changes = changed.map(([key, v]) => ({ key, amount: Number(v.replace(",", ".")) }));
    if (changes.some((c) => !(c.amount >= 0))) return setMsg({ kind: "err", text: "Tutarlar 0 veya daha büyük olmalı." });
    setBusy(true);
    try {
      const d = await api<{ updated: number; rows: Row[] }>("/api/admin/prices", { method: "PUT", body: JSON.stringify({ changes }) });
      setRows(d.rows); setEdits({});
      setMsg({ kind: "ok", text: `${d.updated} fiyat kaydedildi. Web sitesi ve uygulama yeni fiyatları kullanıyor.` });
      reloadConfig();
    } catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
    setBusy(false);
  }

  function togglePublish(next: boolean) {
    const run = async () => {
      try { await api("/api/admin/publish", { method: "POST", body: JSON.stringify({ published: next }) }); setPublished(next); reloadConfig(); }
      catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
    };
    if (!next) return run();
    ask("Tarifeyi yayınla", "Müşteriler fiyatları KESİN fiyat olarak görecek. Gerçek maliyetlerinizi girdiniz mi?", { ok: "Yayınla" }).then((y) => { if (y) run(); });
  }

  return (
    <View style={{ flex: 1 }}>
      <KScroll contentContainerStyle={{ padding: 16, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        <Card style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flex: 1 }}><Text style={{ fontWeight: "800", color: C.navy800 }}>Tarife yayında</Text><Muted>{published ? "Müşteriler kesin fiyat görüyor" : "Müşteriler 'tahmini' görüyor"}</Muted></View>
          <Switch value={published} onValueChange={togglePublish} trackColor={{ true: C.ok }} />
        </Card>
        <TextInput placeholder="🔍 Kalem ara (3+1, cam, halı…)" placeholderTextColor={C.muted} value={q} onChangeText={setQ} style={{ backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, borderRadius: 10, padding: 12, fontSize: 16, marginBottom: 12 }} />
        {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
        {groups.map(([grp, list]) => (
          <Card key={grp}>
            <H>{grp}</H>
            {list.map((r) => {
              const dirty = edits[r.key] !== undefined && edits[r.key] !== "" && Number(edits[r.key].replace(",", ".")) !== r.amount;
              return (
                <View key={r.key} style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line }}>
                  <Text style={{ flex: 1, color: C.ink }}>{r.label}</Text>
                  <TextInput accessibilityLabel={r.label} keyboardType="decimal-pad" value={edits[r.key] ?? String(r.amount)} onChangeText={(v) => setEdits({ ...edits, [r.key]: v })}
                    style={{ width: 96, borderWidth: 1.5, borderColor: dirty ? C.gold : C.line, backgroundColor: dirty ? "#fff8e1" : C.white, borderRadius: 8, padding: 8, textAlign: "right", fontWeight: "800", fontSize: 16, color: C.ink }} />
                  <Text style={{ width: 46, color: C.muted, fontSize: 12 }}>{r.unit}</Text>
                </View>
              );
            })}
          </Card>
        ))}
      </KScroll>
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: C.navy800, padding: 14, gap: 8 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={{ color: "#c9d5ee" }}>Örnek: 3+1, 100 m², detaylı</Text>
          <Text style={{ color: C.white, fontWeight: "900", fontSize: 18 }}>{formatTL(preview.total)}</Text>
        </View>
        <Btn kind="gold" title={changed.length ? `Kaydet (${changed.length} değişiklik)` : "Kaydet"} disabled={!changed.length} loading={busy} onPress={save} />
      </View>
    </View>
  );
}
