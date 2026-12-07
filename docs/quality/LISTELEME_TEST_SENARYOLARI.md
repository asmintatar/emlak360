# İlan Listeleme, Arama ve Detay — Test Senaryoları

| | |
|---|---|
| **Modül** | İlan Listeleme, Arama ve Detay (Görev 4) |
| **Sorumlu** | Kübra |
| **İlgili Issue** | #12 (LIST-01) |
| **Branch** | `feature/listing-search` |
| **Test edilen sürüm** | `feature/listing-search`, develop (PR #15, #16) birleştirildikten sonra |
| **Son güncelleme** | 8 Aralık 2026 |

## 1. Kapsam ve mevcut durum

> **8 Aralık 2026 güncellemesi:** Yağız'ın `Listing` modeli (PR #15), Asmin'in ilan onay/red özelliği (PR #16) ve Nurşen'in güncel arayüzü develop'a katıldı ve bu branch'e birleştirildi. Modül Yağız'ın modeline uyarlandı (`area`, `user`, `images`, `VILLA`/`OFFICE`, Decimal fiyat). Ön yüz testleri ekibin test aracı **Vitest**'e taşındı (`npm test`). Sayfaların `App.jsx`'e ve API'nin `app.js`'e bağlanması dosya sahiplerince yapılacaktır.
>
> **8 Aralık 2026, uçtan uca test:** Ekibin migration'ları uygulanmış gerçek bir PostgreSQL uyumlu veritabanıyla (PGlite) API uçtan uca test edildi: **22/22 geçti**. Aynı 22 sorgu örnek veri servisine ve gerçek API'ye gönderildi; sonuçlar **birebir aynı** çıktı (bkz. Bölüm 6.3). Ekip dosyalarına dokunulmadı.

Bu belge, ilan listeleme, arama, filtreleme, sıralama, sayfalama ve detay özelliklerinin test senaryolarını ve sonuçlarını içerir.

**Test katmanları:**

- **Bölüm 3 (servis testleri):** Örnek veri üzerinde otomatik testler (Vitest).
- **Bölüm 4–5 (arayüz ve mobil testleri):** Tarayıcıda, elle yapılır.
- **Bölüm 6 (backend API testleri):** Veritabanısız, sahte veritabanıyla ve gerçek veritabanıyla (uçtan uca) testler.

Sonuç sütununda kullanılan işaretler:

| İşaret | Anlamı |
|---|---|
| ✅ Geçti | Test çalıştırıldı, beklenen sonuç alındı |
| ◐ Kısmen | Testin bir bölümü çalıştırıldı ve geçti; kalan bölümü notta belirtilmiştir |
| ❌ Kaldı | Test çalıştırıldı, beklenen sonuç alınamadı |
| ⏳ Bekliyor | Test henüz çalıştırılamadı (nedeni bölüm başında yazılı) |

## 2. Test verisi

Testlerde kullanılan 10 örnek ilan (`mockListings.js`):

| ID | Durum | İl / İlçe | Tip | Tür | Fiyat (TL) | m² | Oda | Görsel |
|---:|---|---|---|---|---:|---:|---|---:|
| 1 | APPROVED | Muğla / Marmaris | SALE | APARTMENT | 7.250.000 | 155 | 3+1 | 2 |
| 2 | APPROVED | İstanbul / Beşiktaş | SALE | VILLA | 32.000.000 | 420 | 5+2 | 3 |
| 3 | APPROVED | Ankara / Çankaya | RENT | APARTMENT | 28.000 | 118 | 2+1 | 1 |
| 4 | APPROVED | İstanbul / Kadıköy | RENT | APARTMENT | 22.000 | 55 | 1+1 | 1 |
| 5 | APPROVED | İzmir / Urla | SALE | LAND | 3.400.000 | 900 | — | 1 |
| 6 | APPROVED | İzmir / Konak | RENT | OFFICE | 45.000 | 80 | — | 1 |
| 7 | APPROVED | Ankara / Yenimahalle | SALE | APARTMENT | 12.500.000 | 210 | 4+1 | 2 |
| 8 | APPROVED | Muğla / Bodrum | SALE | VILLA | 9.800.000 | 180 | 3+1 | 2 |
| 9 | **PENDING** | İstanbul / Üsküdar | SALE | APARTMENT | 5.000.000 | 100 | 2+1 | 1 |
| 10 | **REJECTED** | Ankara / Keçiören | RENT | APARTMENT | 1.000 | 40 | 1+0 | 0 |

İlan 9 ve 10, "yayınlanmamış ilanlar herkese açık sayfalarda görünmemeli" kuralını test etmek için bilerek eklenmiştir.

## 3. Servis testleri (otomatik)

**Yöntem:** `listingsService.js` ve `listingFormat.js` fonksiyonları, Node.js'in yerleşik test aracıyla (`node:test`, ek paket gerektirmez) doğrudan çağrılır ve dönen sonuç beklenen sonuçla karşılaştırılır.
**Test dosyası:** `frontend/src/features/listings/listingsService.test.js` (test numaraları bu belgeyle aynıdır)
**Çalıştırma** (`frontend/` klasöründe):

```bash
npm test
```

**İlk çalıştırma:** 24 Kasım 2026, `node:test`, 22/22 geçti.
**Son çalıştırma:** 8 Aralık 2026, Vitest 4.1.12 — **Sonuç: 25/25 geçti** (LST-23…25 eklendi).

### 3.1. Listeleme ve yayın durumu

| No | Senaryo | Girdi | Beklenen sonuç | Sonuç |
|---|---|---|---|---|
| LST-01 | Yalnızca onaylı ilanlar listelenir | Parametresiz | Toplam 8 ilan; 9 ve 10 yok | ✅ Geçti |
| LST-02 | Sayfa boyutu | Parametresiz | İlk sayfada 6 ilan, toplam 2 sayfa | ✅ Geçti |
| LST-03 | Varsayılan sıralama en yeni | Parametresiz | İlk ilan ID 1 (en yeni tarihli) | ✅ Geçti |

### 3.2. Sayfalama

| No | Senaryo | Girdi | Beklenen sonuç | Sonuç |
|---|---|---|---|---|
| LST-04 | İkinci sayfa | `page=2` | 2 ilan döner | ✅ Geçti |
| LST-05 | Olmayan sayfa | `page=99` | Hata vermez, son sayfa (2) döner | ✅ Geçti |

### 3.3. Arama

| No | Senaryo | Girdi | Beklenen sonuç | Sonuç |
|---|---|---|---|---|
| LST-06 | Büyük harfli Türkçe arama | `search=DENİZ` | İlan 1 ("Deniz Manzaralı...") bulunur | ✅ Geçti |
| LST-07 | Sonuçsuz arama | `search=zzzyyy` | Hata yok; toplam 0, boş liste | ✅ Geçti |
| LST-08 | Çok uzun arama metni | 101 karakter | 400 hatası, "en fazla 100 karakter" | ✅ Geçti |

### 3.4. Filtreleme

| No | Senaryo | Girdi | Beklenen sonuç | Sonuç |
|---|---|---|---|---|
| LST-09 | İl filtresi, küçük harf | `city=istanbul` | Yalnızca İstanbul ilanları ("İ"/"i" farkı sorun olmaz) | ✅ Geçti |
| LST-10 | Çoklu filtre | `city=İzmir&listingType=RENT` | Yalnızca ilan 6 | ✅ Geçti |
| LST-11 | Fiyat aralığı | `minPrice=1000000&maxPrice=10000000` | Tüm sonuçlar aralık içinde | ✅ Geçti |
| LST-12 | Harf içeren fiyat | `minPrice=abc` | 400 hatası | ✅ Geçti |
| LST-13 | Negatif fiyat | `minPrice=-5` | 400 hatası | ✅ Geçti |
| LST-14 | Minimum > maksimum | `minPrice=5&maxPrice=1` | 400 hatası | ✅ Geçti |

### 3.5. Sıralama

| No | Senaryo | Girdi | Beklenen sonuç | Sonuç |
|---|---|---|---|---|
| LST-15 | Fiyat artan | `sort=price_asc` | Her ilan bir öncekinden pahalı veya eşit | ✅ Geçti |
| LST-16 | Fiyat azalan | `sort=price_desc` | Her ilan bir öncekinden ucuz veya eşit | ✅ Geçti |

### 3.6. İlan detayı

| No | Senaryo | Girdi | Beklenen sonuç | Sonuç |
|---|---|---|---|---|
| LST-17 | Geçerli ilan | `id=1` | İlan 1 döner | ✅ Geçti |
| LST-18 | Geçersiz numara | `id=abc` | 400 hatası | ✅ Geçti |
| LST-19 | Olmayan ilan | `id=999` | 404 hatası | ✅ Geçti |
| LST-20 | Onay bekleyen ilan | `id=9` (PENDING) | 404 hatası (varlığı sızdırılmaz) | ✅ Geçti |

### 3.7. Biçimlendirme

| No | Senaryo | Girdi | Beklenen sonuç | Sonuç |
|---|---|---|---|---|
| LST-21 | Satılık fiyat biçimi | `7250000`, SALE | `7.250.000 TL` | ✅ Geçti |
| LST-22 | Kiralık fiyat biçimi | `28000`, RENT | `28.000 TL / ay` | ✅ Geçti |

| LST-23 | Kuruşlu ve metin fiyat (Decimal) | `'7250000.00'`, `1500.5`, `'abc'` | `7.250.000 TL`, `1.500,5 TL`, `Fiyat belirtilmemiş` | ✅ Geçti |
| LST-24 | Metrekare biçimi (Float) | `155`, `120.5` | `155 m²`, `120,5 m²` | ✅ Geçti |
| LST-25 | İlk görsel (`ListingImage`) | `images: [{url}]`, `[]` | Adres, `null` | ✅ Geçti |

### 3.8. Gerçek backend bağlantı kodu (sahte `fetch` ile)

`listingsService.js` içindeki gerçek backend bağlantı kodu (`USE_MOCK_DATA = false` olduğunda kullanılır), backend çalışmadan, tarayıcının `fetch` fonksiyonu sahtesiyle değiştirilerek test edilmiştir.

**Test dosyası:** `frontend/src/features/listings/listingsApi.test.js` — **Son çalıştırma:** 8 Aralık 2026, Vitest — **Sonuç: 12/12 geçti** (Bölüm 3 toplamı 37/37; Nurşen'in testleriyle birlikte `npm test` 50/50).

| No | Senaryo | Beklenen sonuç | Sonuç |
|---|---|---|---|
| FA-01 | Parametresiz liste isteği | `/api/listings` adresine gider | ✅ Geçti |
| FA-02 | Boş parametreler ve Türkçe karakter | Yalnızca dolu parametreler gönderilir; `İzmir` → `%C4%B0zmir` | ✅ Geçti |
| FA-03 | Başarılı liste yanıtı | Yanıt olduğu gibi sayfaya iletilir | ✅ Geçti |
| FA-04 | 400 yanıtı | Backend'in mesajı ve 400 kodu korunur | ✅ Geçti |
| FA-05 | Sunucuya ulaşılamıyor | "Sunucuya ulaşılamadı..." mesajı, durum 0 | ✅ Geçti |
| FA-06 | JSON olmayan hata yanıtı (502) | Genel hata mesajı, sayfa çökmez | ✅ Geçti |
| FA-07 | Beklenmeyen biçimli başarılı yanıt | Reddedilir, genel mesaj | ✅ Geçti |
| FA-08 | JSON olmayan başarılı yanıt | Reddedilir, genel mesaj | ✅ Geçti |
| FA-09 | Detay isteği | `/api/listings/1` adresine gider, ilan döner | ✅ Geçti |
| FA-10 | Numarada `/` gibi karakterler | Adres içinde kodlanır (`1%2F..%2F..%2Fadmin`); başka adrese istek gidemez | ✅ Geçti |
| FA-11 | 404 yanıtı | Backend mesajı ve 404 kodu korunur (detay sayfası doğru hata ekranını seçer) | ✅ Geçti |
| FA-12 | `listing` alanı olmayan yanıt | Reddedilir, genel mesaj | ✅ Geçti |

## 4. Arayüz testleri (tarayıcıda, manuel)

**Durum:** 8 Aralık 2026'da `ListingsPage` ve `ListingDetailPage` `App.jsx` rotalarına, API `app.js`'e bağlandı (`LISTINGS_API_TASLAK.md` Bölüm 5). 2. tur, ekibin gerçek arayüzü ve backend'i ile, Bölüm 6.3'teki veritabanı üzerinde yapılır.

**1. tur — 24 Kasım 2026:**

| | |
|---|---|
| **Kapsam** | Listeleme sayfası (6 kontrol) |
| **Ortam** | Vite geliştirme sunucusu (`localhost:5173`), VS Code yerleşik tarayıcısı, örnek veri |
| **Yöntem** | Rotalar test süresince `App.jsx`'e **geçici olarak** eklendi; test sonrası geri alındı, commit edilmedi |
| **Test eden** | Kübra |
| **Sonuç** | 5 test geçti, 1 test kısmen geçti, kalan yok |

Not: Kullanılan tarayıcı paneli yaklaşık 215 px genişliğindeydi; bu, sitenin desteklediği en küçük genişliğin (320 px, `index.css`) altında olduğu için kartlarda görülen sağ kenar kesilmesi hata olarak değerlendirilmemiştir. Mobil testler Bölüm 5'te standart genişliklerle yapılacaktır.

**2. tur — 8 Aralık 2026:**

| | |
|---|---|
| **Kapsam** | Listeleme (UI-02…15) ve detay (UI-16…25) sayfalarının kalan testleri |
| **Ortam** | Ekibin gerçek arayüzü (`App.jsx` rotaları) ve backend'i (`server.js`), Bölüm 6.3'teki veritabanı (örnek veriyle aynı içerik), Chrome |
| **Test eden** | Kübra |
| **Sonuç** | Tüm testler geçti; hata bulunmadı |

Notlar:
- İlk denemede iki adım beklenmedik sonuç verdi; ikisi de test adımından kaynaklandı, kod hatası değildi: (1) sıralama testinde önceki adımdan kalan `city=istanbul` filtresi açıktı; (2) UI-24'te filtre seçilip "Filtrele"ye basılmamıştı. Adımlar doğru tekrarlanınca ikisi de geçti. Sorunlar, adres çubuğundaki URL okunarak ve adımlar otomatik olarak tekrarlanarak teşhis edildi; kod değiştirilmedi.
- Test sırasında, geçici test veritabanının (PGlite) bağlantısı iki kez takıldı ve yeniden başlatıldı. Bu, gerçek PostgreSQL'de görülmeyen bir test ortamı kısıtıdır.

### 4.1. Listeleme sayfası (`/ilanlar`)

| No | Senaryo | Adımlar | Beklenen sonuç | Sonuç |
|---|---|---|---|---|
| UI-01 | Kart bilgileri | `/ilanlar` aç | Her kartta görsel, başlık, TL biçiminde fiyat, il/ilçe, tür, satılık/kiralık rozeti, m² var | ✅ Geçti (1. tur) |
| UI-02 | Yükleniyor durumu | Sayfayı aç / filtre değiştir | "Yükleniyor..." göstergesi görünür, eski kartlar soluklaşır | ✅ Geçti (2. tur) |
| UI-03 | Arama | Kutuya "villa" yaz, Ara'ya bas | Yalnızca eşleşen ilanlar; URL'de `search=villa` | ✅ Geçti (1. tur) |
| UI-04 | Filtre uygulama | İl: İzmir, Kiralık seç, Filtrele | Yalnızca ilan 6; URL'de `city` ve `listingType` | ✅ Geçti (1. ve 2. tur) |
| UI-05 | Form doğrulaması | Min fiyat 5000000, max 1000000, Filtrele | Formda "Minimum fiyat, maksimum fiyattan büyük olamaz" uyarısı; istek gönderilmez | ✅ Geçti (2. tur) |
| UI-06 | Elle bozulmuş URL | `/ilanlar?minPrice=abc` aç | Kırmızı hata mesajı ve "Filtreleri temizle" butonu | ✅ Geçti (2. tur) |
| UI-07 | Boş sonuç | "zzzyyy" ara | "Aramana uygun ilan bulunamadı" ve temizle butonu | ✅ Geçti (2. tur) |
| UI-08 | Filtreleri temizle | Filtre uygula, Temizle'ye bas | Tüm filtreler ve arama kutusu sıfırlanır; 8 ilan | ✅ Geçti (2. tur) |
| UI-09 | Sıralama | "Fiyat: düşükten yükseğe" seç | Kartlar fiyata göre artan; URL'de `sort=price_asc` | ✅ Geçti (2. tur) |
| UI-10 | Sayfalama | 2. sayfaya geç, sonra Önceki | Doğru ilanlar; aktif sayfa vurgulu; ilk/son sayfada ilgili buton pasif | ✅ Geçti (2. tur: "Önceki" ve ilk sayfada pasif buton da doğrulandı) |
| UI-11 | Filtre değişince sayfa 1 | 2. sayfadayken filtre uygula | Sayfa 1'e döner (URL'den `page` kalkar) | ✅ Geçti (2. tur) |
| UI-12 | Sayfa yenileme | Filtre uygula, F5 | Filtreler ve sonuçlar korunur | ✅ Geçti (1. tur) |
| UI-13 | Geri tuşu | Filtre uygula, tarayıcıda Geri | Önceki filtre durumu geri gelir, form da güncellenir | ✅ Geçti (1. tur) |
| UI-14 | Karttan detaya geçiş | Bir karta tıkla | `/ilanlar/:id` açılır | ✅ Geçti (2. tur) |
| UI-15 | Klavye erişimi | Tab ile kartlar arasında gez, Enter | Odaklanan kart çerçeveyle belli olur, Enter detayı açar | ✅ Geçti (2. tur) |

### 4.2. Detay sayfası (`/ilanlar/:id`)

| No | Senaryo | Adımlar | Beklenen sonuç | Sonuç |
|---|---|---|---|---|
| UI-16 | Detay bilgilerinin doğruluğu | `/ilanlar/1` aç | Başlık, fiyat (7.250.000 TL), Marmaris/Muğla, 155 m², 3+1, açıklama, yayın tarihi (20 Kasım 2026), ilan sahibi adı Bölüm 2'deki veriyle aynı | ✅ Geçti (2. tur) |
| UI-17 | Galeri | `/ilanlar/2` aç, küçük resimlere tıkla | Büyük görsel değişir; sayaç "2 / 3" gibi güncellenir | ✅ Geçti (2. tur) |
| UI-18 | Tek görselli ilan | `/ilanlar/3` aç | Küçük resim şeridi ve sayaç gösterilmez | ✅ Geçti (2. tur) |
| UI-19 | Geçersiz numara | `/ilanlar/abc` aç | "Geçersiz ilan numarası" ekranı ve "Tüm ilanlara dön" | ✅ Geçti (2. tur) |
| UI-20 | Olmayan ilan | `/ilanlar/999` aç | "İlan bulunamadı" ekranı | ✅ Geçti (2. tur) |
| UI-21 | Onay bekleyen ilan | `/ilanlar/9` aç | "İlan bulunamadı" ekranı (UI-20 ile aynı) | ✅ Geçti (2. tur) |
| UI-22 | Reddedilmiş ilan | `/ilanlar/10` aç | "İlan bulunamadı" ekranı | ✅ Geçti (2. tur) |
| UI-23 | Kişisel veri | `/ilanlar/1` aç | İlan sahibinin yalnızca adı görünür; e-posta vb. görünmez | ✅ Geçti (2. tur) |
| UI-24 | Geri dönüş filtreleri korur | Listede filtre uygula → karta tıkla → "İlanlara dön" | Aynı filtreli listeye dönülür | ✅ Geçti (2. tur; bkz. not) |
| UI-25 | Leyla entegrasyon alanı | `/ilanlar/1` aç | Sağ sütunda "Favori ve iletişim alanı — Leyla tarafından eklenecek" kutusu | ✅ Geçti (2. tur) |

## 5. Mobil uyumluluk testleri

**Yöntem:** Tarayıcı geliştirici araçlarında cihaz görünümü (375 px telefon, 768 px tablet).
**Son çalıştırma:** 8 Aralık 2026. Kübra Chrome telefon görünümünde (375 × 714 ve yatay) test etti. Ayrıca Chrome, telefon ekranı taklidiyle (375 px dokunmatik, 768 px) otomatik olarak açılıp sayfa genişliği, taşan öğe, kart sütunları ve filtre paneli ölçüldü; ekran görüntüleri incelendi. **Sonuç: 6/6 geçti.**

| No | Senaryo | Ekran | Beklenen sonuç | Sonuç |
|---|---|---|---|---|
| MOB-01 | Filtre paneli | 375 px | Panel gizli; "Filtreler" butonu açıp kapatır; aktif filtre sayısı görünür | ✅ Geçti (otomatik ölçüm) |
| MOB-02 | Kart düzeni | 375 px | Kartlar tek sütun; yatay kaydırma yok | ✅ Geçti (otomatik ölçüm: sayfa genişliği 375, taşan öğe yok) |
| MOB-03 | Kart düzeni | 768 px | Kartlar 2 sütun civarı; filtre paneli butonla açılır | ✅ Geçti (Kübra: yatay görünümde 2 sütun; otomatik ölçüm 768 px'te 2 sütun) |
| MOB-04 | Arama ve sıralama | 375 px | Arama kutusu tam genişlik; sıralama alt satırda | ✅ Geçti (otomatik ölçüm ve ekran görüntüsü) |
| MOB-05 | Sayfalama | 375 px | Butonlar taşmaz, gerekirse alt satıra geçer | ✅ Geçti (otomatik ölçüm: taşan buton yok) |
| MOB-06 | Detay sayfası | 375 px | Galeri küçülür; fiyat kartı bilgilerin altına iner; özellikler tek sütun | ✅ Geçti (ekran görüntüsü) |

## 6. Backend API testleri

Backend yazıldı (`backend/src/listings/`) ve üç katmanda test edildi: veritabanısız sorgu testleri (6.1), sahte veritabanıyla rota testleri (6.2) ve gerçek veritabanıyla uçtan uca testler (6.3). Genel kontroller:

| No | Senaryo | Beklenen sonuç | Sonuç |
|---|---|---|---|
| API-01 | Yanıtta gizli alan yok | İlan sahibine ait e-posta, `passwordHash` vb. dönmez | ✅ Geçti (RT, E2E-03, E2E-18) |
| API-02 | Sayfalama veritabanında | Sorgu `skip`/`take` ile yapılır, tüm tablo belleğe çekilmez | ✅ Geçti (RT testleri) |
| API-03 | Hata yanıt biçimi | 400/404 yanıtları `API_CONTRACT.md` ile uyumlu `{ message }` döner | ✅ Geçti (E2E-15, 16, 19–22) |
| API-04 | Frontend–backend bağlantısı | Örnek veri servisi ile gerçek API aynı sorgularda aynı sonucu verir | ✅ Geçti (6.3 parite testi, 22/22); tarayıcı turu Bölüm 4 |
| API-05 | Türkçe harf duyarsızlığı (veritabanı) | `city=istanbul` / `ISTANBUL` / `İSTANBUL` "İstanbul" ilanlarını, `search=VİLLA` / `DENİZ` küçük harfli metni bulur | ✅ Geçti (PGlite üzerinde; gerçek sunucunun yerel ayarı farklıysa tekrar denenmeli) |

### 6.1. Backend sorgu hazırlama testleri (otomatik, veritabanısız)

Veritabanına bağlı olmayan kısım (istek doğrulama, `where`/`orderBy` üretimi, sayfa hesabı, ilan numarası doğrulama, yanıt alan listesi) Listing modeli beklenmeden yazılmış ve test edilmiştir.

**Test dosyası:** `backend/src/listings/listingsQuery.test.js` (BE-01 … BE-31)
**Çalıştırma** (`backend/` klasöründe, önce `npm ci`):

```bash
node --test src/listings/
```

**Son çalıştırma:** 8 Aralık 2026 — **Sonuç: 33/33 geçti** (Yağız'ın modeline göre güncellendi; BE-12b ve BE-32 eklendi: ilan formundaki türler kabul edilir, Decimal fiyat sayıya çevrilir).

Kapsanan başlıklar: varsayılan değerler, boş parametreler, sayı dönüşümü, geçersiz/negatif/ondalıklı/aşırı büyük sayılar, min > max, arama uzunluğu, bilinmeyen enum, tekrarlanan parametre, bilinmeyen sıralama ve sayfa, tanımsız parametrelerin yok sayılması, `status: APPROVED` koşulunun her zaman eklenmesi ve kullanıcı tarafından değiştirilememesi, çoklu filtre, kararlı sıralama, sayfalama sınırları, ilan numarası doğrulama, yanıtta gizli alan bulunmaması.

### 6.2. Backend rota testleri (otomatik, sahte veritabanıyla)

`GET /api/listings` ve `GET /api/listings/:id` rotaları, geçici bir portta başlatılan gerçek bir Express sunucusuna gerçek HTTP istekleri gönderilerek test edilmiştir. Veritabanı yerine, yapılan çağrıları kaydeden sahte bir `prisma` nesnesi kullanılmıştır (rota veritabanı bağlantısını dışarıdan aldığı için mümkündür).

**Test dosyası:** `backend/src/listings/listingsRouter.test.js` (RT-01 … RT-16)
**Son çalıştırma:** 8 Aralık 2026 — **Sonuç: 17/17 geçti** (RT-06b eklendi: fiyat yanıtta sayı olarak döner; 6.1 ile birlikte 50/50).

**Model uyumluluk kontrolü:** Sorgudaki tüm alan adları (`select`, `where`, `orderBy`) Prisma'nın model bilgisiyle (`Prisma.dmmf`) karşılaştırıldı; hepsi Yağız'ın modelinde mevcut. Kontrolün kendisi, modelde olmayan `squareMeters` alanını yakalayarak doğrulandı.

Kapsanan başlıklar: başarılı yanıt biçimi, veritabanına yalnızca `APPROVED` koşuluyla gidilmesi, sayım ile listelemenin aynı koşulu kullanması, `skip`/`take` ile veritabanında sayfalama, yanıtta iç bilgi (`skip`, `take`) bulunmaması, izinli alan listesi, sıralamanın iletilmesi, geçersiz parametrede 400 ve **veritabanına hiç gidilmemesi**, boş sonuç, veritabanı hatasında 500 ve iç ayrıntının sızdırılmaması, detayda 400/404/500.

**Testin testi (mutasyon denemesi):** Kodun bir kopyasında detay sorgusundan `status: "APPROVED"` koşulu bilerek silinmiş, RT-13 testinin bu hatayı yakaladığı (46 geçti, 1 kaldı) doğrulanmıştır. Asıl kod değiştirilmemiştir.

### 6.3. Uçtan uca testler (gerçek veritabanıyla)

**Ortam:** Bu bilgisayarda PostgreSQL ve Docker kurulu olmadığı için, PostgreSQL'in tek paket olarak çalışan sürümü **PGlite** geçici bir klasörde başlatıldı. Ekibin dört migration'ı (`prisma migrate deploy`) bu veritabanına aynen uygulandı. Kübra'nın router'ı, `app.js`'e dokunulmadan ayrı, geçici bir Express sunucusuna takıldı (`createListingsRouter(prisma)`). Repoya hiçbir dosya eklenmedi; test betikleri repo dışında saklanmaktadır.

**Son çalıştırma:** 8 Aralık 2026

**a) API uçtan uca testleri: 22/22 geçti.** Test verisi: 2 kullanıcı, 8 onaylı, 1 bekleyen ve 1 reddedilmiş ilan, her ilanda 2 görsel ve açık adres.

| No | Senaryo | Sonuç |
|---|---|---|
| E2E-01 | Liste yalnız 8 onaylı ilanı döndürür; sayfa 6, toplam 2 sayfa | ✅ |
| E2E-02 | Bekleyen ve reddedilen ilan hiçbir sayfada yok | ✅ |
| E2E-03 | `status`, `userId`, `address`, `updatedAt`, e-posta dönmüyor; `user` yalnız `{id, name}` | ✅ |
| E2E-04 | Decimal fiyat sayı döner (`18500.50` → `18500.5`) | ✅ |
| E2E-05 | Arama başlık/açıklamada, büyük/küçük harf duyarsız | ✅ |
| E2E-06 | Şehir filtresi Türkçe karakterle (`İzmir`) | ✅ |
| E2E-07 | Çoklu filtre (RENT + APARTMENT) | ✅ |
| E2E-08 | Ondalıklı fiyat aralığı | ✅ |
| E2E-09 | Metrekare aralığı (`area`) | ✅ |
| E2E-10 | `price_asc` sıralaması | ✅ |
| E2E-11 | Varsayılan sıralama en yeni | ✅ |
| E2E-12 | Görseller eklenme sırasıyla, yalnız `{id, url}` | ✅ |
| E2E-13 | Sayfa taşması son sayfayı döndürür | ✅ |
| E2E-14 | `status=PENDING` parametresi yok sayılır | ✅ |
| E2E-15 | Geçersiz fiyat → 400 | ✅ |
| E2E-16 | min > max → 400 ve Türkçe mesaj | ✅ |
| E2E-17 | Sonuç yoksa boş liste, 200 | ✅ |
| E2E-18 | Detay: onaylı ilan 200, adres yok, ilan sahibi adı var | ✅ |
| E2E-19 | Detay: bekleyen ilan → 404 (403 değil) | ✅ |
| E2E-20 | Detay: reddedilen ilan → 404 | ✅ |
| E2E-21 | Detay: olmayan ilan → 404 | ✅ |
| E2E-22 | Detay: geçersiz numara → 400 | ✅ |

**b) Parite testi: 22/22 aynı.** Veritabanı `mockListings.js` ile aynı içerikle dolduruldu. 17 liste sorgusu (filtreler, arama, Türkçe büyük harf, sıralamalar, sayfalama, boş sonuç, sayfa taşması) ve 5 detay sorgusu (onaylı, bekleyen, reddedilen, olmayan) hem örnek veri servisine hem gerçek API'ye gönderildi. Dönen ilanlar, sıraları ve sayfa bilgileri birebir aynıdır. Bu nedenle Bölüm 3'teki servis testlerinin sonuçları gerçek backend için de geçerlidir.

**Test sırasında görülen ortam sorunu:** İlk denemede bazı istekler 500 döndü. Neden PGlite'ın tek oturum kullanması ve önceki betiğin hazır sorgu adlarının çakışmasıydı ("prepared statement already exists"). Bu, gerçek PostgreSQL'de görülmeyen bir test ortamı kısıtıdır ve bağlantı adresine `pgbouncer=true` eklenerek giderildi. Olumlu yanı: hata sırasında API iç ayrıntıyı sızdırmadan genel "Sunucu hatası." mesajı döndürdü.

## 7. Görev dosyasındaki test listesiyle eşleştirme

`docs/tasks/kubra.md` Adım 7'de istenen senaryolar ve bu belgedeki karşılıkları:

| Görev dosyasındaki senaryo | Bu belgedeki testler | Durum |
|---|---|---|
| İlanların doğru listelenmesi | LST-01, LST-02, UI-01 | Servis ✅, arayüz ✅ |
| Yayınlanmamış ilanların listede görünmemesi | LST-01, LST-20, UI-21, UI-22 | Servis ✅, arayüz ✅ |
| Anahtar kelime araması | LST-06, UI-03 | Servis ✅, arayüz ✅ |
| Tekli ve çoklu filtreler | LST-09, LST-10, UI-04 | Servis ✅, arayüz ✅ |
| Minimum/maksimum fiyat kontrolü | LST-11, LST-14, UI-05 | Servis ✅, arayüz ✅ |
| Sıralama seçenekleri | LST-03, LST-15, LST-16, UI-09 | Servis ✅, arayüz ✅ |
| Sayfalama | LST-04, LST-05, UI-10, UI-11 | Servis ✅, arayüz ✅ |
| Boş arama sonuçları | LST-07, UI-07 | Servis ✅, arayüz ✅ |
| Geçersiz filtre değerleri | LST-08, LST-12, LST-13, UI-06 | Servis ✅, arayüz ✅ |
| Geçersiz ilan ID'si | LST-18, LST-19, UI-19, UI-20 | Servis ✅, arayüz ✅ |
| İlan detay bilgilerinin doğruluğu | LST-17, UI-16, UI-23 | Servis ✅, arayüz ✅ |
| Mobil ekran uyumluluğu | MOB-01 … MOB-06 | ✅ |

## 8. Bilinen kısıtlar

- **İl/ilçe tam eşleşme ister:** "İst" yazmak İstanbul'u bulmaz. Büyük/küçük harf farkı sorun değildir. Gerçek API geldiğinde açılır listeye çevrilmesi önerilir.
- **Oda sayısı sabit listeden seçilir** (`1+0` … `5+2`). Listede olmayan değerler (ör. `6+2`) filtrelenemez.
- **"Görsel yok" görünümü örnek veriyle test edilemiyor:** Görselsiz tek ilan (ID 10) reddedilmiş olduğu için listede görünmez. Gerçek veride ya da örnek veriye görselsiz onaylı bir ilan eklenerek test edilmelidir.
- **Servis testleri örnek veri üzerindedir.** Gerçek veritabanıyla davranışın aynı olduğu Bölüm 6.3'teki parite testiyle doğrulandı (22/22).
- **Uçtan uca test PGlite üzerindedir.** Ekibin ortak sunucusunda (gerçek PostgreSQL) bağlantı satırları eklendikten sonra kısa bir duman testi (liste, filtre, detay, 404) yapılması önerilir.

## 9. İlgili belgeler

- Görev tanımı: `docs/tasks/kubra.md`
- API sözleşmesi: `docs/architecture/API_CONTRACT.md`
- Risk analizi (DREAD, Risk 5 ve Risk 6): `docs/dir/` altında hazırlanacak
