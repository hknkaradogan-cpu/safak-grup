# Gerçek ödeme almak için yol haritası

Uygulamadaki akış: **%50 kapora → para güvencede → iş + fotoğraf → müşteri onayı → kalan ödeme → hizmet verene aktarım.**
Bu akış, ödeme kuruluşlarının **pazaryeri** hizmetiyle birebir uyumludur: ödeme kuruluşu parayı bekletir, siz "onay" verdiğinizde hesaba aktarır.

## 1. Şirket ve belgeler
- Pazaryeri (bekletmeli / bölünmüş) ödeme için **şirket** gerekir; şahıs işletmesi ile normal sanal POS alınabilir.
- Hazırlayın: vergi levhası, imza sirküleri, ticaret sicil gazetesi, şirket ortaklarının kimlik fotokopileri, şirket adına banka hesabı (IBAN).
- Sitede bulunması gerekenler: Mesafeli satış sözleşmesi, iptal/iade koşulları, KVKK metni, iletişim bilgileri. KVKK taslağı sitede var; mesafeli satış ve iade sayfaları eklenecek, metinleri hukukçunuz kesinleştirmeli.

## 2. Ödeme kuruluşu seçimi ve başvuru
| | iyzico | PayTR |
|---|---|---|
| Uygun ürün | **Pazaryeri (iyzico Marketplace)** | Pazaryeri / bölünmüş ödeme |
| Başvuru | Online, belgeler panelden yüklenir | Online |
| Bizim akış | Kapora ve kalan ayrı ödeme; "onay" ile alt üyeye aktarım | Benzer |

Başvuruyu şirket adına siz yaparsınız (bilgilerinizi ben giremem). Onaydan sonra **API anahtarı** ve **gizli anahtar** verilir.

## 3. Bağlantı (benim tarafım)
1. Anahtarları Vercel'e gizli değişken olarak girersiniz (`PAYMENT_PROVIDER`, `IYZICO_API_KEY`, `IYZICO_SECRET_KEY`).
2. Ben `/api/payments` ucunu sağlayıcının **güvenli ödeme sayfasına** bağlarım: kart bilgisi uygulamaya/siteye hiç girmez.
3. Ödeme sonucu sağlayıcının imzalı bildirimiyle gelir; doğrulanınca veritabanına yazılır (`record_payment`). İstemciden "ödendi" bilgisi kabul edilmez.
4. Müşteri işi onaylayınca ödeme kuruluşuna "onay" gönderilir ve tutar hizmet veren hesabına aktarılır.
5. İptalde kapora iadesi sağlayıcı üzerinden yapılır.

## 4. Test → canlı
- Önce sağlayıcının **test ortamı (sandbox)** ile uçtan uca denenir (test kartları).
- Sonra canlı anahtarlar girilir. İlk gerçek ödemeyi küçük bir tutarla siz denersiniz.

## Personellere ödeme
Şimdilik tutar **Şafak Grup** hesabına aktarılır, personel maaşı ayrıca ödenir. Her personele/ekibe ayrı ödeme isterseniz her biri sağlayıcıda **alt üye işyeri** olarak tanımlanır.
