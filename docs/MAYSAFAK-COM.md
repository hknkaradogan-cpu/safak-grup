# maysafak.com'u yeni sisteme bağlamak

Hedef: **maysafak.com** açıldığında bu yeni site gelsin; uygulama da aynı sunucuya bağlansın. Fiyatlar, fotoğraflar ve iletişim bilgileri her yerde aynı olur, çünkü hepsi aynı veritabanından okunur.

## Gerekenler
1. maysafak.com'u satın aldığınız firmanın paneline giriş (Natro, Turhost, GoDaddy, İsimtescil vb.).
2. Vercel hesabı (GitHub ile ücretsiz giriş).
3. Mevcut sitede kaybolmaması gereken bir şey varsa (e-posta hesapları, eski sayfalar) önceden not alın.

> **E-posta uyarısı:** info@maysafak.com gibi e-postalarınız varsa **MX kayıtlarına dokunmayın**. Yalnızca aşağıdaki A ve CNAME kayıtlarını değiştirin; e-postalarınız çalışmaya devam eder.

## Adımlar
1. Vercel → projeniz → **Settings → Domains** → `maysafak.com` ve `www.maysafak.com` ekleyin.
2. Vercel'in gösterdiği kayıtları alan adı firmasının **DNS yönetimi** bölümüne girin:
   - `@` (kök) için **A** kaydı → Vercel'in verdiği IP
   - `www` için **CNAME** → Vercel'in verdiği adres
   - Eski sitenin bu iki kayıttaki değerlerini silin veya değiştirin.
3. 10 dakika – 24 saat içinde site yeni sisteme geçer; Vercel HTTPS sertifikasını kendisi kurar.
4. Vercel → Environment Variables → `NEXT_PUBLIC_SITE_URL=https://www.maysafak.com` → **Redeploy**.
5. Supabase → Authentication → URL Configuration → Site URL: `https://www.maysafak.com`.
6. Mobil uygulama derlemesinde `EXPO_PUBLIC_API_URL=https://www.maysafak.com` (GitHub → Settings → Secrets).
7. Google Search Console'a `maysafak.com` ekleyip `https://www.maysafak.com/sitemap.xml` gönderin.

Eski sitedeki önemli sayfaların adresleri değişecekse, yeni adreslere yönlendirme eklenebilir (adres listesini iletin).

## İndirme bağlantıları
Uygulama mağazalarda yayınlanınca: Yönetim → İletişim ve uygulama → **Google Play / App Store bağlantıları**. Sitede ve uygulamada "İndir" düğmeleri kendiliğinden çalışır hale gelir (o zamana kadar "Yakında" görünür).
