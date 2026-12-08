# KÜBRA — İLAN LİSTELEME, ARAMA VE DETAY

**Sorumlu:** Kübra  
**Görev:** İlan Listeleme, Arama ve Detay  
**Önerilen branch:** `feature/listing-search`  
**Çalışma alanı:** `backend/` ve `frontend/` içindeki ilan listeleme, arama ve detay modülleri

## 1. Görevin Tanımı

Emlak360 platformunda kullanıcıların yayınlanmış gayrimenkul ilanlarını görüntüleyebilmesini, arayabilmesini, çeşitli kriterlere göre filtreleyebilmesini ve seçtikleri ilanların detaylarını inceleyebilmesini sağlayan sistemi geliştirmek.

Kübra, ilan verilerinin veritabanından doğru şekilde getirilmesinden, arama ve filtreleme işlemlerinin uygulanmasından ve ilan listeleme ile detay ekranlarının geliştirilmesinden sorumludur.

## 2. Yapılacak İşler

### A. İlan listeleme

- [ ] Yayınlanmış ilanları veritabanından getiren API geliştirmek.
- [ ] `GET /api/listings` endpoint'ini oluşturmak.
- [ ] İlanların kartlar hâlinde gösterildiği listeleme sayfasını geliştirmek.
- [ ] İlan kartlarında temel bilgileri göstermek:
  - İlan görseli
  - İlan başlığı
  - Fiyat
  - İl ve ilçe
  - Gayrimenkul türü
  - Satılık/kiralık bilgisi
  - Metrekare
- [ ] İlanları oluşturulma tarihine göre sıralamak.
- [ ] Sayfalama sistemi eklemek.
- [ ] İlan bulunmadığında uygun bilgilendirme göstermek.
- [ ] Yüklenme ve hata durumlarını yönetmek.

### B. İlan arama

- [ ] İlan başlığı ve açıklamasına göre anahtar kelime araması geliştirmek.
- [ ] `GET /api/listings?search=...` sorgusunu desteklemek.
- [ ] Arama sonuçlarını listeleme ekranında göstermek.
- [ ] Boş arama sonuçları için bilgilendirme hazırlamak.
- [ ] Büyük/küçük harf farklılıklarını uygun şekilde ele almak.
- [ ] Arama girdilerini doğrulamak.

### C. İlan filtreleme

- [ ] İl ve ilçeye göre filtreleme.
- [ ] Satılık/kiralık seçimi.
- [ ] Gayrimenkul türüne göre filtreleme.
- [ ] Minimum ve maksimum fiyat filtreleri.
- [ ] Minimum ve maksimum metrekare filtreleri.
- [ ] Oda sayısına göre filtreleme.
- [ ] Birden fazla filtrenin aynı anda kullanılmasını sağlamak.
- [ ] Filtreleri temizleme seçeneği eklemek.
- [ ] Filtre sonuçlarını sayfalama ve sıralama ile uyumlu çalıştırmak.

**Not:** Kullanılabilir filtreler Yağız'ın hazırladığı `Listing` modelindeki alanlara göre kesinleştirilecektir.

### D. İlan sıralama ve sayfalama

- [ ] En yeni ilanlar.
- [ ] En eski ilanlar.
- [ ] Fiyat: düşükten yükseğe.
- [ ] Fiyat: yüksekten düşüğe.
- [ ] Sayfa başına gösterilecek ilan sayısını belirlemek.
- [ ] Önceki ve sonraki sayfa geçişlerini hazırlamak.
- [ ] Filtre veya arama değiştiğinde sayfalama durumunu doğru güncellemek.

### E. İlan detay sayfası

- [ ] `GET /api/listings/:id` endpoint'ini geliştirmek.
- [ ] İlan detay sayfasını oluşturmak.
- [ ] İlan başlığı ve açıklamasını göstermek.
- [ ] Fiyat ve konum bilgilerini göstermek.
- [ ] Gayrimenkul özelliklerini görüntülemek.
- [ ] İlan görselleri için galeri hazırlamak.
- [ ] İlanın yayınlanma tarihini göstermek.
- [ ] İlan sahibinin paylaşılmasına izin verilen temel bilgilerini göstermek.
- [ ] Geçersiz veya bulunamayan ilanlar için uygun hata sayfası hazırlamak.
- [ ] Favorilere ekleme ve iletişim alanları için Leyla'nın geliştireceği bileşenlere yer ayırmak.

### F. Kullanıcı deneyimi

- [ ] Listeleme ve detay sayfalarını mobil uyumlu geliştirmek.
- [ ] Arama ve filtreleme alanlarını anlaşılır tasarlamak.
- [ ] İlan kartlarından detay sayfasına geçiş sağlamak.
- [ ] Filtreleme sırasında kullanıcıya yüklenme durumunu göstermek.
- [ ] Gereksiz API isteklerini azaltmak.
- [ ] İlan görsellerinin uygun şekilde yüklenmesini sağlamak.

## 3. Görev Nasıl Yapılacak?

### Adım 1 — Mevcut projeyi incele

Öncelikle `docs/AI_REHBER.md` dosyasını ve kendi görev dosyanı oku.

Yağız'ın hazırladığı ilan modelini incele. Hangi alanların mevcut olduğunu, ilan durumlarının nasıl tutulduğunu ve görsellerin nasıl ilişkilendirildiğini öğren.

**Yeni bir ilan modeli oluşturma. Mevcut modeli kullan.**

### Adım 2 — Yağız ile veri yapısını netleştir

Listeleme ve detay ekranlarında hangi bilgilerin gösterileceğini Yağız ile belirle.

Özellikle:

- İlanın benzersiz ID değeri
- Başlık ve açıklama
- Fiyat
- Konum
- Gayrimenkul özellikleri
- İlan görselleri
- İlan sahibi
- İlan durumu
- Oluşturulma tarihi

alanlarının API üzerinden nasıl alınacağını kararlaştır.

### Adım 3 — Listeleme API'sini geliştir

`GET /api/listings` endpoint'ini oluştur.

İlanları veritabanından getirirken yalnızca herkese açık olarak yayınlanması gereken kayıtları döndür.

Sayfalama ve sıralamayı mümkün olduğunca veritabanı sorgusu seviyesinde uygula.

API'nin ilan verileriyle birlikte toplam sonuç ve sayfalama bilgilerini de döndürmesini sağla.

### Adım 4 — Arama ve filtreleme sistemini geliştir

Arama ve filtreleri aynı listeleme endpoint'i üzerinden çalıştır.

Önerilen sorgu örneği:

```http
GET /api/listings?search=daire&city=Istanbul&listingType=SALE&minPrice=1000000&maxPrice=5000000&page=1
```

Parametre adlarını ve kullanılacak değerleri Yağız'ın veri modeliyle uyumlu olacak şekilde kesinleştir.

Filtreler bir arada kullanıldığında sonuçların doğru geldiğini test et.

### Adım 5 — Listeleme sayfasını oluştur

Nurşen'in hazırladığı ortak tasarım bileşenlerini kullan.

Sayfada:

- Arama alanı
- Filtreleme paneli
- Sıralama seçeneği
- İlan kartları
- Sayfalama kontrolleri

bulunsun.

İlan kartına tıklandığında kullanıcı ilgili ilan detay sayfasına yönlendirilsin.

### Adım 6 — İlan detay sayfasını geliştir

`GET /api/listings/:id` endpoint'ini oluştur.

İlan detay sayfasında bütün gerekli gayrimenkul bilgilerini ve görselleri göster.

Yalnızca herkese açık olması gereken ilan bilgilerini ve kullanıcı verilerini döndür.

Leyla'nın favori ve iletişim özellikleri için uygun entegrasyon alanlarını hazırla.

**Favorilere ekleme ve iletişim isteği gönderme işlevlerini kendin geliştirme. Bunlar Leyla'nın sorumluluğundadır.**

### Adım 7 — Testleri gerçekleştir

Aşağıdaki senaryoları kontrol et:

- İlanların doğru listelenmesi
- Yayınlanmamış ilanların herkese açık listede görünmemesi
- Anahtar kelime aramasının çalışması
- Tekli ve çoklu filtrelerin çalışması
- Minimum/maksimum fiyat kontrolü
- Sıralama seçeneklerinin doğru sonuç vermesi
- Sayfalama işlemlerinin çalışması
- Boş arama sonuçları
- Geçersiz filtre değerleri
- Geçersiz ilan ID'si
- İlan detay bilgilerinin doğruluğu
- Mobil ekran uyumluluğu

### Adım 8 — DİR risk analizini yap

İlan listeleme ve detay modülü için riskleri değerlendir.

Öncelikli riskler:

**Risk 1 — Arama ve filtreleme işlemlerinde hatalı veri işleme**

Yanlış filtre sonuçları, hatalı sıralama veya eksik ilan gösterimi.

**Risk 2 — İlan detay bilgilerinin yanlış veya eksik gösterilmesi**

Kullanıcının hatalı fiyat, konum veya gayrimenkul bilgileriyle karşılaşması.

Bu riskler için DREAD kriterlerini puanla, gerekçelerini açıkla ve alınan önlemleri `docs/dir/` klasöründe belgele.

### Adım 9 — GitHub'a teslim et

Kendi feature branch'inde çalış.

Kodları test ettikten sonra Pull Request oluştur.

API değişikliklerini ve diğer ekip üyelerinin kullanması gereken bilgileri paylaş.

## 4. Diğer Ekip Üyeleriyle İş Birliği

| Kişi | Birlikte yapılacak çalışma |
|---|---|
| **Zemzem** | Backend API standartları, veri erişimi ve gerektiğinde yetkilendirme |
| **Nurşen** | İlan kartlarının, listeleme ve detay sayfalarının ortak tasarıma uyumu |
| **Yağız** | Listing modeli, ilan görselleri, durum bilgileri ve veri yapısı |
| **Asmin** | Arama, filtreleme, listeleme ve detay sayfası testleri |
| **Leyla** | İlan detayında favorilere ekleme ve iletişim bileşenlerinin entegrasyonu |

### Görev sınırları

Kübra yalnızca ilanların görüntülenmesi, aranması, filtrelenmesi ve detay bilgilerinin sunulmasıyla ilgilenir.

- **Yağız:** İlan oluşturma, düzenleme, silme ve İlanlarım sayfası
- **Nurşen:** Ortak frontend tasarımı ve temel sayfalar
- **Zemzem:** Kullanıcı yönetimi ve oturum altyapısı
- **Asmin:** Yönetici paneli ve genel kalite testleri
- **Leyla:** Favoriler, iletişim ve entegrasyon

## 5. Görevin Kabul Kriterleri

- [ ] Yayınlanmış ilanlar listelenebiliyor.
- [ ] İlan kartları gerekli bilgileri doğru gösteriyor.
- [ ] Anahtar kelime araması çalışıyor.
- [ ] İl, ilçe, fiyat ve gayrimenkul filtreleri çalışıyor.
- [ ] Birden fazla filtre birlikte kullanılabiliyor.
- [ ] Sıralama seçenekleri doğru çalışıyor.
- [ ] Sayfalama sistemi çalışıyor.
- [ ] İlan detay sayfası doğru bilgileri gösteriyor.
- [ ] İlan görselleri görüntülenebiliyor.
- [ ] Yayınlanmamış ilanlar herkese açık sayfalarda gösterilmiyor.
- [ ] Boş sonuçlar ve hatalı istekler doğru yönetiliyor.
- [ ] Listeleme ve detay sayfaları mobil uyumlu.
- [ ] Leyla'nın favori ve iletişim bileşenleri için entegrasyon alanları hazır.
- [ ] Modüle ait testler tamamlandı.
- [ ] DİR risk analizleri hazırlandı.
- [ ] GitHub Pull Request incelemesi tamamlandı.

## 6. Görev Tamamlandığında

Kübra, kendi yapay zekâ asistanıyla birlikte:

1. Listeleme, arama, filtreleme ve detay özelliklerini test eder.
2. Geliştirdiği API endpoint'lerini ve desteklenen sorgu parametrelerini belgeler.
3. Yağız'ın ilan modeliyle uyumluluğu kontrol eder.
4. Leyla'ya favori ve iletişim entegrasyonu için gerekli bilgileri iletir.
5. DİR risk değerlendirmelerini tamamlar.
6. GitHub Issue ve Pull Request bağlantılarını kaydeder.
7. `docs/AI_REHBER.md` dosyasındaki **Yapılan Çalışmalar** bölümüne kendi geliştirme kaydını ekler.
8. Önceki ekip üyelerinin kayıtlarını silmez.
9. Kendi görev dosyasına tamamlanan işlemleri, test sonuçlarını ve varsa bilinen eksikleri ekler.

**Teslim koşulu:** Kullanıcılar yayınlanmış gayrimenkul ilanlarını görüntüleyebilmeli, arayabilmeli, filtreleyebilmeli, sıralayabilmeli ve seçtikleri ilanın detaylarını sorunsuz inceleyebilmelidir.

---

## 7. İlerleme Durumu

**Son güncelleme:** 8 Aralık 2026
**Branch:** `feature/listing-search` (henüz GitHub'a gönderilmedi)
**İlgili Issue:** #12 (LIST-01)

### 8 Aralık 2026 güncellemesi

- develop (Yağız'ın `Listing` modeli PR #15, Asmin'in ilan onayı PR #16, Nurşen'in güncel arayüzü) bu branch'e **çakışmasız** birleştirildi.
- Backend ve ön yüz Yağız'ın modeline uyarlandı: `area`, `user`, `images`, `VILLA`/`OFFICE`, Decimal fiyatın sayıya çevrilmesi, açık adresin gizlenmesi.
- Ön yüz testleri Vitest'e taşındı; ekibin `npm test` komutu **50/50** geçiyor (Nurşen 13 + Kübra 37). Backend testleri **50/50**.
- Sorgu alan adları Prisma model bilgisiyle karşılaştırıldı; tümü uyumlu.
- Ön yüz varsayılan olarak gerçek API'yi kullanıyor (`USE_MOCK_DATA = false`).
- **Başka ekip üyelerinin dosyaları değiştirilmedi.** Sayfaların ve API'nin bağlanması için gereken satırlar `docs/architecture/LISTINGS_API_TASLAK.md` Bölüm 5'te; ekleme dosya sahiplerince yapılacak.
- ~~Gerçek veritabanıyla uçtan uca test yapılamadı.~~ Aynı gün yapıldı: PostgreSQL uyumlu PGlite veritabanına ekibin migration'ları uygulandı; API uçtan uca **22/22**, örnek veri ile gerçek API karşılaştırması (parite) **22/22 aynı** (test belgesi Bölüm 6.3). Ekip dosyalarına dokunulmadı.
- DREAD yeniden puanlandı: Risk 5 **7,2 → 4,0** (Orta, sınırda; kalan kısım ekip kararlarına bağlı), Risk 6 **6,8 → 3,4** (Düşük).
- Ekip rehberine (`AI_REHBER.md` Bölüm 11) geliştirme kaydı eklendi.

### Genel durum

Yağız'ın `Listing` modeli henüz hazır olmadığı için çalışma, **diğer ekip üyelerine bağlı olmayan her şeyin önceden hazırlanması** şeklinde yürütülmüştür. Ön yüz örnek veriyle çalışmaktadır; backend kodu yazılmış ve veritabanı olmadan test edilmiştir. Model geldiğinde yapılacaklar Bölüm 8'de adım adım listelenmiştir.

Bölüm 2'deki onay kutuları, işler gerçek veritabanıyla doğrulanana kadar **bilerek işaretlenmemiştir**. Güncel durum aşağıdaki tablodadır.

| Başlık | Durum | Kanıt |
|---|---|---|
| A. İlan listeleme | Ön yüz hazır, örnek veriyle test edildi; backend rotası yazıldı, modele bağlanmayı bekliyor | LST-01…05, UI-01 ✅, RT-01…11 |
| B. İlan arama | Ön yüz ve backend hazır; Türkçe harf davranışı gerçek veritabanında test edilecek (API-05) | LST-06…08, UI-03 ✅, BE-10, BE-19 |
| C. İlan filtreleme | Ön yüz ve backend hazır; çoklu filtre ve temizleme çalışıyor | LST-09…14, UI-04 ✅, BE-04…13, BE-20…23 |
| D. Sıralama ve sayfalama | Ön yüz ve backend hazır; backend'de kararlı sıralama ve veritabanında sayfalama | LST-15…16, UI-10 ◐, BE-24…28, RT-04 |
| E. İlan detay sayfası | Ön yüz hazır (galeri, özellikler, 400/404 ekranları, Leyla alanı); backend rotası hazır | LST-17…20, RT-12…16; tarayıcı testleri bekliyor |
| F. Kullanıcı deneyimi | Mobil uyumlu CSS, yükleniyor/hata/boş durumları, gereksiz istek azaltma hazır | Mobil testler (MOB) bekliyor |
| Testler | Otomatik: ön yüz **50/50** (Kübra 37), backend **50/50**; uçtan uca **22/22**, parite **22/22**; tarayıcı UI **25/25**, mobil **6/6** | `docs/quality/LISTELEME_TEST_SENARYOLARI.md` |
| DİR analizi | Risk 5 (7,2 Yüksek) ve Risk 6 (6,8 Orta) değerlendirildi; 8 Aralık'ta kalan risk: 4,0 Orta ve 3,4 Düşük (Risk 6 kapatıldı) | `docs/dir/DREAD_LISTELEME_DETAY.md` |
| Yağız ile veri yapısı | Yağız'ın modeline uyarlandı (8 Aralık) | `docs/architecture/LISTINGS_API_TASLAK.md` |

### Eklenen dosyalar

| Dosya | Açıklama |
|---|---|
| `frontend/src/features/listings/mockListings.js` | 10 örnek ilan (8 onaylı, 1 bekleyen, 1 reddedilmiş) |
| `frontend/src/features/listings/listingsService.js` | Veri servisi; `USE_MOCK_DATA` anahtarıyla örnek veri / gerçek backend |
| `frontend/src/features/listings/listingFormat.js` | Türkçe etiketler, TL ve tarih biçimi |
| `frontend/src/features/listings/ListingCard.jsx` | İlan kartı (Nurşen'in `.listing-card` stilleriyle) |
| `frontend/src/features/listings/ListingsPage.jsx` | `/ilanlar` sayfası |
| `frontend/src/features/listings/ListingDetailPage.jsx` | `/ilanlar/:id` sayfası |
| `frontend/src/features/listings/listings.css` | Listeleme ve detay stilleri (`listings-` önekli) |
| `frontend/src/features/listings/*.test.js` | Ön yüz testleri (34) |
| `backend/src/listings/listingsQuery.js` | İstek doğrulama (Zod) ve Prisma sorgu hazırlama |
| `backend/src/listings/listingsRouter.js` | `GET /api/listings`, `GET /api/listings/:id` |
| `backend/src/listings/*.test.js` | Backend testleri (47) |
| `docs/architecture/LISTINGS_API_TASLAK.md` | Listing modeli ve API sözleşmesi önerisi |
| `docs/quality/LISTELEME_TEST_SENARYOLARI.md` | Test senaryoları ve sonuçları |
| `docs/dir/DREAD_LISTELEME_DETAY.md` | DREAD risk analizi |

**Başka ekip üyelerinin dosyalarında değişiklik yapılmamıştır** (`App.jsx`, `App.css`, `app.js`, `schema.prisma`, `package.json` dosyaları değiştirilmedi).

### Testleri çalıştırma

```bash
cd frontend && npm test
cd backend && npm ci && node --test src/listings/
```

### Bilinen eksikler

- Gerçek veriyle davranış PGlite üzerinde doğrulandı; ekip sunucusunda (gerçek PostgreSQL) kısa bir duman testi önerilir.
- ~~Sayfalar `App.jsx` rotalarına bağlanmadı.~~ 8 Aralık'ta `App.jsx` ve `app.js`'e bağlandı; Nurşen ve Zemzem'e bilgi verilecek.
- ~~Detay sayfası ve mobil görünüm tarayıcıda test edilmedi.~~ 8 Aralık'ta test edildi: UI 25/25, MOB 6/6 geçti.
- İl/ilçe filtresi tam eşleşme ister; oda sayısı sabit listeden seçilir.
- ~~Test dosyalarının Vitest'e çevrilmesi~~ (8 Aralık 2026'da yapıldı).

---

## 8. Ekip Arkadaşlarına Bağlı Adımlar (Entegrasyon Kontrol Listesi)

Her ekip üyesinin çalışması geldiğinde aşağıdaki adımlar **sırasıyla** uygulanır. Hepsi önceden hazırlandığı için adımlar kısadır.

### 8.1. Nurşen'in güncel çalışması develop'a katılınca

Nurşen'in son çalışması (`feature/frontend-pages`, 21 Kasım 2026) `App.jsx`'i yeniden düzenliyor, Vitest test aracını ve Vite proxy ayarını ekliyor.

- [x] GitHub'daki son durumu indir ve develop'u kendi branch'ine birleştir (`git fetch`, `git merge origin/develop`). Kendi dosyalarımız Nurşen'in dosyalarına dokunmadığı için çakışma beklenmez.
- [x] `frontend/` içinde `npm ci` çalıştır (Vitest ve test kütüphaneleri gelir).
- [x] Ön yüz test dosyalarını Vitest'e çevir: `node:test` yerine `vitest` içe aktarılır. `npm test` ile hepsinin geçtiğini doğrula.
- [x] `vite.config.js` içinde `/api` → `http://localhost:5000` proxy ayarının olduğunu kontrol et (gerçek backend bağlantısı için gerekli).
- [x] Nurşen'e haber vererek `App.jsx`'e iki import ve iki rota ekle: `/ilanlar` → `ListingsPage`, `/ilanlar/:id` → `ListingDetailPage`. (8 Aralık)
- [x] Tarayıcıda kalan testleri yap (UI-02, 05–11, 14–25; MOB-01…06) ve test belgesine işle. (8 Aralık, hepsi geçti)

### 8.2. Yağız'ın `Listing` modeli gelince

- [x] Modeli `docs/architecture/LISTINGS_API_TASLAK.md` ile karşılaştır. Alan adları farklıysa şu yerleri güncelle:
  - Backend: `backend/src/listings/listingsQuery.js` (`PUBLIC_LISTING_SELECT`, `buildListingsWhere`, `ORDER_BY`)
  - Ön yüz: `listingFormat.js`, `ListingCard.jsx`, `ListingDetailPage.jsx`, `mockListings.js`
  - İlgili testler
- [x] `backend/` içinde Yağız'ın migration'ını uygula (8 Aralık: geçici PGlite veritabanına `prisma migrate deploy` ile uygulandı).
- [x] Test verisi ekle: onaylı ilanlar ve en az bir `PENDING`, bir `REJECTED` ilan (8 Aralık: betikle eklendi, gizlilik testleri E2E-02, 19, 20 geçti).
- [ ] Sözleşme kesinleşince `LISTINGS_API_TASLAK.md` içeriğini Pull Request ile `API_CONTRACT.md`'ye ekle, taslağı kaldır.

### 8.3. Zemzem ile: rotaları `app.js`'e bağlama

- [x] Zemzem'e haber vererek `backend/src/app.js`'e iki satır ekle (8 Aralık):
  ```js
  const { createListingsRouter } = require("./listings/listingsRouter");
  app.use("/api/listings", createListingsRouter(prisma));
  ```
- [ ] `npm run dev` ile sunucuyu başlatıp `GET http://localhost:5000/api/listings` isteğinin yanıt verdiğini kontrol et.

### 8.4. Backend gerçek veritabanıyla çalışınca

- [x] `frontend/src/features/listings/listingsService.js` içinde `USE_MOCK_DATA = false` yap.
- [x] Test belgesi Bölüm 6'daki API testlerini (API-01…05) ve LST senaryolarını gerçek API üzerinden tekrarla; özellikle Türkçe harf aramasını (API-05) kontrol et. (8 Aralık, PGlite: E2E 22/22, parite 22/22)
- [x] Bölüm 4'teki arayüz testlerini gerçek veriyle tekrarla. (8 Aralık, 2. tur)
- [x] DREAD analizindeki iki riski, uygulanan backend önlemlerine göre yeniden puanla.

### 8.5. Leyla'ya iletilecekler

- [ ] Detay sayfasında favori ve iletişim bileşenleri için ayrılan alan: `ListingDetailPage.jsx` içinde `data-integration-slot="favorite-contact"` (açıklama yorumu kodda).
- [ ] Kullanılabilecek bilgiler: `listing.id` (ilan), `listing.user.id` (ilan sahibi).

### 8.6. Teslim

- [ ] Kendi branch'ini GitHub'a gönder (push).
- [ ] Pull Request aç: yapılan değişiklikler, ilgili Issue (#12), test sonuçları, diğer ekip üyelerini etkileyen noktalar.
- [x] `docs/AI_REHBER.md` Bölüm 11'e, önceki kayıtları silmeden kendi geliştirme kaydını ekle.
- [ ] Bölüm 2 ve 5'teki onay kutularını, doğrulanan işlere göre işaretle.
