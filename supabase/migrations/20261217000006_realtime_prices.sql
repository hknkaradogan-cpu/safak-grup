-- Yönetici fiyat, fotoğraf veya iletişim bilgisi değiştirdiğinde açık olan uygulamalar
-- müşteri hiçbir şey yapmadan yeni değerleri alır (Supabase Realtime).
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.price_items; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.settings; exception when duplicate_object then null; end;
  end if;
end $$;
