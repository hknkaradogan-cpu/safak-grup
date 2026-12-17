// Alan alan öncesi / sonrası fotoğraflar (müşteri ve yönetici aynı görünümü kullanır)
import { useState } from "react";
import { Image, Modal, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Muted } from "./ui";
import { C } from "@/lib/theme";

interface P { kind: string; uri: string; area: string }

export function AreaPhotos({ areas, photos }: { areas: string[]; photos: P[] }) {
  const [big, setBig] = useState<P | null>(null);
  const list = photos.filter((p) => p.uri);
  if (!list.length) return null;
  const all = [...new Set([...(areas.length ? areas : []), ...list.map((p) => p.area)])];
  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <Text style={{ fontWeight: "900", color: C.navy800, fontSize: 16 }}>📸 Alan alan öncesi – sonrası</Text>
      {all.map((a) => {
        const once = list.filter((p) => p.area === a && p.kind === "once");
        const sonra = list.filter((p) => p.area === a && p.kind === "sonra");
        if (!once.length && !sonra.length) return <Muted key={a}>⬜ {a}: fotoğraf yok</Muted>;
        return (
          <View key={a} style={{ backgroundColor: "#f6f8fc", borderRadius: 14, padding: 10, gap: 6 }}>
            <Text style={{ fontWeight: "800", color: C.ink }}>{sonra.length ? "✅" : "⬜"} {a}</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {(["once", "sonra"] as const).map((k) => {
                const ps = k === "once" ? once : sonra;
                return (
                  <View key={k} style={{ flex: 1, gap: 4 }}>
                    <Muted>{k === "once" ? "Öncesi" : "Sonrası"} ({ps.length})</Muted>
                    {ps.length ? (
                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
                        {ps.slice(0, 4).map((p, i) => (
                          <Pressable key={i} onPress={() => setBig(p)} accessibilityLabel={`${a} ${k === "once" ? "öncesi" : "sonrası"} fotoğrafı ${i + 1}`} style={{ width: ps.length === 1 ? "100%" : "48%" }}>
                            <Image source={{ uri: p.uri }} style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: 10, backgroundColor: C.line }} />
                          </Pressable>
                        ))}
                      </View>
                    ) : <View style={{ aspectRatio: 4 / 3, borderRadius: 10, backgroundColor: "#eceff5", alignItems: "center", justifyContent: "center" }}><Ionicons name="image-outline" size={22} color={C.muted} /></View>}
                  </View>
                );
              })}
            </View>
          </View>
        );
      })}
      <Modal visible={!!big} transparent animationType="fade" onRequestClose={() => setBig(null)}>
        <Pressable onPress={() => setBig(null)} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.9)", justifyContent: "center", padding: 12 }}>
          {big && <Image source={{ uri: big.uri }} style={{ width: "100%", aspectRatio: 3 / 4 }} resizeMode="contain" />}
          {big && <Text style={{ color: "#fff", textAlign: "center", fontWeight: "800", marginTop: 8 }}>{big.area} · {big.kind === "once" ? "Öncesi" : "Sonrası"} (kapatmak için dokunun)</Text>}
        </Pressable>
      </Modal>
    </View>
  );
}
