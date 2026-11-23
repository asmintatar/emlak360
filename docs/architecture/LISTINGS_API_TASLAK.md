# İlan Modeli ve Listeleme API'si — Öneri Taslağı

| | |
|---|---|
| **Durum** | **TASLAK**: Yağız ile birlikte kesinleştirilecek |
| **Hazırlayan** | Kübra (İlan Listeleme, Arama ve Detay) |
| **İlgili kişiler** | Yağız (Listing modeli), Leyla (favori/iletişim), Asmin (ilan onayı), Zemzem (backend standartları) |
| **İlgili Issue** | #12 (LIST-01) |
| **Tarih** | 24 Kasım 2026 |

## Bu belge neden var?

`docs/architecture/API_CONTRACT.md` şöyle der: *"İlanlar: Yağız/Kübra birlikte veri modeli ve alan adlarını kararlaştırsın."*

Bu belge o konuşmanın **başlangıç önerisidir**. Listeleme ve detay sayfalarının ön yüzü bu alan adlarıyla hazırlanmış ve örnek veriyle test edilmiştir. Model bu önerideki adlarla oluşturulursa ön yüzde değişiklik gerekmez. Farklı adlar tercih edilirse sorun değil; ön yüzde yalnızca ilgili yerler güncellenir.

**Bu belge `schema.prisma` dosyasını değiştirmez.** Modeli oluşturmak Yağız'ın sorumluluğundadır.

---

## 1. Önerilen Prisma modeli

```prisma
enum ListingType {
  SALE   // Satılık
  RENT   // Kiralık
}

enum PropertyType {
  APARTMENT   // Daire
  HOUSE       // Müstakil ev / villa
  LAND        // Arsa
  COMMERCIAL  // İşyeri
}

enum ListingStatus {
  PENDING   // Onay bekliyor (yeni ilanın varsayılanı)
  APPROVED  // Yayında, herkese açık
  REJECTED  // Reddedildi
}

model Listing {
  id           Int           @id @default(autoincrement())
  title        String
  description  String
  price        Int                          // TL, tam sayı (kuruş yok)
  listingType  ListingType
  propertyType PropertyType
  city         String
  district     String
  squareMeters Int
  roomCount    String?                      // "3+1" gibi; arsa/işyerinde boş olabilir
  status       ListingStatus @default(PENDING)
  imageUrls    String[]                     // PostgreSQL dizi alanı
  userId       Int
  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt

  owner User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([status, createdAt])
  @@index([status, price])
  @@index([city, district])
}
```

`User` modeline de karşı ilişki satırı eklenmesi gerekir (Prisma bunu zorunlu tutar; `User` modeli Zemzem'in hazırladığı modeldir):

```prisma
model User {
  // ... mevcut alanlar ...
  listings Listing[]
}
```

### Kararların gerekçeleri

| Karar | Gerekçe |
|---|---|
| `price` için `Int` (TL) | Emlak fiyatlarında kuruş kullanılmaz; ondalıklı sayılarda yuvarlama hatası riski yoktur. |
| `status` varsayılanı `PENDING` | Yeni ilan yönetici onayı olmadan yayına çıkmaz (Risk 4: sahte ilan). Onaylama Asmin'in yönetici panelinden yapılır. |
| `roomCount` için `String?` | "3+1", "2+0" gibi Türkiye'ye özgü biçim sayı olarak tutulamaz; arsa ve işyerinde boş olabilir. |
| `imageUrls` için `String[]` | En basit çözümdür. Görsel sırası, kapak görseli gibi ihtiyaçlar doğarsa ayrı bir `ListingImage` tablosu tercih edilebilir; karar Yağız'ındır. |
| İlişki alanının adı `owner` | Detay sayfası ilan sahibini `listing.owner.name` olarak okur. |
| İndeksler | Listeleme her zaman `status = APPROVED` ile filtrelenir ve tarihe/fiyata göre sıralanır; bu indeksler sorguyu hızlandırır. |

---

## 2. `GET /api/listings`: İlan listeleme, arama ve filtreleme

**Yetki:** Herkes (giriş gerekmez)
**Kural:** Yalnızca `status = APPROVED` ilanlar döner.

### Sorgu parametreleri

Hepsi isteğe bağlıdır ve birlikte kullanılabilir.

| Parametre | Tür | Kural | Örnek |
|---|---|---|---|
| `search` | metin | En fazla 100 karakter; başlık **veya** açıklamada, büyük/küçük harf duyarsız arama | `search=deniz` |
| `city` | metin | Tam eşleşme, büyük/küçük harf duyarsız | `city=İzmir` |
| `district` | metin | Tam eşleşme, büyük/küçük harf duyarsız | `district=Konak` |
| `listingType` | enum | `SALE` veya `RENT` | `listingType=RENT` |
| `propertyType` | enum | `APARTMENT`, `HOUSE`, `LAND`, `COMMERCIAL` | `propertyType=HOUSE` |
| `roomCount` | metin | Tam eşleşme | `roomCount=3+1` |
| `minPrice`, `maxPrice` | tam sayı | 0 veya daha büyük; `minPrice ≤ maxPrice` | `minPrice=1000000` |
| `minArea`, `maxArea` | tam sayı | 0 veya daha büyük; `minArea ≤ maxArea` (`squareMeters` alanına uygulanır) | `maxArea=200` |
| `sort` | enum | `newest` (varsayılan), `oldest`, `price_asc`, `price_desc`; bilinmeyen değer hata vermez, `newest` kabul edilir | `sort=price_asc` |
| `page` | tam sayı | 1 veya daha büyük; varsayılan 1; geçersiz değer hata vermez, 1 kabul edilir | `page=2` |

Tanımlı olmayan parametreler (ör. `status`, `pageSize`) yok sayılır. Aynı parametre birden fazla gönderilirse (`?city=A&city=B`) istek 400 ile reddedilir.

Sayfa boyutu **sunucuda sabittir (6)** ve istemciden alınmaz.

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
      "squareMeters": 155,
      "roomCount": "3+1",
      "imageUrls": ["https://..."],
      "createdAt": "2026-11-20T10:00:00.000Z",
      "owner": { "id": 2, "name": "Ayşe Yılmaz" }
    }
  ],
  "pagination": { "page": 1, "pageSize": 6, "total": 8, "totalPages": 2 }
}
```

- Sonuç yoksa `listings: []`, `total: 0`, `totalPages: 1` döner (hata değildir).
- İstenen sayfa toplam sayfadan büyükse son sayfa döner.
- `status`, `userId`, `updatedAt` ve ilan sahibinin e-postası **dönmez**.

### Hata yanıtları

`API_CONTRACT.md` ile uyumlu biçimde `{ "message": "..." }` döner.

| Kod | Durum | Örnek mesaj |
|---|---|---|
| 400 | Geçersiz parametre (sayı olmayan veya ondalıklı fiyat/m², negatif değer, min > max, bilinmeyen `listingType`/`propertyType`, 100 karakteri aşan arama, tekrarlanan parametre) | `"Minimum fiyat, maksimum fiyat değerinden büyük olamaz."` |
| 500 | Sunucu / veritabanı hatası | `"Sunucu hatası."` |

---

## 3. `GET /api/listings/:id`: İlan detayı

**Yetki:** Herkes (giriş gerekmez)

### Başarılı yanıt — `200`

```json
{
  "listing": {
    "id": 1,
    "title": "Deniz Manzaralı Modern Daire",
    "description": "Marina yürüme mesafesinde, geniş balkonlu...",
    "price": 7250000,
    "listingType": "SALE",
    "propertyType": "APARTMENT",
    "city": "Muğla",
    "district": "Marmaris",
    "squareMeters": 155,
    "roomCount": "3+1",
    "imageUrls": ["https://...", "https://..."],
    "createdAt": "2026-11-20T10:00:00.000Z",
    "owner": { "id": 2, "name": "Ayşe Yılmaz" }
  }
}
```

### Hata yanıtları

| Kod | Durum | Mesaj |
|---|---|---|
| 400 | `id` pozitif tam sayı değil (`/api/listings/abc`) | `"Geçersiz ilan numarası."` |
| 404 | İlan yok **veya** `APPROVED` değil | `"İlan bulunamadı veya yayında değil."` |
| 500 | Sunucu hatası | `"Sunucu hatası."` |

Onaylanmamış ilan için **403 değil 404** döner. Böylece ilan numarası tahmin eden biri gizli bir ilanın var olduğunu öğrenemez (bkz. `docs/dir/DREAD_LISTELEME_DETAY.md`, Risk 6).

---

## 4. Diğer ekip üyeleri için notlar

- **Yağız:** İlan oluşturma ve düzenlemede aynı alan adları ve enum değerleri kullanılırsa listeleme tarafında ek dönüşüm gerekmez. Fiyat ve metrekarenin pozitif tam sayı olarak doğrulanması, görsel adreslerinin geçerli URL olması listelemenin doğruluğu için önemlidir.
- **Asmin:** Yönetici paneli ilan onayında `status` alanını `APPROVED` / `REJECTED` yapar. Listeleme yalnızca `APPROVED` olanları gösterir.
- **Leyla:** Favori ve iletişim bileşenleri için `listing.id` (ilan) ve `listing.owner.id` (ilan sahibi) kullanılabilir. Detay sayfasında bu bileşenler için ayrılmış alan `data-integration-slot="favorite-contact"` ile işaretlidir.

## 5. Yağız ile netleştirilecek sorular

1. Alan adları bu öneriyle aynı olabilir mi? Değişecekse hangileri?
2. Görseller `String[]` olarak mı, ayrı bir tabloda mı tutulacak?
3. Silinen ilanlar veritabanından tamamen mi silinecek, yoksa bir durum alanıyla mı gizlenecek?
4. Bir ilan düzenlendiğinde tekrar onaya (`PENDING`) düşecek mi?
5. Listelemede "yayın tarihi" olarak `createdAt` mi, onaylanma tarihi mi gösterilmeli? (Onay tarihi istenirse modele `approvedAt` eklenebilir.)

## 6. Kesinleşince

Üzerinde anlaşılan hâli, `API_CONTRACT.md` dosyasına ilan bölümü olarak Pull Request ile eklenecek ve bu taslak kaldırılacaktır.
