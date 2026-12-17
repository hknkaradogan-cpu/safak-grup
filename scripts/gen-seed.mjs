// Fiyat kataloğundan supabase/seed.sql üretir: node scripts/gen-seed.mjs
import { writeFileSync } from "node:fs";
import { CATALOG } from "../packages/pricing/src/catalog.ts";
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const rows = CATALOG.map((c, i) => `  (${q(c.key)}, ${q(c.group)}, ${q(c.label)}, ${q(c.unit)}, ${c.sample}, ${i})`).join(",\n");
const sql = `-- OTOMATİK ÜRETİLDİ: node scripts/gen-seed.mjs
-- DİKKAT: Aşağıdaki tutarlar ÖRNEKTİR. 'pricing_published' = false olduğu sürece
-- müşteriye "kesin fiyat değildir / tahmini" olarak gösterilir.
-- Gerçek maliyetlerinizi yönetici panelinden girip "Tarifeyi yayınla" deyin.

insert into public.settings (key, value, is_public) values
  ('pricing_published', 'false', true),
  ('company', '{"name":"ŞAFAK GRUP","slogan":"Temiz Bir Yaşam, Daha Mutlu Yarınlar.","phones":[],"emails":[],"whatsapp":"","address":"","city":""}', true),
  ('payment', '{"enabled":false,"provider":null,"mode":"sonra_ode"}', true)
on conflict (key) do nothing;

insert into public.price_items (key, grp, label, unit, amount, sort) values
${rows}
on conflict (key) do nothing;

insert into public.time_slots (label, start_time, end_time, capacity) values
  ('08:00 – 12:00', '08:00', '12:00', 2),
  ('12:00 – 16:00', '12:00', '16:00', 2),
  ('16:00 – 20:00', '16:00', '20:00', 1)
on conflict do nothing;
`;
writeFileSync(new URL("../supabase/seed.sql", import.meta.url), sql);
console.log(`seed.sql: ${CATALOG.length} fiyat kalemi`);
