// Supabase Edge Function: notifications_outbox kuyruğundaki bildirimleri gönderir.
// Zamanlama: Supabase Dashboard → Edge Functions → Schedules (ör. her 1 dakikada bir).
// Gerekli gizli anahtarlar (supabase secrets set ...):
//   NETGSM_USERCODE, NETGSM_PASSWORD, NETGSM_HEADER   → SMS (Netgsm)
//   EXPO_ACCESS_TOKEN (isteğe bağlı)                  → mobil push (Expo)
// Anahtar yoksa ilgili kanal GÖNDERİLMEZ, kayıt 'pending' kalır ve hata nedeni yazılır.
import { createClient } from "npm:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

const TEXT: Record<string, (p: Record<string, unknown>) => string> = {
  rezervasyon_alindi: (p) => `May Şafak Grup: #${p.code} numaralı randevu talebiniz alındı (${p.day} ${p.slot}). Onaylandığında bilgilendireceğiz.`,
  durum_onaylandi: (p) => `May Şafak Grup: #${p.code} randevunuz onaylandı. Tarih: ${p.day}.`,
  durum_basladi: (p) => `May Şafak Grup: #${p.code} temizliğiniz başladı.`,
  durum_tamamlandi: (p) => `May Şafak Grup: #${p.code} temizliğiniz tamamlandı. Bizi değerlendirmeyi unutmayın!`,
  durum_iptal: (p) => `May Şafak Grup: #${p.code} randevunuz iptal edildi.`,
  yeni_randevu: (p) => `Yeni randevun var: #${p.code} (${p.day}). Onaylayıp personel atayın.`,
  yeni_is: (p) => `Size yeni iş atandı: #${p.code} · ${p.day} · ${p.district ?? ""}`,
  yeni_mesaj: (p) => (p.from === "personel" ? "Personelden yeni mesaj var." : "Yöneticiden yeni mesaj var."),
  personel_talebi_alindi: () => `May Şafak Grup: Personel talebiniz alındı. Ekibimiz teklif ile size dönecek.`,
};

async function sendSms(to: string, text: string) {
  const user = Deno.env.get("NETGSM_USERCODE"), pass = Deno.env.get("NETGSM_PASSWORD"), header = Deno.env.get("NETGSM_HEADER");
  if (!user || !pass || !header) throw new Error("SMS anahtarları tanımlı değil (NETGSM_*)");
  const gsm = to.replace(/\D/g, "").replace(/^90/, "").replace(/^0/, "");
  const res = await fetch("https://api.netgsm.com.tr/sms/rest/v2/send", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Basic " + btoa(`${user}:${pass}`) },
    body: JSON.stringify({ msgheader: header, encoding: "TR", messages: [{ msg: text, no: gsm }] }),
  });
  if (!res.ok) throw new Error(`Netgsm HTTP ${res.status}: ${await res.text()}`);
}

async function sendPush(token: string, text: string) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  const t = Deno.env.get("EXPO_ACCESS_TOKEN");
  if (t) headers.authorization = `Bearer ${t}`;
  const res = await fetch("https://exp.host/--/api/v2/push/send", { method: "POST", headers, body: JSON.stringify({ to: token, title: "May Şafak Grup", body: text }) });
  if (!res.ok) throw new Error(`Expo push HTTP ${res.status}`);
}

Deno.serve(async () => {
  const { data: jobs } = await sb.from("notifications_outbox").select("*").eq("status", "pending").lt("attempts", 5).limit(50);
  let sent = 0;
  for (const j of jobs ?? []) {
    const text = (TEXT[j.template] ?? (() => "May Şafak Grup bildirimi"))(j.payload ?? {});
    try {
      if (j.channel === "sms") await sendSms(j.recipient, text);
      else if (j.channel === "push") await sendPush(j.recipient, text);
      else throw new Error("E-posta kanalı henüz yapılandırılmadı");
      await sb.from("notifications_outbox").update({ status: "sent", sent_at: new Date().toISOString(), error: null }).eq("id", j.id);
      sent++;
    } catch (e) {
      await sb.from("notifications_outbox").update({ attempts: j.attempts + 1, error: String(e), status: j.attempts + 1 >= 5 ? "failed" : "pending" }).eq("id", j.id);
    }
  }
  return new Response(JSON.stringify({ processed: jobs?.length ?? 0, sent }), { headers: { "content-type": "application/json" } });
});
