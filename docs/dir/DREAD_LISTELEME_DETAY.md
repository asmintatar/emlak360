# DİR / DREAD Risk Analizi — İlan Listeleme, Arama ve Detay

| | |
|---|---|
| **Modül** | İlan Listeleme, Arama ve Detay (Görev 4) |
| **Sorumlu** | Kübra |
| **İlgili Issue** | #12 (LIST-01) |
| **Değerlendirme tarihi** | 24 Kasım 2026 |
| **Değerlendirilen sürüm** | `feature/listing-search` (ilk değerlendirme `76c4d2f`; 8 Aralık 2026'da develop birleştirildikten sonra güncellendi) |
| **Yöntem** | `docs/AI_REHBER.md` Bölüm 9 (DREAD, 0–10 puan, ortalama = DİR skoru) |

Bu belge, `docs/AI_REHBER.md` Bölüm 9.4'teki **Risk 5** ve **Risk 6**'yı değerlendirir. (`docs/tasks/kubra.md` içinde bu riskler "Risk 1" ve "Risk 2" olarak geçer.)

## Özet

| No | Risk | D | R | E | A | D | DİR skoru | Seviye | Kalan risk (8 Ara) | Durum |
|---|---|---:|---:|---:|---:|---:|---:|---|---|---|
| 5 | Arama ve filtreleme işlemlerinde hatalı veri işleme | 6 | 8 | 7 | 8 | 7 | **7,2** | Yüksek | **4,0 — Orta** (sınırda) | Azaltıldı — önlemler gerçek veritabanıyla doğrulandı; kalan kısım ekip kararlarına bağlı (serbest metin türler, il/ilçe tam eşleşme) |
| 6 | İlan detay bilgilerinin eksik veya hatalı gösterilmesi | 7 | 7 | 6 | 6 | 8 | **6,8** | Orta | **3,4 — Düşük** | **Kapatıldı** (8 Ara) — önlemler gerçek veritabanıyla ve detay sayfası tarayıcı testleriyle (UI-16…25, MOB-06) doğrulandı |

**Puanlama yaklaşımı:** Puanlar riskin **önlem alınmamış hâli** için verilmiştir (doğal risk). Alınan önlemlerin etkisi her riskin sonundaki "Kalan risk" bölümünde ayrıca değerlendirilmiştir. Eşikler rehberdeki proje içi ölçeğe göredir (0–3,9 Düşük, 4–6,9 Orta, 7–10 Yüksek).

---

## Risk 5 — Arama ve filtreleme işlemlerinde hatalı veri işleme

### Açıklama

Kullanıcının arama ve filtre girdilerinin yanlış işlenmesi sonucu:

- Kriterlere uyan ilanların listede görünmemesi veya uymayanların görünmesi (ör. fiyat aralığı dışında ilan),
- Sıralamanın hatalı olması,
- **Yayınlanmamış (PENDING / REJECTED) ilanların herkese açık listede görünmesi**: denetlenmemiş, sahte olabilecek ilanların kullanıcıya ulaşması (bkz. Risk 4),
- Geçersiz girdilerin (harf içeren fiyat, negatif değer, min > max, çok uzun arama metni) sayfayı bozması veya anlamsız sonuç üretmesi,
- Türkçe karakter ve büyük/küçük harf farkları (İ/i, I/ı) yüzünden aramanın sonuç vermemesi,
- Sayfalama ile filtrelerin uyumsuz çalışması (ör. filtre daralınca boş bir sayfada kalmak).

### Puanlar ve gerekçeleri

| Kriter | Puan | Gerekçe |
|---|---:|---|
| **D** — Damage Potential | 6 | Doğrudan para veya veri kaybı oluşturmaz; ancak kullanıcıyı yanıltır, ilan sahiplerinin ilanlarını görünmez kılar. En kötü durum, onaylanmamış/reddedilmiş ilanların yayına sızmasıdır; bu, yönetici denetimini (Asmin) boşa çıkarır ve sahte ilan riskini artırır. Bu nedenle orta-üst düzeyde puanlanmıştır. |
| **R** — Reproducibility | 8 | Filtreleme mantığındaki bir hata deterministiktir: aynı URL ve aynı veriyle her seferinde aynı yanlış sonucu verir. Hata yalnızca belirli veri kombinasyonlarında ortaya çıkabileceği için 10 verilmemiştir. |
| **E** — Exploitability | 7 | Tetiklemek için araç veya bilgi gerekmez: filtreler URL'de açıkça durduğu için herkes adres çubuğunda değeri değiştirebilir (ör. `?minPrice=abc`, `?page=99`). Ancak bu girdilerin gerçek bir zarara dönüşmesi için kodda doğrulama eksikliği bulunması gerekir. |
| **A** — Affected Users | 8 | İlan listeleme, sitenin ana işlevidir; ziyaretçilerin neredeyse tamamı bu sayfayı kullanır. Hatalı bir filtre tüm kullanıcıları, gizli ilan sızıntısı da ilan sahiplerini etkiler. |
| **D** — Discoverability | 7 | Yanlış sonuçlar kullanıcılar tarafından görece kolay fark edilir; parametrelerin URL'de görünmesi deneme yapmayı kolaylaştırır. Ancak "eksik ilan" türü hatalar (görünmesi gereken ilanın görünmemesi) kullanıcı tarafından fark edilmeyebilir. |
| **DİR skoru** | **7,2** | (6 + 8 + 7 + 8 + 7) / 5 = 36 / 5 = **7,2 → Yüksek** |

### Alınan önlemler (frontend ve örnek veri katmanı)

| Önlem | Nerede | Doğrulayan test |
|---|---|---|
| Yalnızca `status === 'APPROVED'` ilanlar listelenir; filtrelerden **önce** uygulanır | `listingsService.js` | LST-01 |
| Fiyat ve metrekare girdileri doğrulanır: sayı olmayan veya negatif değer → 400 | `listingsService.js` (`toNumber`) | LST-12, LST-13 |
| Minimum > maksimum kontrolü (fiyat ve m²) → 400 | `listingsService.js` (`checkRange`) | LST-14 |
| Arama metni en fazla 100 karakter → 400 | `listingsService.js`, arama kutusunda `maxLength` | LST-08 |
| Türkçe uyumlu büyük/küçük harf duyarsız karşılaştırma (`toLocaleLowerCase('tr-TR')`) | `listingsService.js` (`normalize`) | LST-06, LST-09 |
| Sıralama yalnızca izinli değerlerden biri olabilir; bilinmeyen değer → varsayılan "en yeni" (beyaz liste) | `listingsService.js` (`SORTERS`) | LST-03, LST-15, LST-16 |
| Geçersiz/aşırı sayfa numarası geçerli aralığa çekilir | `listingsService.js` | LST-05 |
| Sayfa boyutu kullanıcıdan alınmaz, sabittir (`PAGE_SIZE = 6`); çok büyük yanıt istenemez | `listingsService.js` | LST-02 |
| Formda min > max anında uyarılır, istek gönderilmez (hızlı geri bildirim; servis kontrolü yedek katmandır) | `ListingsPage.jsx` (`FilterPanel`) | UI-05 ⏳ |
| Filtre, arama veya sıralama değişince sayfa 1'e dönülür | `ListingsPage.jsx` (`updateParams`) | UI-11 ⏳ |
| Hızlı art arda filtre değişiminde eski yanıtın yenisinin üzerine yazılması engellenir | `ListingsPage.jsx` (`ignore` bayrağı) | Kod incelemesi |
| Hatalı girdi, boş sonuç ve yükleniyor durumları için ayrı ekranlar | `ListingsPage.jsx` | UI-02, UI-06, UI-07 ⏳ |
| Otomatik regresyon testleri: `node --test src/features/listings/` | `listingsService.test.js` | LST-01 … LST-22 (22/22 geçti) |

### Önerilen önlemler (backend yazılırken)

| Önlem | Neden |
|---|---|
| Sorgu parametrelerinin **Zod** ile doğrulanması (projenin ortak doğrulama aracı) | Frontend doğrulaması atlanabilir; asıl güvenlik sınırı sunucudur. |
| `status: 'APPROVED'` koşulunun **Prisma sorgusunun `where` kısmında** uygulanması | Gizli ilanlar veritabanından hiç çekilmez; sonradan filtrelemeyi unutma riski kalmaz. |
| Sayfalamanın veritabanında `skip` / `take` ile yapılması, sayfa boyutunun sunucuda sabit tutulması | Tüm tabloyu belleğe çekmek performans ve kötüye kullanım riski oluşturur (API-02). |
| Sıralama alanının beyaz listeyle Prisma `orderBy`'a çevrilmesi | Kullanıcı girdisinin doğrudan sorguya gitmesi engellenir. |
| Ham SQL yerine Prisma sorgu oluşturucunun kullanılması | Prisma parametreli sorgu üretir; SQL enjeksiyonu riskini azaltır. |
| LST-01 … LST-20 senaryolarının API üzerinden tekrar çalıştırılması | Örnek veride doğrulanan davranışın gerçek veride de aynı olduğu kanıtlanmalıdır. |
| İl/ilçe için açılır liste veya kısmi eşleşme kararı | Şu an tam eşleşme gerekiyor; "İst" yazan kullanıcı sonuç alamıyor (bilinen kısıt). |

### Kalan risk

Frontend önlemleri sayesinde **E** (geçersiz girdiler artık reddediliyor) ve **D-Discoverability** (hatalar açık mesajla gösteriliyor, sessiz yanlış sonuç azaldı) düşmüştür. Ancak backend henüz yazılmadığı için asıl güvenlik sınırı (sunucu tarafı doğrulama ve `APPROVED` filtresi) **mevcut değildir**. Risk bu nedenle **açık** tutulmaktadır. Backend önlemleri uygulanıp API testleri geçtikten sonra yeniden puanlanacaktır.

---

## Risk 6 — İlan detay bilgilerinin eksik veya hatalı gösterilmesi

### Açıklama

İlan detay sayfasında:

- Fiyatın yanlış biçimde gösterilmesi (ör. kiralık ilanda "/ay" eksik olunca 28.000 TL'lik kiranın satış fiyatı sanılması, basamak ayırıcı hatası),
- Konum, metrekare, oda sayısı veya ilan tipinin hatalı ya da boş görünmesi,
- Görsellerin yüklenmemesi veya galeri hatası,
- **İlan sahibinin paylaşılmaması gereken kişisel bilgilerinin (e-posta vb.) gösterilmesi**,
- **Yayınlanmamış bir ilana ilan numarası tahmin edilerek erişilmesi** (numaralar sıralı: `/ilanlar/9`, `/ilanlar/10` ...),
- Geçersiz veya olmayan ilan numarasında sayfanın bozulması.

### Puanlar ve gerekçeleri

| Kriter | Puan | Gerekçe |
|---|---:|---|
| **D** — Damage Potential | 7 | Fiyat ve konum, kullanıcının kararını doğrudan etkiler: yanlış bilgiyle ilan sahibiyle görüşmeye gidebilir, yanlış fiyat üzerinden pazarlık yapabilir. İlan sahibinin kişisel verisinin açığa çıkması gizlilik (KVKK) sorunudur. Bu iki etki nedeniyle Risk 5'ten bir puan yüksek verilmiştir. |
| **R** — Reproducibility | 7 | Biçimlendirme hataları aynı veriyle her seferinde tekrar eder. Ancak bir kısmı yalnızca belirli verilerde görülür (ör. oda sayısı boş olan arsa ilanları, görselsiz ilanlar), bu yüzden 8 yerine 7 verilmiştir. |
| **E** — Exploitability | 6 | İlan numaraları sıralı olduğu için gizli ilanlara erişim denemesi adres çubuğundan, araçsız yapılabilir. Buna karşılık biçimlendirme hataları kullanıcı tarafından "istismar edilen" değil, kendiliğinden ortaya çıkan hatalardır. Bu karışık durum orta puanla yansıtılmıştır. |
| **A** — Affected Users | 6 | Hata genellikle belirli ilanları ve o ilanlara bakan kullanıcıları etkiler; Risk 5'teki gibi tüm listeyi değil. Kişisel veri sızıntısı ise her ilan sahibini etkileyebileceği için düşük de verilmemiştir. |
| **D** — Discoverability | 8 | Detay sayfası tamamen görünürdür: yanlış fiyat veya eksik bilgi ilk bakışta fark edilir; sıralı ilan numaraları da kolayca tahmin edilir. |
| **DİR skoru** | **6,8** | (7 + 7 + 6 + 6 + 8) / 5 = 34 / 5 = **6,8 → Orta** (yüksek seviyeye yakın) |

### Alınan önlemler (frontend ve örnek veri katmanı)

| Önlem | Nerede | Doğrulayan test |
|---|---|---|
| Fiyat, tarih ve etiketler **tek bir yardımcı dosyadan** biçimlendirilir (liste ve detay aynı kodu kullanır, tutarsızlık oluşmaz) | `listingFormat.js` | LST-21, LST-22 |
| Kiralık ilanlarda fiyatın sonuna "/ ay" eklenir | `listingFormat.js` (`formatPrice`) | LST-22 |
| Bilinmeyen bir enum değeri boş bırakılmaz, ham hâliyle gösterilir (hata gizlenmez) | `listingFormat.js` (`labelOf`) | Kod incelemesi |
| Eksik alanlar için açık metin: "Belirtilmemiş", "Açıklama eklenmemiş", "Görsel eklenmemiş" | `ListingDetailPage.jsx` | UI-18 ⏳ |
| Onaylanmamış ilan, hiç olmayan ilanla **aynı** 404 yanıtını alır (gizli ilanın varlığı sızdırılmaz) | `listingsService.js` (`fetchListingById`) | LST-20, UI-21, UI-22 ⏳ |
| Geçersiz numara (400) ve bulunamayan ilan (404) için ayrı, anlaşılır hata ekranları | `listingsService.js`, `ListingDetailPage.jsx` | LST-18, LST-19, UI-19, UI-20 ⏳ |
| İlan sahibinin yalnızca adı gösterilir | `ListingDetailPage.jsx` | UI-23 ⏳ |
| İlan açıklaması düz metin olarak gösterilir; HTML olarak yorumlanmaz (React metni otomatik kaçışlar, `dangerouslySetInnerHTML` kullanılmaz). Açıklamaya yazılan zararlı kod çalışmaz (XSS) | `ListingDetailPage.jsx` | Kod incelemesi |
| Detay bilgilerinin test verisiyle karşılaştırılması | Test belgesi | UI-16 ⏳ |

### Önerilen önlemler (backend yazılırken)

| Önlem | Neden |
|---|---|
| `GET /api/listings/:id` yanıtında Prisma `select` ile **yalnızca izinli alanların** seçilmesi; ilan sahibi için yalnızca `id` ve `name` | Kişisel verinin yanlışlıkla API'den dönmesi engellenir (API-01). Arayüzde göstermemek yeterli değildir; veri ağ yanıtında görünür. |
| İlan numarasının Zod ile doğrulanması (pozitif tam sayı) | Geçersiz girdinin veritabanına ulaşmadan reddedilmesi. |
| `APPROVED` olmayan ilanlar için 403 değil **404** dönülmesi | Numara tahmin edenlere gizli ilanın var olduğu bilgisi verilmez. |
| Fiyatın `Int` (TL) olarak saklanması ve ilan oluştururken doğrulanması (Yağız ile) | Veri kaynağındaki hata, gösterimde düzeltilemez. |
| Görsel adreslerinin ilan oluştururken doğrulanması (Yağız ile) | Bozuk görsel adreslerinin galeriyi bozmasının önlenmesi. |

### Kalan risk ve bilinen kısıtlar

- Frontend önlemleriyle **D-Damage** ve **R** düşmüştür (ortak biçimlendirme, tutarlı hata ekranları). Ancak kişisel veri ve gizli ilan korumasının asıl yeri backend olduğu için risk **açık** tutulmaktadır.
- **Tarih ve saat dilimi:** `createdAt` UTC olarak saklanır, tarayıcının yerel saatine göre gösterilir. Gece yarısına yakın oluşturulan bir ilanın tarihi, farklı saat dilimindeki kullanıcıda bir gün farklı görünebilir. Türkiye içindeki kullanım için etkisi düşüktür.
- **Görselsiz ilan görünümü** örnek veriyle test edilemiyor (görselsiz tek ilan reddedilmiş durumda). Gerçek veride doğrulanacaktır.

---

## 8 Aralık 2026 güncellemesi

Yağız'ın `Listing` modeli develop'a katıldı ve listeleme API'si bu modele uyarlandı. "Önerilen önlemler (backend)" tablolarındaki şu maddeler **kodlandı ve otomatik testlerle doğrulandı** (gerçek veritabanıyla henüz çalıştırılmadı):

| Önlem | Kanıt |
|---|---|
| Sorgu parametrelerinin Zod ile doğrulanması | BE-01…16 |
| `status: 'APPROVED'` koşulunun Prisma `where` içinde zorunlu olması | BE-17, BE-18, RT-02, RT-13 |
| Veritabanında sayfalama (`skip`/`take`), sunucuda sabit sayfa boyutu | RT-04, BE-16 |
| Sıralamanın beyaz listeyle `orderBy`'a çevrilmesi | BE-14, BE-24, RT-07 |
| Yanıtta yalnızca izinli alanlar (`select`); ilan sahibinden yalnızca `id` ve `name`; açık adres dönmez | BE-31, RT-06 |
| Onaysız ilanda 404 | RT-15 |
| İlan numarasının doğrulanması | BE-29, BE-30, RT-14 |

**Model kaynaklı yeni gözlemler (Risk 5 ile ilişkili):**
- `price` alanı `Decimal` olduğu için JSON'da metin olarak döner. Dönüştürülmeseydi ön yüzde fiyat yerine "Fiyat belirtilmemiş" görünecekti (Risk 6). API fiyatı sayıya çevirir (BE-32, RT-06b); ön yüz de metin fiyatı işleyebilir (LST-23).
- `propertyType` ve `listingType` modelde serbest metindir. Form dışı bir değerle kaydedilen ilan filtrelerle bulunamaz (Risk 5: eksik ilan gösterimi). Değerlerin sınırlandırılması Yağız'a önerildi.

## 8 Aralık 2026 — Uçtan uca doğrulama ve yeniden puanlama

API, ekibin migration'ları uygulanmış PostgreSQL uyumlu bir veritabanıyla (PGlite) uçtan uca test edildi (`LISTELEME_TEST_SENARYOLARI.md` Bölüm 6.3):

| Önlem | Gerçek veritabanı kanıtı |
|---|---|
| Yalnız onaylı ilanların listelenmesi; `status` parametresinin yok sayılması | E2E-01, E2E-02, E2E-14 |
| Onaysız/reddedilmiş ilanda 404 (403 değil) | E2E-19, E2E-20 |
| Geçersiz girdinin 400 ile reddedilmesi | E2E-15, E2E-16, E2E-22 |
| Gizli alanların (adres, e-posta, `userId`, `status`) dönmemesi | E2E-03, E2E-18 |
| Decimal fiyatın doğru sayıya çevrilmesi | E2E-04 |
| Türkçe büyük/küçük harf duyarsız arama ve filtre | E2E-05, E2E-06, API-05 |
| Veritabanı hatasında iç ayrıntı sızdırılmaması | Test sırasında oluşan gerçek 500 hatasında yalnız "Sunucu hatası." döndü |
| Örnek veriyle yapılan testlerin gerçek veriye geçerliliği | Parite testi: 22 sorguda örnek veri ve gerçek API birebir aynı |

Puanlar, önlemler uygulandıktan sonra **kalan risk** için yeniden verilmiştir. Doğal risk puanları (yukarıdaki tablolar) değiştirilmemiştir.

**Risk 5: kalan risk**

| Kriter | Önce | Sonra | Gerekçe |
|---|---:|---:|---|
| D — Damage | 6 | 4 | En ağır sonuç olan onaysız ilan sızıntısı veritabanı sorgusunda zorunlu koşulla engellendi. Kalan zarar, bazı ilanların filtrede görünmemesidir. |
| R — Reproducibility | 8 | 4 | Filtre mantığı 33 + 17 + 22 otomatik testle korunuyor. Kalan hata yalnız form dışı türle kaydedilmiş ilanlarda tekrar eder. |
| E — Exploitability | 7 | 3 | URL ile yapılan bozuk/aşırı/tekrarlı girdiler sunucuda reddediliyor (400); `status` parametresi yok sayılıyor. |
| A — Affected Users | 8 | 4 | Kalan sorun tüm listeyi değil, yalnız serbest metin türle kaydedilmiş ilanları ve "İst" gibi kısmi il arayanları etkiler. |
| D — Discoverability | 7 | 5 | "Eksik ilan" türü hata kullanıcı tarafından fark edilmeyebilir; bu nedenle fazla düşürülmedi. |
| **Skor** | **7,2** | **4,0** | (4 + 4 + 3 + 4 + 5) / 5 = 20 / 5 = **4,0 → Orta (sınırda)** |

Orta seviyede kalmasının nedeni Kübra'nın kodunda değil, ekip kararlarında: `propertyType`/`listingType` alanlarının sınırlandırılması (Yağız'a önerildi) ve il/ilçe için açılır liste kararı. Bu iki konu çözülürse skor Düşük seviyeye iner.

**Risk 6: kalan risk**

| Kriter | Önce | Sonra | Gerekçe |
|---|---:|---:|---|
| D — Damage | 7 | 4 | Kişisel veri (e-posta, açık adres) yanıta hiç girmiyor; fiyat dönüşümü doğrulandı. Kalan zarar, ilan sahibinin yanlış girdiği bilginin gösterilmesidir. |
| R — Reproducibility | 7 | 3 | Ortak biçimlendirme fonksiyonları ve detay testleri (LST-17…25, E2E-18…22) ile korunuyor. |
| E — Exploitability | 6 | 2 | Numara tahminiyle gizli ilana erişim 404 ile engellendi; "var ama gizli" bilgisi de sızmıyor. |
| A — Affected Users | 6 | 3 | Kalan sorunlar (saat dilimi, kaynak veri hatası) tek tek ilanları etkiler. |
| D — Discoverability | 8 | 5 | Detay sayfası herkese açık olduğundan hatalar hâlâ kolay fark edilir. |
| **Skor** | **6,8** | **3,4** | (4 + 3 + 2 + 3 + 5) / 5 = 17 / 5 = **3,4 → Düşük** |

Detay sayfasının tarayıcı turu (UI-16…25) ve mobil testi (MOB-06) 8 Aralık 2026'da geçti; **Risk 6 kapatıldı.** Kalan kısıtlar (saat dilimi, kaynak veri doğruluğu) izlenmeye devam eder.

## Takip

| Ne zaman | Yapılacak |
|---|---|
| ~~Backend yazıldığında~~ | ✅ 8 Aralık 2026: önlemler uygulandı, uçtan uca test edildi, iki risk yeniden puanlandı |
| ~~Detay sayfası tarayıcı turu bittiğinde~~ | ✅ 8 Aralık 2026: Risk 6 kapatıldı |
| Yağız tür alanlarını sınırlandırdığında / il-ilçe kararı verildiğinde | Risk 5'in yeniden puanlanması (Düşük beklenir) |
| Ekip sunucusunda (gerçek PostgreSQL) bağlantı satırları eklendiğinde | Kısa duman testi |
| Her değerlendirmede | Bu belgedeki tarih, sürüm ve durum sütunlarının güncellenmesi |

## İlgili belgeler

- Test senaryoları: `docs/quality/LISTELEME_TEST_SENARYOLARI.md`
- Görev tanımı: `docs/tasks/kubra.md`
- Ortak rehber, DREAD yöntemi: `docs/AI_REHBER.md` Bölüm 9
- API sözleşmesi: `docs/architecture/API_CONTRACT.md`
