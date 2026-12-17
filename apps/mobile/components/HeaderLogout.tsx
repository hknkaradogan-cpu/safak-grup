import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text } from "react-native";
import { useConfirm } from "@/components/confirm";
import { useApp } from "@/lib/store";

/** Yönetici ve personel ekranlarının sağ üstündeki çıkış düğmesi */
export function HeaderLogout() {
  const { signOut } = useApp();
  const ask = useConfirm();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Çıkış yap" onPress={async () => { if (await ask("Çıkış yap", "Hesabınızdan çıkış yapılsın mı?", { ok: "Çıkış yap" })) { await signOut(); router.replace("/"); } }}
      style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6 }}>
      <Ionicons name="log-out-outline" size={20} color="#fff" /><Text style={{ color: "#fff", fontWeight: "700" }}>Çıkış</Text>
    </Pressable>
  );
}
