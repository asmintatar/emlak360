# Genel İlan Listeleme ve Detay API'si

| | |
|---|---|
| **Durum** | Kod hazır, test edildi ve `app.js`/`App.jsx`'e bağlandı (8 Aralık 2026, bkz. Bölüm 5) |
| **Hazırlayan** | Kübra (İlan Listeleme, Arama ve Detay) |
| **Veri modeli** | Yağız'ın `Listing` ve `ListingImage` modelleri (`backend/prisma/schema.prisma`) |
| **Kod** | `backend/src/listings/listingsQuery.js`, `backend/src/listings/listingsRouter.js` |
| **İlgili Issue** | #12 (LIST-01) |
| **Son güncelleme** | 8 Aralık 2026 |

## Tarihçe

24 Kasım 2026'da bu belge, `Listing` modeli için bir **öneri taslağı** olarak hazırlanmıştı. Yağız'ın modeli develop'a katıldıktan sonra (PR #15) listeleme API'si **onun modeline uyarlandı**. Öneriden farklı olan noktalar ve uyarlama:

| Konu | 24 Kasım önerisi | Yağız'ın modeli (esas alınan) | Uyarlama |
|---|---|---|---|
| Metrekare | `squareMeters Int` | `area Float` | API `area` döndürür; filtrelerde ondalıklı değer kabul edilir |
| İlan sahibi | `owner` | `user` | API `user: { id, name }` döndürür |
| Görseller | `imageUrls String[]` | `images ListingImage[]` | API `images: [{ id, url }]` döndürür (eklenme sırasıyla) |
| Gayrimenkul türü | `HOUSE`, `COMMERCIAL` | `VILLA`, `OFFICE` (ilan formundaki değerler) | Filtre ve etiketler `APARTMENT`, `VILLA`, `LAND`, `OFFICE` |
| Fiyat | `Int` | `Decimal(15,2)` (JSON'da metin olarak döner) | API fiyatı **sayıya çevirerek** döndürür |
| Açık adres | yok | `address String?` | Listeleme ve detay yanıtında **döndürülmez** (veri minimizasyonu; bkz. Bölüm 6) |

Ekipte tek bir terim seti olması için modelin adları esas alınmıştır.

---

## 1. `GET /api/listings`: İlan listeleme, arama ve filtreleme

**Yetki:** Herkes (giriş gerekmez)
**Kural:** Yalnızca `status = APPROVED` ilanlar döner. Kullanıcı bu koşulu değiştiremez.

### Sorgu parametreleri

Hepsi isteğe bağlıdır ve birlikte kullanılabilir.

| Parametre | Tür | Kural | Örnek |
|---|---|---|---|
| `search` | metin | En fazla 100 karakter; başlık **veya** açıklamada, büyük/küçük harf duyarsız | `search=deniz` |
| `city` | metin | Tam eşleşme, büyük/küçük harf duyarsız | `city=İzmir` |
| `district` | metin | Tam eşleşme, büyük/küçük harf duyarsız | `district=Konak` |
| `listingType` | değer | `SALE` veya `RENT` | `listingType=RENT` |
| `propertyType` | değer | `APARTMENT`, `VILLA`, `LAND`, `OFFICE` | `propertyType=VILLA` |
| `roomCount` | metin | Tam eşleşme | `roomCount=3+1` |
| `minPrice`, `maxPrice` | sayı | 0 veya daha büyük, ondalıklı olabilir, en fazla 9.999.999.999.999,99; `minPrice ≤ maxPrice` | `minPrice=1000000` |
| `minArea`, `maxArea` | sayı | 0 veya daha büyük, ondalıklı olabilir; `minArea ≤ maxArea` (`area` alanına uygulanır) | `maxArea=200` |
| `sort` | değer | `newest` (varsayılan), `oldest`, `price_asc`, `price_desc`; bilinmeyen değer `newest` kabul edilir | `sort=price_asc` |
| `page` | tam sayı | 1 veya daha büyük; geçersiz değer 1 kabul edilir; son sayfadan büyükse son sayfa döner | `page=2` |

Sayfa boyutu **sunucuda sabittir (6)**. Tanımlı olmayan parametreler (ör. `status`, `pageSize`) yok sayılır. Aynı parametre birden fazla gönderilirse istek 400 ile reddedilir.

### Başarılı yanıt — `200`

```json
{
  "listings": [
    {
      "id": 1,
      "title": "Deniz Manzaralı Modern Daire",
      "description": "Marina yürüme mesafesinde...",
      "price": 7250000,
      "listingType": "SALE",
      "propertyType": "APARTMENT",
      "city": "Muğla",
      "district": "Marmaris",
      "area": 155,
      "roomCount": "3+1",
      "createdAt": "2026-11-20T10:00:00.000Z",
      "user": { "id": 2, "name": "Ayşe Yılmaz" },
      "images": [{ "id": 4, "url": "/uploads/listings/abc.jpg" }]
    }
  ],
  "pagination": { "page": 1, "pageSize": 6, "total": 8, "totalPages": 2 }
}
```

- Sonuç yoksa `listings: []`, `total: 0`, `totalPages: 1` döner (hata değildir).
- `status`, `userId`, `updatedAt`, `address` ve ilan sahibinin e-postası **dönmez**.

### Hata yanıtları

| Kod | Durum | Örnek mesaj |
|---|---|---|
| 400 | Geçersiz parametre (sayı olmayan değer, negatif değer, sınırı aşan değer, min > max, bilinmeyen `listingType`/`propertyType`, 100 karakteri aşan arama, tekrarlanan parametre) | `"Minimum fiyat, maksimum fiyat değerinden büyük olamaz."` |
| 500 | Sunucu / veritabanı hatası | `"Sunucu hatası."` |

---

## 2. `GET /api/listings/:id`: İlan detayı

**Yetki:** Herkes (giriş gerekmez). Yanıttaki `listing` nesnesi listelemedeki ilanla aynı alanları taşır.

| Kod | Durum | Mesaj |
|---|---|---|
| 200 | Onaylı ilan | `{ "listing": { ... } }` |
| 400 | `id` pozitif tam sayı değil | `"Geçersiz ilan numarası."` |
| 404 | İlan yok **veya** `APPROVED` değil | `"İlan bulunamadı veya yayında değil."` |
| 500 | Sunucu hatası | `"Sunucu hatası."` |

Onaylanmamış ilan için **403 değil 404** döner; numara tahmin eden biri gizli bir ilanın var olduğunu öğrenemez (bkz. `docs/dir/DREAD_LISTELEME_DETAY.md`, Risk 6).

---

## 3. Mevcut ilan yönetimi rotalarıyla ilişkisi

Yağız'ın rotaları (`POST /api/listings`, `PATCH`/`DELETE /api/listings/:id`, görsel rotaları) farklı HTTP metotları kullandığı için bu API ile çakışmaz. Bu modül yalnızca `GET` isteklerini karşılar.

## 4. Ön yüz

- `frontend/src/features/listings/listingsService.js` varsayılan olarak bu API'yi kullanır (`USE_MOCK_DATA = false`).
- Görsel adresleri (`/uploads/listings/...`) ve `/api` istekleri, `vite.config.js`'teki proxy ayarıyla backend'e yönlenir.

## 5. Bağlantı için gerekenler (ilgili ekip üyelerinin dosyaları)

8 Aralık 2026'da aşağıdaki satırlar Kübra'nın branch'inde eklendi (dosya sahipleri Zemzem ve Nurşen'e bilgi verilerek). Mevcut kodda başka değişiklik yapılmadı; yalnız `/ilanlar` adresindeki geçici sayfa (`PlaceholderPage`) Kübra'nın sayfasıyla değiştirildi.

**`backend/src/app.js` (Zemzem):** `prisma` tanımından sonra, `module.exports`'tan önce:
```js
const { createListingsRouter } = require("./listings/listingsRouter");
app.use("/api/listings", createListingsRouter(prisma));
```

**`frontend/src/App.jsx` (Nurşen):** importlara:
```jsx
import ListingsPage from './features/listings/ListingsPage.jsx'
import ListingDetailPage from './features/listings/ListingDetailPage.jsx'
```
rotalarda `/ilanlar` satırının yerine:
```jsx
<Route path="/ilanlar" element={<ListingsPage />} />
<Route path="/ilanlar/:id" element={<ListingDetailPage />} />
```

İki ekleme **birlikte** yapılmıştır. Yalnızca sayfa bağlanıp API bağlanmasaydı listeleme sayfası hata mesajı gösterirdi.

**Kontrol (8 Aralık 2026):** Ekibin `server.js`'i ve Nurşen'in arayüzü birlikte çalıştırıldı: `/ilanlar` ve `/ilanlar/:id` açılıyor, `GET /api/listings` yanıt veriyor; Yağız'ın `POST /api/listings` rotası değişmeden giriş istiyor (401). Ekibin testleri (ön yüz 50/50), lint ve build geçti.

**Mac kullanan ekip üyeleri için not:** macOS'te 5000 portunu AirPlay Alıcısı kullanabiliyor (backend "port kullanımda" hatası verir veya istekler 403 döner). Çözüm: Sistem Ayarları → Genel → AirDrop ve Handoff → AirPlay Alıcısı'nı kapatmak ya da backend'i farklı portta çalıştırmak (bu durumda `vite.config.js` proxy adresi de değişmeli).

## 6. Ekiple netleştirilecek konular

1. **Açık adres (`address`) herkese açık gösterilsin mi?** Şu an veri minimizasyonu gereği gösterilmiyor; ekip isterse tek satırla eklenebilir.
2. **`propertyType` ve `listingType` serbest metin:** Modelde ve ilan oluşturma doğrulamasında bu alanlar `String`; API üzerinden form dışı bir değer (ör. `HOUSE`) kaydedilebilir. Böyle bir ilan filtrelerle bulunamaz ve etikette ham değer görünür. Değerlerin enum veya `z.enum` ile sınırlandırılması önerilir (Yağız'ın kararı).
