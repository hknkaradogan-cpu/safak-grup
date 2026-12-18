// Veritabanı testleri: gerçek PostgreSQL (PGlite) üzerinde şema, RLS ve rezervasyon kuralları.
// Çalıştırma: npm run test:db
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const root = new URL("../", import.meta.url);

// Supabase'in sağladığı auth / storage şemalarının küçük bir taklidi (yalnızca test için)
const SUPABASE_STUB = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name, '/') $$;
grant usage on schema public, auth, storage to anon, authenticated, service_role;
`;

async function setup() {
  const db = new PGlite();
  await db.exec(SUPABASE_STUB);
  const dir = new URL("migrations/", root);
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), "utf8"));
  await db.exec(readFileSync(new URL("seed.sql", root), "utf8"));
  await db.exec(`grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
                 grant usage on all sequences in schema public to authenticated, service_role;`);
  return db;
}

const U = {
  admin: "00000000-0000-0000-0000-00000000000a",
  cust: "00000000-0000-0000-0000-00000000000c",
  cust2: "00000000-0000-0000-0000-00000000000d",
  staff: "00000000-0000-0000-0000-00000000000e",
};

async function as(db, role, uid, fn) {
  await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false);`);
  try {
    return await fn();
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

const tomorrowSql = `((now() at time zone 'Europe/Istanbul')::date + 2)`;

async function nextOpenDay(db) {
  // 2 gün sonrası pazar ise bir gün ileri al (varsayılan slotlar Pzt–Cmt)
  const r = await db.query(`select case when extract(isodow from ${tomorrowSql}) = 7 then ${tomorrowSql} + 1 else ${tomorrowSql} end as d`);
  return r.rows[0].d.toISOString().slice(0, 10);
}

async function book(db, uid, day, slot = 1) {
  return db.query(
    `select (public.create_booking($1, 'ev', '{}'::jsonb, '[]'::jsonb, 2500, false, $2::date, $3, 'İstanbul', 'Kadıköy', 'Adres', '05321234567', null)).id`,
    [uid, day, slot],
  );
}

test("şema, seed ve roller", async () => {
  const db = await setup();
  // Varsayılan: ödemenin tamamı önce alınır. Kısmi kapora yolunu da sınamak için %50'ye çekiyoruz.
  assert.equal(Number((await db.query(`select value from public.settings where key = 'deposit_percent'`)).rows[0].value), 100);
  await db.query(`update public.settings set value = '50' where key = 'deposit_percent'`);
  for (const [k, id] of Object.entries(U))
    await db.query(`insert into auth.users (id, raw_user_meta_data) values ($1, $2)`, [id, { full_name: k, kvkk_consent: "true", city: "İstanbul", address: "Örnek adres" }]);
  // Personel başvurusu "personel_aday" rolüyle başlar
  await db.query(`insert into auth.users (id, raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000f1', '{"full_name":"Aday","staff_application":"true"}')`);
  const aday = await db.query(`select role, (select city from public.profiles where id = $1) c from public.profiles where id = '00000000-0000-0000-0000-0000000000f1'`, [U.cust]);
  assert.equal(aday.rows[0].role, "personel_aday"); assert.equal(aday.rows[0].c, "İstanbul");
  await db.query(`update public.profiles set role = 'yonetici' where id = $1`, [U.admin]);
  await db.query(`update public.profiles set role = 'personel' where id = $1`, [U.staff]);

  const prices = await db.query(`select count(*)::int c from public.price_items`);
  assert.equal(prices.rows[0].c, 102);
  const pub = await db.query(`select value from public.settings where key = 'pricing_published'`);
  assert.equal(pub.rows[0].value, false, "örnek fiyatlar yayında olmamalı");

  // Müşteri kendi rolünü yönetici yapamaz
  await assert.rejects(as(db, "authenticated", U.cust, () => db.query(`update public.profiles set role = 'yonetici' where id = $1`, [U.cust])), /Rol/);

  // Müşteri fiyat değiştiremez, yönetici değiştirir ve geçmişe yazılır
  await as(db, "authenticated", U.cust, async () => {
    const r = await db.query(`update public.price_items set amount = 1 where key = 'home.base.3+1'`);
    assert.equal(r.affectedRows, 0);
  });
  await as(db, "authenticated", U.admin, () => db.query(`update public.price_items set amount = 2800 where key = 'home.base.3+1'`));
  const p = await db.query(`select amount::int a from public.price_items where key = 'home.base.3+1'`);
  assert.equal(p.rows[0].a, 2800);
  const h = await db.query(`select count(*)::int c from public.price_history`);
  assert.equal(h.rows[0].c, 1);

  // Anonim kullanıcı fiyatları okuyabilir
  await as(db, "anon", null, async () => {
    const r = await db.query(`select count(*)::int c from public.price_items`);
    assert.equal(r.rows[0].c, 102);
  });

  // ------------------------------------------------ Rezervasyon ve müsaitlik
  const day = await nextOpenDay(db);
  // Müşteri doğrudan create_booking çağıramaz (fiyat sunucuda hesaplanmalı)
  await assert.rejects(as(db, "authenticated", U.cust, () => book(db, U.cust, day)), /permission denied/);

  const b1 = (await book(db, U.cust, day)).rows[0].id;
  await book(db, U.cust2, day);
  // Slot 1 kapasitesi 2 → üçüncü rezervasyon reddedilir
  await assert.rejects(book(db, U.cust, day), /SLOT_DOLU/);
  // Geçmiş tarih reddedilir
  await assert.rejects(book(db, U.cust, "2020-01-01"), /GECMIS_TARIH/);

  const avail = await as(db, "anon", null, () => db.query(`select * from public.slot_availability($1::date)`, [day]));
  assert.equal(avail.rows.find((s) => s.slot_id === 1).available, false);
  assert.equal(avail.rows.find((s) => s.slot_id === 2).available, true);

  // Bildirim kuyruğuna kayıt düştü
  const ob = await db.query(`select count(*)::int c from public.notifications_outbox where template = 'rezervasyon_alindi'`);
  assert.equal(ob.rows[0].c, 2);

  // Müşteri yalnızca kendi rezervasyonunu görür
  await as(db, "authenticated", U.cust2, async () => {
    const r = await db.query(`select id from public.bookings`);
    assert.equal(r.rows.length, 1);
    assert.notEqual(r.rows[0].id, b1);
  });
  // Personel atanmadığı işi görmez
  await as(db, "authenticated", U.staff, async () => {
    assert.equal((await db.query(`select id from public.bookings`)).rows.length, 0);
  });

  // ------------------------------------------------ Personel akışı
  await as(db, "authenticated", U.admin, async () => {
    await db.query(`insert into public.booking_assignments (booking_id, staff_id) values ($1, $2)`, [b1, U.staff]);
  });
  await assert.rejects(as(db, "authenticated", U.staff, () => db.query(`select public.staff_set_status($1, 'basladi')`, [b1])), /onaylanmalı/);
  // Kapora %50 otomatik hesaplandı; ödenmeden onay yok
  const dep = await db.query(`select deposit_amount::int d, payment_state from public.bookings where id = $1`, [b1]);
  assert.equal(dep.rows[0].d, 1250); assert.equal(dep.rows[0].payment_state, "kapora_bekliyor");
  await assert.rejects(as(db, "authenticated", U.admin, () => db.query(`update public.bookings set status = 'onaylandi' where id = $1`, [b1])), /Kapora/);
  // Müşteri ödeme kaydı yazamaz; yalnızca sunucu (service_role) ödeme sağlayıcısı doğrulamasıyla yazar
  await assert.rejects(as(db, "authenticated", U.cust, () => db.query(`select public.record_payment($1, 'kapora', 1250, 'test', 'x')`, [b1])), /permission denied/);
  await db.query(`select public.record_payment($1, 'kapora', 1250, 'test', 'ref-1')`, [b1]);
  await as(db, "authenticated", U.admin, () => db.query(`update public.bookings set status = 'onaylandi' where id = $1`, [b1]));
  await as(db, "authenticated", U.staff, async () => {
    assert.equal((await db.query(`select id from public.bookings`)).rows.length, 1);
    await db.query(`select public.staff_set_status($1, 'basladi')`, [b1]);
    // Sonrası fotoğrafı olmadan tamamlanamaz
    await assert.rejects(db.query(`select public.staff_set_status($1, 'tamamlandi')`, [b1]), /fotoğraf/);
  });
  // Ödenmemiş eski kayıt saati tutmaz; süre dolunca iptal olur
  {
    const r = await db.query(`select public.expire_unpaid_bookings() as n`);
    assert.ok(r.rows[0].n >= 0);
  }
  // 30 dakikadan eski ödenmemiş kayıt saati tutmaz ve iptal edilir
  {
    const day2 = await nextOpenDay(db);
    const old = (await book(db, U.cust, day2, 3)).rows[0].id;
    await db.query(`update public.bookings set created_at = now() - interval '31 minutes' where id = $1`, [old]);
    const av = await db.query(`select booked from public.slot_availability($1::date) where slot_id = 3`, [day2]);
    assert.equal(av.rows[0].booked, 0);
    assert.equal((await db.query(`select public.expire_unpaid_bookings() as n`)).rows[0].n, 1);
  }
  // Alan alan: her alanın "sonrası" fotoğrafı zorunlu
  await db.query(`update public.bookings set areas = '["Salon","Mutfak"]' where id = $1`, [b1]);
  await as(db, "authenticated", U.staff, async () => {
    await db.query(`insert into public.booking_photos (booking_id, staff_id, kind, area, storage_path) values ($1, $2, 'sonra', 'Salon', 'x/sonra/1.jpg')`, [b1, U.staff]);
    await assert.rejects(db.query(`select public.staff_set_status($1, 'tamamlandi')`, [b1]), /eksik alanlar: Mutfak/);
    await db.query(`insert into public.booking_photos (booking_id, staff_id, kind, area, storage_path) values ($1, $2, 'sonra', 'Mutfak', 'x/sonra/2.jpg')`, [b1, U.staff]);
    await db.query(`select public.staff_set_status($1, 'tamamlandi')`, [b1]);
  });
  // Müşteri onayı olmadan kalan ödeme alınamaz
  await assert.rejects(db.query(`select public.record_payment($1, 'kalan', 1250, 'test', 'ref-2')`, [b1]), /onayı/);
  await assert.rejects(as(db, "authenticated", U.cust2, () => db.query(`select public.customer_approve_completion($1)`, [b1])), /bulunamadı/);
  await as(db, "authenticated", U.cust, () => db.query(`select public.customer_approve_completion($1)`, [b1]));
  await db.query(`select public.record_payment($1, 'kalan', 1250, 'test', 'ref-2')`, [b1]);
  const pay = await db.query(`select payment_state, paid_amount::int p from public.bookings where id = $1`, [b1]);
  assert.equal(pay.rows[0].payment_state, "aktarildi"); assert.equal(pay.rows[0].p, 2500);
  const sum = await as(db, "authenticated", U.admin, () => db.query(`select public.admin_payment_summary() s`));
  assert.equal(Number(sum.rows[0].s.released), 2500);
  // Müşteri kendi ödeme hareketlerini görür, başkası göremez
  await as(db, "authenticated", U.cust, async () => assert.equal((await db.query(`select * from public.payments`)).rows.length, 3));
  await as(db, "authenticated", U.cust2, async () => assert.equal((await db.query(`select * from public.payments`)).rows.length, 0));
  // Başka bir personel bu işi değiştiremez
  await assert.rejects(as(db, "authenticated", U.cust2, () => db.query(`select public.staff_set_status($1, 'basladi')`, [b1])), /atanmadınız/);

  const ev = await as(db, "authenticated", U.cust, () => db.query(`select status from public.booking_events where booking_id = $1 order by id`, [b1]));
  assert.deepEqual([...new Set(ev.rows.map((r) => r.status))], ["beklemede", "onaylandi", "basladi", "tamamlandi"]);
  const wl = await db.query(`select finished_at from public.work_logs where booking_id = $1`, [b1]);
  assert.ok(wl.rows[0].finished_at);

  // Tamamlanan işe müşteri yorum yazabilir; başkası yazamaz
  await as(db, "authenticated", U.cust, () => db.query(`insert into public.reviews (booking_id, rating, comment) values ($1, 5, 'Harika')`, [b1]));
  await assert.rejects(as(db, "authenticated", U.cust2, () => db.query(`insert into public.reviews (booking_id, rating) values ($1, 1)`, [b1])));
  // Onaylanmamış yorum herkese görünmez
  await as(db, "anon", null, async () => assert.equal((await db.query(`select * from public.reviews`)).rows.length, 0));

  // Yönetici paneli istatistikleri
  const dash = await as(db, "authenticated", U.admin, () => db.query(`select public.admin_dashboard() d`));
  assert.equal(dash.rows[0].d.completed, 1);
  assert.equal(dash.rows[0].d.customers, 2);
  await assert.rejects(as(db, "authenticated", U.cust, () => db.query(`select public.admin_dashboard()`)), /Yetkisiz/);

  // İzin talebi: personel oluşturur, müşteri oluşturamaz
  await as(db, "authenticated", U.staff, () => db.query(`insert into public.leave_requests (start_date, end_date) values (current_date, current_date)`));
  await assert.rejects(as(db, "authenticated", U.cust, () => db.query(`insert into public.leave_requests (start_date, end_date) values (current_date, current_date)`)));

  // Test kurulumu tüm tablolara toptan yetki verdiği için sohbet kısıtını yeniden uygula (Supabase'de migration bunu yapar)
  await db.exec(`revoke update on public.chat_messages from authenticated, anon; grant update (read_at) on public.chat_messages to authenticated;`);
  // Sohbet: personel kendi konuşmasına yazar, yönetici cevaplar, müşteri göremez/yazamaz, mesaj metni değiştirilemez
  await as(db, "authenticated", U.staff, () => db.query(`insert into public.chat_messages (staff_id, sender_id, body) values ($1, $1, 'Merhaba, adrese vardım')`, [U.staff]));
  await as(db, "authenticated", U.admin, () => db.query(`insert into public.chat_messages (staff_id, sender_id, body) values ($1, $2, 'Tamam, kolay gelsin')`, [U.staff, U.admin]));
  assert.equal((await as(db, "authenticated", U.staff, () => db.query(`select count(*)::int n from public.chat_messages`))).rows[0].n, 2);
  assert.equal((await as(db, "authenticated", U.cust, () => db.query(`select count(*)::int n from public.chat_messages`))).rows[0].n, 0);
  await assert.rejects(as(db, "authenticated", U.cust, () => db.query(`insert into public.chat_messages (staff_id, sender_id, body) values ($1, $2, 'x')`, [U.staff, U.cust])));
  await assert.rejects(as(db, "authenticated", U.staff, () => db.query(`insert into public.chat_messages (staff_id, sender_id, body) values ($1, $1, 'x')`, [U.cust])));
  await assert.rejects(as(db, "authenticated", U.staff, () => db.query(`update public.chat_messages set body = 'değişti'`)));
  await as(db, "authenticated", U.staff, () => db.query(`update public.chat_messages set read_at = now() where sender_id <> $1`, [U.staff]));
  // Ekip odaları: grup herkese (ekip), özel mesaj yalnız iki kişiye; müşteri hiçbirine erişemez
  await db.exec(`revoke update, delete on public.room_messages from authenticated, anon;`);
  const dm = `dm:${U.admin}:${U.staff}`;
  await as(db, "authenticated", U.staff, () => db.query(`insert into public.room_messages (room, sender_id, body) values ('ekip', $1, 'Günaydın ekip')`, [U.staff]));
  await as(db, "authenticated", U.admin, () => db.query(`insert into public.room_messages (room, sender_id, body) values ($1, $2, 'Özel not')`, [dm, U.admin]));
  assert.equal((await as(db, "authenticated", U.staff, () => db.query(`select count(*)::int n from public.room_messages`))).rows[0].n, 2);
  assert.equal((await as(db, "authenticated", U.cust, () => db.query(`select count(*)::int n from public.room_messages`))).rows[0].n, 0);
  await assert.rejects(as(db, "authenticated", U.cust, () => db.query(`insert into public.room_messages (room, sender_id, body) values ('ekip', $1, 'x')`, [U.cust])));
  // Ters sıralı veya üçüncü kişinin özel odası reddedilir; müşteriyle özel oda açılamaz
  await assert.rejects(as(db, "authenticated", U.staff, () => db.query(`insert into public.room_messages (room, sender_id, body) values ($1, $2, 'x')`, [`dm:${U.staff}:${U.admin}`, U.staff])));
  await assert.rejects(as(db, "authenticated", U.staff, () => db.query(`insert into public.room_messages (room, sender_id, body) values ($1, $2, 'x')`, [`dm:${U.cust}:${U.staff}`, U.staff])));
  await assert.rejects(as(db, "authenticated", U.staff, () => db.query(`insert into public.room_messages (room, sender_id, body) values ('ekip', $1, 'x')`, [U.admin])));
  await assert.rejects(as(db, "authenticated", U.staff, () => db.query(`update public.room_messages set body = 'değişti'`)));
  assert.equal((await as(db, "authenticated", U.staff, () => db.query(`select count(*)::int n from public.team_members()`))).rows[0].n, 2);
  assert.equal((await as(db, "authenticated", U.cust, () => db.query(`select count(*)::int n from public.team_members()`))).rows[0].n, 0);
  await as(db, "authenticated", U.staff, () => db.query(`insert into public.room_reads (user_id, room) values ($1, 'ekip')`, [U.staff]));
  // Tek hizmet kategorisi kabul edilir
  await db.query(`update public.bookings set category = 'tekil' where id = (select id from public.bookings limit 1)`);

  // Hesap talebi: yalnız yönetici okur
  await db.query(`insert into public.staff_access_requests (full_name, phone, kvkk_consent) values ('Ali Veli', '05320001122', true)`);
  assert.equal((await as(db, "authenticated", U.admin, () => db.query(`select count(*)::int n from public.staff_access_requests`))).rows[0].n, 1);
  assert.equal((await as(db, "authenticated", U.staff, () => db.query(`select count(*)::int n from public.staff_access_requests`))).rows[0].n, 0);
  // Sigorta bilgisi: personel kendi bilgisini gönderir, SGK durumunu kendi değiştiremez
  await as(db, "authenticated", U.staff, () => db.query(`insert into public.staff_insurance (staff_id, tc_no, birth_date, birth_place, father_name, mother_name, address, emergency_name, emergency_phone, consent_at, sgk_status)
     values ($1, '10000000146', '1990-01-01', 'Sivas', 'Ali', 'Ayşe', 'Kadıköy Caferağa Mah. No 5', 'Fatma Demir', '05321112233', now(), 'giris_yapildi')`, [U.staff]));
  assert.equal((await db.query(`select sgk_status from public.staff_insurance where staff_id = $1`, [U.staff])).rows[0].sgk_status, "gonderildi");
  assert.equal((await as(db, "authenticated", U.cust, () => db.query(`select count(*)::int n from public.staff_insurance`))).rows[0].n, 0);
  await assert.rejects(as(db, "authenticated", U.cust, () => db.query(`insert into public.staff_insurance (staff_id, tc_no, birth_date, birth_place, father_name, mother_name, address, emergency_name, emergency_phone, consent_at) values ($1, '10000000146', '1990-01-01', 'x', 'x', 'x', 'xxxxxxxxxxx', 'xxx', '05321112233', now())`, [U.staff])));
  // Yönetici SGK girişini işaretler; kişisel bilgiyi değiştiremez
  await as(db, "authenticated", U.admin, () => db.query(`update public.staff_insurance set sgk_status = 'giris_yapildi', sgk_entry_date = current_date, tc_no = '10000000145' where staff_id = $1`, [U.staff]));
  const ins = (await db.query(`select sgk_status, tc_no, sgk_done_by from public.staff_insurance where staff_id = $1`, [U.staff])).rows[0];
  assert.equal(ins.sgk_status, "giris_yapildi"); assert.equal(ins.tc_no, "10000000146"); assert.equal(ins.sgk_done_by, U.admin);

  // Yeni fiyatlar ve personel talebi alanları
  assert.equal((await db.query(`select count(*)::int n from public.price_items where key like 'staffhire.%' or key = 'home.materials'`)).rows[0].n, 11);
  await db.query(`insert into public.staff_requests (company_name, contact_name, phone, positions, city, district, start_date, duration_value, duration_unit, daily_hours, shift, materials, materials_note, overtime_hours, estimate)
    values ('Otel A', 'Ali', '05320001122', '[{"position":"temizlik_personeli","count":2}]', 'İstanbul', 'Şişli', current_date + 7, 5, 'gun', 10, 'manuel', '["Cam temizleyici","Mop ve kova"]', 'Endüstriyel süpürge', 2, 17000)`);

  // Push kuyruğu: atama → personele, sohbet → yöneticiye
  await db.query(`insert into public.push_tokens (token, user_id, platform) values ('ExponentPushToken[staff]', $1, 'android'), ('ExponentPushToken[admin]', $2, 'android')`, [U.staff, U.admin]);
  const before = (await db.query(`select count(*)::int n from public.notifications_outbox where channel = 'push'`)).rows[0].n;
  await db.query(`insert into public.chat_messages (staff_id, sender_id, body) values ($1, $1, 'test')`, [U.staff]);
  const after = (await db.query(`select count(*)::int n from public.notifications_outbox where channel = 'push' and template = 'yeni_mesaj'`)).rows[0].n;
  assert.ok(after >= 1 && after > 0, "sohbet push kuyruğa girmeli"); assert.ok(before >= 0);
});
