# API Sözleşmesi — v0.1 (Yerelde doğrulanan kısım)
Base URL geliştirmede `http://localhost:5000`. JSON. Oturum cookie: `emlak360_session` (HttpOnly, SameSite=Lax; prod HTTPS'te Secure). Korumalı isteklerde çerez gerekir. Yetki hataları 401 (oturum yok/geçersiz), 403 (rol yetersiz). Zod hataları 400. Başka kodlar: 409 (kayıtlı e-posta), 500 (sunucu hatası).

| Method | Path | Auth | Request | Başarılı sonuç |
|---|---|---|---|---|
| GET | /api/health | Hayır | — | `{status:"ok"}` |
| POST | /api/auth/register | Hayır | `{name,email,password}` | 201, `{message,user}` |
| POST | /api/auth/login | Hayır | `{email,password}` | 200, `{message,user}` + cookie |
| GET | /api/auth/me | Evet | — | `{user}` |
| POST | /api/auth/logout | İsteğe bağlı | — | `{message}` |
| GET | /api/users/profile | Evet | — | `{user}` |
| PATCH | /api/users/profile | Evet | `{name}` | `{message,user}` |
| PATCH | /api/users/password | Evet | `{currentPassword,newPassword}` | `{message}` + oturumların iptali |
| GET | /api/admin/users | ADMIN | — | `{users:[...]}` |

`user` güvenli alanlar: `id,name,email,role` (bazı yanıtlar `createdAt` içerir); **passwordHash asla dönmez**. İlan yönetimi API'leri feature/listing-management dalında geliştirilmiştir. Favori, iletişim ve genel ilan listeleme API'leri ilgili ekip üyeleri tarafından tamamlanacaktır.

## Yeni endpoint tasarımı
İlanlar: Yağız/Kübra birlikte veri modeli ve alan adlarını kararlaştırsın. Favoriler ve iletişim: Leyla, ilan ID ve sahiplik ilişkilerini Yağız/Kübra ile netleştirsin. Admin işlemleri: Asmin, mevcut `requireAuth`/`requireAdmin` mantığını kullansın. `app.js` içindeki middleware'i doğrudan ayrı route dosyasından import etmek döngüsel bağımlılık yaratabilir; route ayrıştırması yapılacaksa ortak middleware modülünü önce ekipçe kararlaştırın.

## İlan Yönetimi API'leri — Yağız Demirci

Tarih: 29 Kasım 2026
Branch: feature/listing-management

### Endpoint'ler

| Method | Path | Auth | Request | Başarılı sonuç |
|---|---|---|---|---|
| POST | /api/listings | Evet | İlan bilgileri (JSON) | 201, {message,listing} |
| PATCH | /api/listings/:id | İlan sahibi | Güncellenecek alanlar (JSON) | 200, {message,listing} |
| DELETE | /api/listings/:id | İlan sahibi | — | 200, {message} |
| GET | /api/users/me/listings | Evet | — | 200, {listings} |
| POST | /api/listings/:id/images | İlan sahibi | multipart/form-data, images | 201, görsel kayıtları |
| DELETE | /api/listings/:id/images/:imageId | İlan sahibi | — | 200, {message} |

### Listing veri modeli

| Alan | Veri tipi | Açıklama |
|---|---|---|
| id | Int | Otomatik artan birincil anahtar |
| userId | Int | İlan sahibinin User ID değeri |
| title | String | İlan başlığı |
| description | String | İlan açıklaması |
| price | Decimal(15,2) | İlan fiyatı |
| listingType | String | Satılık veya kiralık |
| propertyType | String | Gayrimenkul türü |
| city | String | İl |
| district | String | İlçe |
| address | String? | İsteğe bağlı adres |
| area | Float | Metrekare |
| roomCount | String? | İsteğe bağlı oda sayısı |
| status | ListingStatus | PENDING, APPROVED, REJECTED |
| createdAt | DateTime | Oluşturulma tarihi |
| updatedAt | DateTime | Güncellenme tarihi |
| images | ListingImage[] | İlan görselleri |

Listing modeli User modeliyle çoktan bire ilişkilidir.

### Örnek ilan oluşturma isteği

```json
{
  "title": "Satılık Modern Daire",
  "description": "Merkezi konumda geniş ve ferah daire.",
  "price": 4500000,
  "listingType": "SALE",
  "propertyType": "APARTMENT",
  "city": "Edirne",
  "district": "Keşan",
  "address": "Merkez",
  "area": 120,
  "roomCount": "3+1"
}
```

### Veri doğrulama ve yetkilendirme

- Tüm ilan yönetimi endpoint'leri mevcut requireAuth middleware'i ile korunmaktadır.
- userId doğrulanmış kullanıcı oturumundan alınmaktadır.
- İstemci üzerinden userId ve status değiştirilemez.
- Başlık 5-150, açıklama 10-5000 karakter olmalıdır.
- Fiyat ve metrekare pozitif sayısal değerler olmalıdır.
- PATCH isteğinde en az bir güncellenebilir alan bulunmalıdır.
- İlan ID değerleri pozitif tam sayı olmalıdır.
- Yeni ilanlar PENDING durumunda oluşturulur.
- İlan veya görsel güncellemeleri sonrasında ilan PENDING durumuna alınır.
- Prisma Decimal alanı API yanıtlarında string olarak dönebilir.

### Görsel yönetimi

ListingImage modeli aşağıdaki alanları içerir:

- id: Int, otomatik artan birincil anahtar
- listingId: Int, ilişkili ilan ID değeri
- url: String, görsel dosyasının erişim yolu
- createdAt: DateTime, oluşturulma tarihi

Görsel yükleme kuralları:

- FormData alan adı: images
- İzin verilen formatlar: JPEG, PNG, WebP
- Maksimum görsel boyutu: 5 MB
- İlan başına maksimum görsel sayısı: 10
- Dosya türü ve dosya imzası kontrolü
- UUID tabanlı dosya isimlendirme
- Yerel depolama: backend/uploads/listings/
- Görsel erişim yolu: /uploads/listings/{filename}

İlan silindiğinde ilişkili ListingImage kayıtları Cascade ile silinir. Fiziksel dosyaların temizlenmesi backend tarafından gerçekleştirilir.

### HTTP durum kodları

| Kod | Açıklama |
|---|---|
| 200 | Başarılı sorgulama, güncelleme veya silme |
| 201 | Başarılı ilan veya görsel oluşturma |
| 400 | Geçersiz ID, veri veya dosya |
| 401 | Geçersiz veya bulunmayan oturum |
| 403 | İlan sahipliği kontrolünün başarısız olması |
| 404 | İlan veya görsel bulunamadı |
| 409 | Eş zamanlı görsel yükleme işlemi çakışması |
| 500 | Sunucu hatası |

### Frontend rotaları

- /ilan-ver — Yeni ilan oluşturma
- /ilanlarim — Kullanıcının kendi ilanları
- /ilan-duzenle/:id — İlan düzenleme

### Ekip entegrasyon notları

- Kübra: Listing modeli, images ilişkisi ve ilan durumları genel ilan listeleme işlemlerinde kullanılabilir.
- Leyla: Favori ve iletişim ilişkilerinde Listing.id ve Listing.userId kullanılabilir.
- Asmin: İlan onay ve ret işlemlerinde ListingStatus enum değerleri kullanılabilir.
- İlan ve gayrimenkul türü değerleri ekip ile kesinleştirilmelidir.
- Görsel depolama yöntemi geliştirme ortamı için yerel olarak uygulanmıştır. Üretim ortamındaki depolama ve görsel erişim politikası ekip onayına tabidir.
- Güncellenen ilanların yeniden PENDING durumuna alınması yönetici modülüyle birlikte değerlendirilmelidir.
- Bu geliştirmeler henüz develop dalına birleştirilmemiştir.

---

## Favoriler ve İletişim API'leri (Leyla)

> Durum: **Favoriler ve iletişim istekleri uygulandı** (`backend/src/favorites/`, `backend/src/contactRequests/`, branch `feature/favorites-contact`). Tüm endpoint'ler `requireAuth` kullanır; kullanıcı kimliği her zaman oturumdan (`req.user.id`) alınır, istek gövdesinden alınmaz.

### Favoriler

| Method | Path | Auth | Request | Başarılı sonuç |
|---|---|---|---|---|
| GET | /api/favorites | Evet | — | 200, `{favorites:[{listingId, createdAt, listing}]}` (en yeni önce) |
| GET | /api/favorites/ids | Evet | — | 200, `{listingIds:[1, 5, ...]}` (kalp butonlarının durumu için) |
| POST | /api/favorites | Evet | `{listingId}` (sayı) | 201, `{message, favorite:{listingId, createdAt}}` |
| DELETE | /api/favorites/:listingId | Evet | — | 200, `{message}` |

`listing` alanları: `id, title, price (sayı), listingType, propertyType, city, district, area, roomCount, status, images:[{id,url}]` (en fazla 1 görsel, kapak için). Favorilenmiş bir ilan sonradan reddedilirse listede kalır ve `status` alanından anlaşılır; ön yüz bunu "Yayında değil" olarak gösterir.

Hata kodları:
- 400: `listingId` geçersiz (pozitif tam sayı değil; `"1"` veya `true` gibi değerler de reddedilir)
- 401: oturum yok
- 404: ilan bulunamadı veya onaylı değil (POST); ilan bu kullanıcının favorilerinde değil (DELETE)
- 409: ilan zaten favorilerde
- 500: sunucu hatası (iç ayrıntı döndürülmez)

Kurallar:
- Bir kullanıcı aynı ilanı yalnızca bir kez favorileyebilir (veritabanında `@@unique([userId, listingId])`).
- Yalnızca onaylanmış (`APPROVED`) ilanlar favorilenebilir.
- Kullanıcı yalnızca kendi favorilerini görebilir/silebilir; silme `userId + listingId` koşuluyla yapılır.
- İlan veya kullanıcı silinince ilgili favoriler de silinir (`onDelete: Cascade`).

Ön yüz bileşenleri (`frontend/src/features/favorites/`):
- `FavoritesProvider`: favori ilan numaralarını bir kez yükler, tüm sayfalarla paylaşır (`App.jsx` içinde `AuthProvider` altında).
- `FavoriteButton`: `<FavoriteButton listingId={listing.id} />`. Giriş yoksa giriş sayfasına yönlendirir; varsa ekler/çıkarır. Kapsayıcı öğe `position: relative` olmalı (`.listing-image-wrap` zaten öyle).

### İletişim istekleri

| Method | Path | Auth | Request | Başarılı sonuç |
|---|---|---|---|---|
| POST | /api/contact-requests | Evet | `{listingId, message}` | 201, `{message, contactRequest:{id, listingId, message, createdAt}}` |
| GET | /api/contact-requests/received | Evet | — | 200, `{contactRequests:[{id, message, createdAt, listing:{id,title}, sender:{id,name,email}}]}` (en yeni önce) |
| GET | /api/contact-requests/sent | Evet | — | 200, `{contactRequests:[{id, message, createdAt, listing:{id,title}}]}` (en yeni önce) |

Hata kodları:
- 400: geçersiz `listingId` veya mesaj (boş, 10 karakterden kısa, 1000 karakterden uzun, metin değil)
- 401: oturum yok
- 403: kullanıcı kendi ilanına istek göndermeye çalışıyor
- 404: ilan bulunamadı veya onaylı değil
- 429: aynı ilana 24 saat içinde ikinci istek veya son bir saatte 10'dan fazla istek
- 500: sunucu hatası (iç ayrıntı döndürülmez)

Kurallar:
- Gönderen her zaman oturumdaki kullanıcıdır; alıcı istemciden alınmaz, sunucu `listing.userId` üzerinden belirler.
- "Gelen" listesi: giriş yapan kullanıcının ilanlarına gelen istekler. "Gönderilen" listesi: kullanıcının kendi istekleri.
- Gönderenin adı ve e-postası yalnızca ilan sahibine (gelen istekler) gösterilir; gönderilen istekler listesinde ilan sahibinin iletişim bilgisi dönmez.
- Mesaj kaydedilmeden önce `trim` edilir.
- Bilinen sınır: spam sayacı aynı anda gelen iki isteği ayırt edemez (yarış durumu); ders projesi kapsamında kabul edildi, DİR analizinde ele alınacak.

Ön yüz:
- `ContactForm` (`frontend/src/features/contact/`): `<ContactForm listingId={listing.id} ownerId={listing.user?.id} />`. Giriş yoksa giriş bağlantısı, ilan sahibine ise bilgilendirme gösterir.
- `/iletisim-istekleri` sayfası: Gelen / Gönderilen sekmeleri (`?sekme=gelen|gonderilen`). Menüde "Mesajlar" bağlantısı.

### Açık sorular ve kararlar
1. ~~Listing alan adları~~ — **Çözüldü:** Yağız'ın modeli kullanıldı (`id Int`, `userId`, `status: PENDING/APPROVED/REJECTED`, `listingType`, `propertyType`, `images`).
2. ~~İlan silinince ilişkili kayıtlar~~ — **Uygulandı:** `onDelete: Cascade`. Yağız'ın ilan silme işlemi favorilenmiş/mesaj almış ilanlarda da çalışır.
3. ~~Gönderenin e-postası~~ — **Onaylandı (Zemzem):** Gelen isteklerde gönderenin e-postası ilan sahibine gösteriliyor (geri dönüş için tek yol). Formda "Sana e-posta adresin üzerinden dönüş yapabilir" uyarısı var. Ekip farklı karar verirse yalnızca `/received` yanıtından `email` kaldırılır.
4. **Ekip onayı bekliyor:** 429 hata kodu (spam sınırı) sözleşmeye eklendi.
5. **Geçici karar (Kübra ile teyit edilecek):** Favorilenmiş ilan sonradan reddedilirse Favorilerim'de gri ve "Yayında değil" etiketiyle kalır, detay sayfasına bağlantı verilmez.
