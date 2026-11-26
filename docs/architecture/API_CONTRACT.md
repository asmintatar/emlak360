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

`user` güvenli alanlar: `id,name,email,role` (bazı yanıtlar `createdAt` içerir); **passwordHash asla dönmez**. İlan, favori, iletişim API'leri henüz tanımlı değildir; ilgili ekip üyeleri ortak sözleşmeyi PR üzerinden güncelleyerek belirleyecek.

## Yeni endpoint tasarımı
İlanlar: Yağız/Kübra birlikte veri modeli ve alan adlarını kararlaştırsın. Favoriler ve iletişim: Leyla, ilan ID ve sahiplik ilişkilerini Yağız/Kübra ile netleştirsin. Admin işlemleri: Asmin, mevcut `requireAuth`/`requireAdmin` mantığını kullansın. `app.js` içindeki middleware'i doğrudan ayrı route dosyasından import etmek döngüsel bağımlılık yaratabilir; route ayrıştırması yapılacaksa ortak middleware modülünü önce ekipçe kararlaştırın.


---

## Favoriler ve İletişim API'leri — TASLAK (Leyla)

> Durum: Taslak. Listing modeli (Yağız) kesinleşince alan adları güncellenecek. Tüm endpoint'ler `requireAuth` kullanır; kullanıcı kimliği her zaman oturumdan (`req.user.id`) alınır, istek gövdesinden alınmaz.

### Favoriler

| Method | Path | Auth | Request | Başarılı sonuç |
|---|---|---|---|---|
| GET | /api/favorites | Evet | — | 200, `{favorites:[{listingId, createdAt, listing:{id,title,price,district,type,status}}]}` (en yeni önce) |
| POST | /api/favorites | Evet | `{listingId}` | 201, `{message, favorite:{listingId, createdAt}}` |
| DELETE | /api/favorites/:listingId | Evet | — | 200, `{message}` |

Hata kodları:
- 400: `listingId` geçersiz (pozitif tam sayı değil)
- 401: oturum yok
- 404: ilan bulunamadı veya onaylı değil (POST); ilan favorilerde değil (DELETE)
- 409: ilan zaten favorilerde

Kurallar:
- Bir kullanıcı aynı ilanı yalnızca bir kez favorileyebilir (veritabanında `userId + listingId` benzersiz).
- Yalnızca onaylanmış (`APPROVED`) ilanlar favorilenebilir.
- Kullanıcı yalnızca kendi favorilerini görebilir/silebilir; endpoint'lerde başka kullanıcı ID'si parametresi yoktur.

### İletişim istekleri

| Method | Path | Auth | Request | Başarılı sonuç |
|---|---|---|---|---|
| POST | /api/contact-requests | Evet | `{listingId, message}` | 201, `{message, contactRequest:{id, listingId, message, createdAt}}` |
| GET | /api/contact-requests/received | Evet | — | 200, `{contactRequests:[{id, message, createdAt, listing:{id,title}, sender:{id,name,email}}]}` |
| GET | /api/contact-requests/sent | Evet | — | 200, `{contactRequests:[{id, message, createdAt, listing:{id,title}}]}` |

Hata kodları:
- 400: geçersiz `listingId` veya mesaj (boş, 10 karakterden kısa, 1000 karakterden uzun)
- 401: oturum yok
- 403: kullanıcı kendi ilanına istek göndermeye çalışıyor
- 404: ilan bulunamadı veya onaylı değil
- 429: çok fazla istek (aynı ilana 24 saat içinde ikinci istek veya saatte 10'dan fazla istek)

Kurallar:
- İsteğin alıcısı ilan sahibidir; sunucu bunu `listing.userId` üzerinden belirler, istemciden alıcı ID'si alınmaz.
- Gönderilen istekler listesinde ilan sahibinin e-posta/telefon bilgisi dönmez.
- Mesaj metni kaydedilmeden önce `trim` edilir.

### Açık sorular (ekip kararı gerekli)
1. **Yağız:** Listing modelinde ilan sahibi alanının adı (`userId`?), onay durumu alanı (`status`: `PENDING/APPROVED/REJECTED`?), ID tipi (`Int`?) ve listede gösterilecek alanlar (title, price, district, type, kapak görseli).
2. **Yağız:** İlan silinince favoriler ve iletişim istekleri de silinsin mi (`onDelete: Cascade`)?
3. **Ekip:** Gelen isteklerde gönderenin e-postası ilan sahibine gösterilsin mi? Gösterilmezse ilan sahibinin geri dönüş yapma yolu yok. Öneri: gönderen istek atarken bunu kabul etmiş sayılır, e-posta yalnızca ilan sahibine gösterilir.
4. **Ekip:** 429 hata kodu sözleşmeye yeni ekleniyor; onay gerekli.
5. **Kübra:** Favorilenmiş bir ilan sonradan reddedilirse/yayından kalkarsa Favorilerim'de görünmeye devam etsin mi (pasif olarak) yoksa gizlensin mi?