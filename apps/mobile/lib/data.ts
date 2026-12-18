import { SINGLES } from "./services";
import { validateInsurance, type InsuranceInfo } from "@safak/pricing";
// Ekranların kullandığı tek veri katmanı.
// Gerçek sürüm: Supabase + web API (yetkiler veritabanında). Önizleme sürümü: lib/demo.ts (cihaz içi).
import type { PriceLine } from "@safak/pricing";
import { api } from "./api";
import * as demo from "./demo";
import { DEMO, supabase } from "./supabase";

export interface BookingView {
  id: string; code: string; category: string; total: number; price_published: boolean; day: string; status: string; slot_label: string;
  address: string; district: string; city: string; phone: string; note: string | null; price_lines: PriceLine[];
  events: { status: string; created_at: string }[]; photos: { kind: string; uri: string; area: string }[]; assigned: string[]; areas: string[]; staff_names?: string[];
  details?: string;
  deposit: number; deposit_percent: number; paid: number; payment_state: string; customer_approved_at: string | null;
  payments: { kind: string; amount: number; at: string }[];
}

function detailsOf(input: unknown): string | undefined {
  const d = (input as { data?: Record<string, unknown> })?.data;
  if (typeof d?.roomType === "string") return `${d.roomType} · ${d.squareMeters ?? "?"} m²`;
  if (typeof d?.service === "string") { const s = SINGLES.find((x) => x.code === d.service); return s ? `${s.title} · ${d.quantity} ${s.unitLabel}` : undefined; }
  return undefined;
}

const SEL = "id, code, category, total, price_published, day, status, address, district, city, phone, note, price_lines, input, deposit_amount, deposit_percent, paid_amount, payment_state, customer_approved_at, areas, time_slots(label), booking_events(status, note, created_at), booking_photos(kind, area, storage_path), booking_assignments(staff_id), payments(kind, amount, created_at)";

async function mapReal(rows: Record<string, any>[], withPhotos: boolean): Promise<BookingView[]> { // eslint-disable-line @typescript-eslint/no-explicit-any
  return Promise.all(rows.map(async (r) => {
    let photos: { kind: string; uri: string; area: string }[] = [];
    if (withPhotos && r.booking_photos?.length) {
      for (const p of r.booking_photos.slice(0, 80)) {
        const { data } = await supabase.storage.from("is-fotograflari").createSignedUrl(p.storage_path, 900);
        if (data) photos.push({ kind: p.kind, area: p.area ?? "Genel alan", uri: data.signedUrl });
      }
    } else photos = (r.booking_photos ?? []).map((p: { kind: string; area?: string }) => ({ kind: p.kind, area: p.area ?? "Genel alan", uri: "" }));
    return {
      id: r.id, code: r.code, category: r.category, total: Number(r.total), price_published: r.price_published, day: r.day, status: r.status,
      slot_label: r.time_slots?.label ?? "", address: r.address, district: r.district, city: r.city, phone: r.phone, note: r.note,
      price_lines: r.price_lines ?? [], events: (r.booking_events ?? []).map((e: { status: string; note: string | null; created_at: string }) => ({ status: e.note ?? e.status, created_at: e.created_at })), photos, assigned: (r.booking_assignments ?? []).map((a: { staff_id: string }) => a.staff_id),
      details: detailsOf(r.input), areas: Array.isArray(r.areas) ? r.areas : ["Genel alan"],
      deposit: Number(r.deposit_amount ?? 0), deposit_percent: Number(r.deposit_percent ?? 0), paid: Number(r.paid_amount ?? 0), payment_state: r.payment_state ?? "kapora_bekliyor",
      customer_approved_at: r.customer_approved_at ?? null, payments: (r.payments ?? []).map((p: { kind: string; amount: number; created_at: string }) => ({ kind: p.kind, amount: Number(p.amount), at: p.created_at })),
    };
  }));
}

const fromDemo = (b: demo.DemoBooking): BookingView => ({ ...b, details: detailsOf(b.input) });

// ------------------------------------------------------------------ müşteri
export async function myBookings(userId: string): Promise<BookingView[]> {
  if (DEMO) return (await demo.demoMyBookings()).map(fromDemo);
  const { data, error } = await supabase.from("bookings").select(SEL).eq("customer_id", userId).order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return mapReal(data ?? [], true);
}
export async function cancelBooking(id: string) {
  if (DEMO) return demo.demoCancel(id);
  const { error } = await supabase.rpc("customer_cancel_booking", { p_booking: id });
  if (error) throw new Error(error.message);
}
export async function getBooking(id: string, userId: string): Promise<BookingView | undefined> {
  return (await myBookings(userId)).find((b) => b.id === id);
}
/**
 * Ödeme. Önizlemede simüledir (para hareketi yok).
 * Gerçek sürümde web API ödeme sağlayıcısının güvenli ödeme sayfasının adresini döndürür; kart bilgisi uygulamaya hiç girmez.
 */
export async function payBooking(id: string, kind: "kapora" | "kalan", method: demo.PayMethod = "kart"): Promise<{ redirectUrl?: string }> {
  if (DEMO) { await demo.demoPay(id, kind, method); return {}; }
  return api<{ redirectUrl?: string }>("/api/payments", { method: "POST", body: JSON.stringify({ bookingId: id, kind, method }) });
}
/** Cüzdan: gerçek sürümde bakiye lisanslı ödeme kuruluşunda tutulur (sunucu üzerinden okunur) */
export async function getWallet(): Promise<{ balance: number; tx: { kind: string; amount: number; at: string; note: string }[]; enabled: boolean }> {
  if (DEMO) return { ...(await demo.demoWallet()), enabled: true };
  try { return { ...(await api<{ balance: number; tx: [] }>("/api/wallet")), enabled: true }; } catch { return { balance: 0, tx: [], enabled: false }; }
}
export async function topUpWallet(amount: number): Promise<{ redirectUrl?: string; balance?: number }> {
  if (DEMO) return { balance: await demo.demoTopUp(amount) };
  return api<{ redirectUrl?: string }>("/api/wallet", { method: "POST", body: JSON.stringify({ amount }) });
}
/** Müşteri işin fotoğraflarını görüp onaylar; ödeme bu onaydan sonra hizmet verene geçer */
export async function approveCompletion(id: string) {
  if (DEMO) return demo.demoCustomerApprove(id);
  const { error } = await supabase.rpc("customer_approve_completion", { p_booking: id });
  if (error) throw new Error(error.message);
}

// ------------------------------------------------------------------ personel
export async function staffTasks(userId: string): Promise<BookingView[]> {
  if (DEMO) return (await demo.demoStaffTasks()).map(fromDemo).sort((a, b) => a.day.localeCompare(b.day));
  const { data, error } = await supabase.from("booking_assignments").select(`bookings(${SEL})`).eq("staff_id", userId);
  if (error) throw new Error(error.message);
  const rows = (data ?? []).map((x: { bookings: unknown }) => x.bookings).filter(Boolean) as Record<string, unknown>[];
  return (await mapReal(rows, false)).sort((a, b) => a.day.localeCompare(b.day));
}
export async function staffSetStatus(id: string, status: "basladi" | "tamamlandi") {
  if (DEMO) return demo.demoStaffStatus(id, status);
  const { error } = await supabase.rpc("staff_set_status", { p_booking: id, p_status: status });
  if (error) throw new Error(error.message);
}
export async function addJobPhoto(id: string, userId: string, area: string, kind: "once" | "sonra", asset: { uri: string; mimeType?: string | null }) {
  if (DEMO) return demo.demoAddPhoto(id, area, kind, asset.uri);
  const body = await (await fetch(asset.uri)).arrayBuffer();
  const path = `${id}/${kind}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const up = await supabase.storage.from("is-fotograflari").upload(path, body, { contentType: asset.mimeType ?? "image/jpeg" });
  if (up.error) throw new Error(up.error.message);
  const { error } = await supabase.from("booking_photos").insert({ booking_id: id, staff_id: userId, kind, area, storage_path: path });
  if (error) throw new Error(error.message);
}
export async function requestLeave(start: string, end: string, reason: string | null) {
  if (DEMO) return demo.demoLeave(start, end, reason);
  const { error } = await supabase.from("leave_requests").insert({ start_date: start, end_date: end, reason });
  if (error) throw new Error(error.message);
}
export async function myLeaves(userId: string) {
  if (DEMO) return demo.demoMyLeaves();
  const { data } = await supabase.from("leave_requests").select("id, start_date, end_date, reason, status").eq("staff_id", userId).order("created_at", { ascending: false });
  return data ?? [];
}

// ------------------------------------------------------------------ yönetici
export async function adminBookings(status: string): Promise<BookingView[]> {
  if (DEMO) return (await demo.demoBookings()).filter((b) => status === "hepsi" || b.status === status).map(fromDemo);
  // Ödemesi yapılmamış kayıt henüz randevu değildir
  let q = supabase.from("bookings").select(SEL).neq("payment_state", "kapora_bekliyor").order("day").limit(200);
  if (status !== "hepsi") q = q.eq("status", status);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return mapReal(data ?? [], false);
}
/** Yönetici "İşler": yapılan işler, personel, ödeme durumu ve alan alan bütün fotoğraflar */
export async function adminJobs(): Promise<BookingView[]> {
  if (DEMO) return (await demo.demoBookings()).filter((b) => ["onaylandi", "basladi", "tamamlandi"].includes(b.status)).map(fromDemo).sort((a, b) => b.day.localeCompare(a.day));
  const { data, error } = await supabase.from("bookings").select(`${SEL}, booking_assignments(staff_id, profiles(full_name))`).in("status", ["onaylandi", "basladi", "tamamlandi"]).order("day", { ascending: false }).limit(60);
  if (error) throw new Error(error.message);
  const rows = data ?? [];
  const views = await mapReal(rows, true);
  return views.map((v, i) => ({ ...v, staff_names: ((rows[i] as Record<string, any>).booking_assignments ?? []).map((a: { profiles?: { full_name?: string } }) => a.profiles?.full_name ?? "") })); // eslint-disable-line @typescript-eslint/no-explicit-any
}
export async function approveBooking(id: string, staffId?: string) {
  if (DEMO) return demo.demoApprove(id, staffId);
  if (staffId) await assignStaff(id, staffId);
  const { error } = await supabase.from("bookings").update({ status: "onaylandi" }).eq("id", id);
  if (error) throw new Error(error.message);
}
export async function adminCancel(id: string) {
  if (DEMO) return demo.demoCancel(id);
  const { error } = await supabase.from("bookings").update({ status: "iptal" }).eq("id", id);
  if (error) throw new Error(error.message);
}
export async function setFinalTotal(id: string, total: number) {
  if (DEMO) return demo.demoSetTotal(id, total);
  const { error } = await supabase.from("bookings").update({ total, price_published: true }).eq("id", id);
  if (error) throw new Error(error.message);
}
export interface StaffAccount { id: string; full_name: string | null; phone: string; approved: boolean; created_at?: string }
export async function listStaff(includePending = false): Promise<StaffAccount[]> {
  if (DEMO) return (await demo.demoStaffAccounts()).filter((s) => includePending || s.approved);
  const roles = includePending ? ["personel", "ekip_sefi", "personel_aday"] : ["personel", "ekip_sefi"];
  const { data } = await supabase.from("profiles").select("id, full_name, phone, role, created_at").in("role", roles).order("full_name");
  return (data ?? []).map((p: { id: string; full_name: string | null; phone: string | null; role: string; created_at: string }) => ({ id: p.id, full_name: p.full_name, phone: p.phone ?? "", approved: p.role !== "personel_aday", created_at: p.created_at }));
}
/** Yönetici personel hesabı açar (e-posta + geçici şifre). Gerçek sürümde sunucu (service_role) açar. */
export async function createStaff(f: { full_name: string; phone: string; email: string; password: string }): Promise<{ email: string }> {
  if (DEMO) return demo.demoCreateStaff(f);
  return api<{ email: string }>("/api/admin/staff", { method: "POST", body: JSON.stringify(f) });
}
export async function setStaffApproved(id: string, approved: boolean) {
  if (DEMO) return demo.demoSetStaffApproved(id, approved);
  const { error } = await supabase.from("profiles").update({ role: approved ? "personel" : "personel_aday" }).eq("id", id);
  if (error) throw new Error(error.message);
}
export async function assignStaff(id: string, staffId: string) {
  if (DEMO) return demo.demoAssign(id, staffId);
  const { error } = await supabase.from("booking_assignments").insert({ booking_id: id, staff_id: staffId });
  if (error && !error.message.includes("duplicate")) throw new Error(error.message);
}
export async function adminStaffRequests() {
  if (DEMO) return demo.demoStaffRequests();
  const { data } = await supabase.from("staff_requests").select("*").order("created_at", { ascending: false });
  return (data ?? []).map((r: Record<string, unknown>) => ({ ...r, companyName: r.company_name, contactName: r.contact_name, startDate: r.start_date, durationValue: r.duration_value, durationUnit: r.duration_unit, dailyHours: Number(r.daily_hours), overtimeHours: Number(r.overtime_hours ?? 0), materialsNote: r.materials_note, estimate: r.estimate == null ? null : Number(r.estimate) })) as unknown as Awaited<ReturnType<typeof demo.demoStaffRequests>>;
}
export async function setStaffRequestStatus(id: string, status: string) {
  if (DEMO) return demo.demoSetRequestStatus(id, status);
  await supabase.from("staff_requests").update({ status }).eq("id", id);
}
export async function allLeaves(): Promise<{ id: string; name: string; start_date: string; end_date: string; reason: string | null; status: string }[]> {
  if (DEMO) return demo.demoAllLeaves();
  const { data } = await supabase.from("leave_requests").select("id, start_date, end_date, reason, status, profiles(full_name)").order("created_at", { ascending: false });
  return (data ?? []).map((l: Record<string, any>) => ({ id: String(l.id), name: l.profiles?.full_name ?? "", start_date: l.start_date, end_date: l.end_date, reason: l.reason, status: l.status })); // eslint-disable-line @typescript-eslint/no-explicit-any
}
export async function setLeave(id: string, status: string) {
  if (DEMO) return demo.demoSetLeave(id, status);
  await supabase.from("leave_requests").update({ status }).eq("id", id);
}
export async function paymentSummary() {
  if (DEMO) return demo.demoPaymentSummary();
  const { data, error } = await supabase.rpc("admin_payment_summary");
  if (error) throw new Error(error.message);
  return data as Awaited<ReturnType<typeof demo.demoPaymentSummary>>;
}
export async function getDepositPercent(): Promise<number> {
  if (DEMO) return demo.demoGetDeposit();
  const { data } = await supabase.from("settings").select("value").eq("key", "deposit_percent").maybeSingle();
  return Number(data?.value ?? 50);
}
export async function setDepositPercent(p: number) {
  if (DEMO) return demo.demoSetDeposit(p);
  const v = Math.max(0, Math.min(100, Math.round(p)));
  const { error } = await supabase.from("settings").upsert({ key: "deposit_percent", value: v, is_public: true });
  if (error) throw new Error(error.message);
  return v;
}

// ------------------------------------------------------------------ belgelerimiz (ruhsat, sertifika)
export interface SiteDocument { id: string; title: string; url: string; kind: "image" | "pdf" }
export async function listDocuments(): Promise<SiteDocument[]> {
  return (await api<{ documents: SiteDocument[] }>("/api/documents")).documents ?? [];
}
export async function uploadDocument(title: string, asset: { uri: string; mimeType?: string | null; fileName?: string | null }): Promise<SiteDocument[]> {
  const fd = new FormData();
  fd.append("title", title);
  if (DEMO) fd.append("uri", asset.uri);
  else fd.append("file", { uri: asset.uri, name: asset.fileName ?? "belge.jpg", type: asset.mimeType ?? "image/jpeg" } as unknown as Blob);
  return (await api<{ documents: SiteDocument[] }>("/api/admin/documents", { method: "POST", body: fd })).documents;
}
export async function deleteDocument(id: string): Promise<SiteDocument[]> {
  return (await api<{ documents: SiteDocument[] }>(`/api/admin/documents?id=${encodeURIComponent(id)}`, { method: "DELETE" })).documents;
}

// ------------------------------------------------------------------ sohbet (personel ↔ yönetici)
export interface ChatMessage { id: string; staff_id: string; sender_id: string; sender_name?: string; body: string; kind: "metin" | "gorusme"; created_at: string; read_at?: string | null }
export interface ChatThread { staff_id: string; full_name: string; phone: string; customer?: boolean; last: ChatMessage | null; unread: number }

export async function chatThreads(): Promise<ChatThread[]> {
  if (DEMO) return demo.demoChatThreads();
  const [{ data: staff }, { data: msgs }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, phone, role").in("role", ["personel", "ekip_sefi"]),
    supabase.from("chat_messages").select("id, staff_id, sender_id, body, kind, created_at, read_at").order("created_at").limit(2000),
  ]);
  const all = (msgs ?? []) as ChatMessage[];
  // Canlı yardıma yazan müşteriler de listelenir
  const known = new Set((staff ?? []).map((p: { id: string }) => p.id));
  const extraIds = [...new Set(all.map((m) => m.staff_id))].filter((id) => !known.has(id));
  const { data: customers } = extraIds.length ? await supabase.from("profiles").select("id, full_name, phone, role").in("id", extraIds) : { data: [] };
  return [...(staff ?? []), ...(customers ?? [])].map((p: { id: string; full_name: string | null; phone: string | null; role?: string }) => {
    const m = all.filter((c) => c.staff_id === p.id);
    return { staff_id: p.id, full_name: p.full_name ?? "", phone: p.phone ?? "", customer: p.role === "musteri", last: m.at(-1) ?? null, unread: m.filter((c) => c.sender_id === p.id && !c.read_at).length };
  }).sort((x, y) => (y.last?.created_at ?? "").localeCompare(x.last?.created_at ?? ""));
}
export async function chatMessages(staffId: string, me: string): Promise<ChatMessage[]> {
  if (DEMO) return demo.demoChatMessages(staffId);
  const { data, error } = await supabase.from("chat_messages").select("id, staff_id, sender_id, body, kind, created_at, read_at, profiles!chat_messages_sender_id_fkey(full_name)").eq("staff_id", staffId).order("created_at").limit(500);
  if (error) throw new Error(error.message);
  await supabase.from("chat_messages").update({ read_at: new Date().toISOString() }).eq("staff_id", staffId).neq("sender_id", me).is("read_at", null);
  return (data ?? []).map((r: Record<string, any>) => ({ ...r, id: String(r.id), sender_name: r.profiles?.full_name ?? "" }) as ChatMessage); // eslint-disable-line @typescript-eslint/no-explicit-any
}
export async function sendChat(staffId: string, me: string, body: string, kind: "metin" | "gorusme" = "metin") {
  if (DEMO) return demo.demoChatSend(staffId, body, kind);
  const { error } = await supabase.from("chat_messages").insert({ staff_id: staffId, sender_id: me, body: body.trim().slice(0, 2000), kind });
  if (error) throw new Error(error.message);
}
export async function chatUnread(me: string, manager: boolean): Promise<number> {
  if (DEMO) return demo.demoChatUnread();
  let q = supabase.from("chat_messages").select("id", { count: "exact", head: true }).is("read_at", null).neq("sender_id", me);
  if (!manager) q = q.eq("staff_id", me);
  const { count } = await q;
  return count ?? 0;
}
/** Yeni mesaj gelince çağırır. Gerçek sürüm: Supabase canlı bağlantı; önizleme: 2,5 sn'de bir kontrol */
export function watchChat(staffId: string | null, cb: () => void): () => void {
  if (DEMO) { const t = setInterval(cb, 2500); return () => clearInterval(t); }
  const ch = supabase.channel(`sohbet-${staffId ?? "hepsi"}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", ...(staffId ? { filter: `staff_id=eq.${staffId}` } : {}) }, cb).subscribe();
  return () => { supabase.removeChannel(ch); };
}

// ------------------------------------------------------------------ ekip grubu + personel arası özel mesaj
export interface TeamMember { id: string; full_name: string; role: string }
export interface RoomSummary { room: string; last: { body: string; created_at: string; sender_id: string } | null; unread: number }
/** İki kişilik özel oda adı (sıra her iki tarafta aynı olsun diye küçük kimlik önce) */
export const dmRoom = (a: string, b: string) => (a < b ? `dm:${a}:${b}` : `dm:${b}:${a}`);

export async function teamMembers(): Promise<TeamMember[]> {
  if (DEMO) return demo.demoTeamMembers();
  const { data, error } = await supabase.rpc("team_members");
  if (error) throw new Error(error.message);
  return (data ?? []) as TeamMember[];
}
export async function roomMessages(room: string, me: string): Promise<ChatMessage[]> {
  if (DEMO) return demo.demoRoomMessages(room);
  const { data, error } = await supabase.from("room_messages").select("id, room, sender_id, body, kind, created_at, profiles!room_messages_sender_id_fkey(full_name)").eq("room", room).order("created_at").limit(500);
  if (error) throw new Error(error.message);
  await supabase.from("room_reads").upsert({ user_id: me, room, read_at: new Date().toISOString() });
  return (data ?? []).map((r: Record<string, any>) => ({ ...r, id: String(r.id), staff_id: room, sender_name: r.profiles?.full_name ?? "" }) as ChatMessage); // eslint-disable-line @typescript-eslint/no-explicit-any
}
export async function sendRoom(room: string, me: string, body: string, kind: "metin" | "gorusme" = "metin") {
  if (DEMO) return demo.demoRoomSend(room, body, kind);
  const { error } = await supabase.from("room_messages").insert({ room, sender_id: me, body: body.trim().slice(0, 2000), kind });
  if (error) throw new Error(error.message);
  await supabase.from("room_reads").upsert({ user_id: me, room, read_at: new Date().toISOString() });
}
export async function roomSummary(me: string): Promise<RoomSummary[]> {
  if (DEMO) return demo.demoRoomSummary();
  const [{ data: msgs }, { data: reads }] = await Promise.all([
    supabase.from("room_messages").select("room, sender_id, body, created_at").order("created_at").limit(2000),
    supabase.from("room_reads").select("room, read_at").eq("user_id", me),
  ]);
  const seen = new Map((reads ?? []).map((r: { room: string; read_at: string }) => [r.room, r.read_at]));
  const by = new Map<string, { body: string; created_at: string; sender_id: string; room: string }[]>();
  for (const m of (msgs ?? []) as { body: string; created_at: string; sender_id: string; room: string }[]) by.set(m.room, [...(by.get(m.room) ?? []), m]);
  return [...by].map(([room, m]) => ({ room, last: m.at(-1) ?? null, unread: m.filter((x) => x.sender_id !== me && Date.parse(x.created_at) > Date.parse(seen.get(room) ?? "1970-01-01")).length }));
}
/** Yönetici/personel konuşmaları + ekip odalarındaki okunmamış mesajların toplamı */
export async function allUnread(me: string, manager: boolean): Promise<number> {
  const [a, r] = await Promise.all([chatUnread(me, manager), roomSummary(me).catch(() => [])]);
  return a + r.reduce((n, x) => n + x.unread, 0);
}
export function watchRoom(room: string, cb: () => void): () => void {
  if (DEMO) { const t = setInterval(cb, 2500); return () => clearInterval(t); }
  const ch = supabase.channel(`oda-${room}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "room_messages", filter: `room=eq.${room}` }, cb).subscribe();
  return () => { supabase.removeChannel(ch); };
}

// ------------------------------------------------------------------ personel hesap talebi (mağazadan indiren)
export interface AccessRequest { id: string; full_name: string; phone: string; city: string; district: string; note: string; status: "yeni" | "hesap_acildi" | "reddedildi"; created_at: string }
export class FormError extends Error { constructor(m: string, public issues: Record<string, string> = {}) { super(m); } }
export async function requestStaffAccess(f: { full_name: string; phone: string; city?: string; district?: string; note?: string; kvkk: boolean }) {
  try {
    if (DEMO) return await demo.demoRequestAccess(f);
    await api("/api/staff-access", { method: "POST", body: JSON.stringify(f) });
  } catch (e) { throw new FormError((e as Error).message, (e as { issues?: Record<string, string> }).issues ?? {}); }
}
export async function accessRequests(): Promise<AccessRequest[]> {
  if (DEMO) return demo.demoAccessRequests();
  const { data, error } = await supabase.from("staff_access_requests").select("id, full_name, phone, city, district, note, status, created_at").order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: Record<string, any>) => ({ ...r, id: String(r.id), city: r.city ?? "", district: r.district ?? "", note: r.note ?? "" }) as AccessRequest); // eslint-disable-line @typescript-eslint/no-explicit-any
}
export async function setAccessRequest(id: string, status: AccessRequest["status"]) {
  if (DEMO) return demo.demoSetAccessRequest(id, status);
  const { error } = await supabase.from("staff_access_requests").update({ status }).eq("id", Number(id));
  if (error) throw new Error(error.message);
}

// ------------------------------------------------------------------ sigorta (SGK işe giriş) bilgileri
export interface InsuranceView extends InsuranceInfo { submitted_at: string; sgk_status: "gonderildi" | "giris_yapildi"; sgk_entry_date?: string | null }
const toIso = (d: string) => { const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(d); return m ? `${m[3]}-${m[2]}-${m[1]}` : d; };
const toTr = (d?: string | null) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d ?? ""); return m ? `${m[3]}.${m[2]}.${m[1]}` : d ?? ""; };
const INS_SEL = "tc_no, birth_date, birth_place, father_name, mother_name, address, education, iban, emergency_name, emergency_phone, submitted_at, sgk_status, sgk_entry_date";
const fromRow = (r: Record<string, any>): InsuranceView => ({ ...r, birth_date: toTr(r.birth_date), sgk_entry_date: toTr(r.sgk_entry_date) || null, iban: r.iban ?? "", education: r.education ?? "" }) as InsuranceView; // eslint-disable-line @typescript-eslint/no-explicit-any

export async function myInsurance(userId: string): Promise<InsuranceView | null> {
  if (DEMO) return demo.demoMyInsurance();
  const { data } = await supabase.from("staff_insurance").select(INS_SEL).eq("staff_id", userId).maybeSingle();
  return data ? fromRow(data) : null;
}
export async function saveInsurance(userId: string, f: InsuranceInfo) {
  const issues = validateInsurance(f);
  if (Object.keys(issues).length) throw new FormError("Bilgileri kontrol edin.", issues);
  if (DEMO) { await demo.demoSaveInsurance(f); return; }
  const row = { staff_id: userId, ...f, tc_no: f.tc_no.replace(/\D/g, ""), iban: f.iban?.replace(/\s/g, "").toUpperCase() || null, birth_date: toIso(f.birth_date), consent_at: new Date().toISOString(), submitted_at: new Date().toISOString() };
  const { error } = await supabase.from("staff_insurance").upsert(row, { onConflict: "staff_id" });
  if (error) throw new Error(error.message);
}
export async function insuranceOf(staffId: string): Promise<InsuranceView | null> {
  if (DEMO) return demo.demoInsuranceOf(staffId);
  const { data, error } = await supabase.from("staff_insurance").select(INS_SEL).eq("staff_id", staffId).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? fromRow(data) : null;
}
export async function insuranceStatuses(): Promise<Record<string, string>> {
  if (DEMO) return demo.demoInsuranceStatuses();
  const { data } = await supabase.from("staff_insurance").select("staff_id, sgk_status");
  return Object.fromEntries((data ?? []).map((r: { staff_id: string; sgk_status: string }) => [r.staff_id, r.sgk_status]));
}
export async function markSgkDone(staffId: string, dateTr: string) {
  if (!/^\d{2}\.\d{2}\.\d{4}$/.test(dateTr)) throw new Error("İşe giriş tarihini GG.AA.YYYY biçiminde girin.");
  if (DEMO) return demo.demoMarkSgk(staffId, dateTr);
  const { error } = await supabase.from("staff_insurance").update({ sgk_status: "giris_yapildi", sgk_entry_date: toIso(dateTr) }).eq("staff_id", staffId);
  if (error) throw new Error(error.message);
}

// ------------------------------------------------------------------ yorumlarım
export interface MyReview { booking: BookingView; review: { rating: number; comment: string; approved: boolean } | null }
export async function myReviews(userId: string): Promise<MyReview[]> {
  if (DEMO) return (await demo.demoMyReviews()).map((x) => ({ booking: fromDemo(x.booking), review: x.review }));
  const done = (await myBookings(userId)).filter((b) => b.status === "tamamlandi");
  const { data } = await supabase.from("reviews").select("booking_id, rating, comment, approved").eq("customer_id", userId);
  return done.map((b) => { const r = (data ?? []).find((x: { booking_id: string }) => x.booking_id === b.id) as { rating: number; comment: string | null; approved: boolean } | undefined; return { booking: b, review: r ? { rating: r.rating, comment: r.comment ?? "", approved: r.approved } : null }; });
}
export async function addReview(userId: string, bookingId: string, rating: number, comment: string, displayName: string) {
  if (DEMO) return demo.demoAddReview(bookingId, rating, comment);
  const { error } = await supabase.from("reviews").insert({ booking_id: bookingId, customer_id: userId, rating, comment: comment.trim().slice(0, 1000) || null, display_name: displayName });
  if (error) throw new Error(error.message.includes("duplicate") ? "Bu işe zaten yorum yazdınız." : "Yorum kaydedilemedi.");
}
