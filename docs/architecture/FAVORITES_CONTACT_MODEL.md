# Favoriler ve İletişim — Prisma Model Taslağı (Leyla)

> Durum: `schema.prisma`'ya eklendi (Yağız'ın `Listing` modeli develop'a birleştikten sonra). Silme davranışı (Cascade) Yağız'ın ilan silme işlemiyle uyumludur: favorilenmiş veya iletişim isteği almış bir ilan silinebilir.

## Yeni modeller

```prisma
model Favorite {
  id        Int      @id @default(autoincrement())
  userId    Int
  listingId Int
  createdAt DateTime @default(now())

  user    User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  listing Listing @relation(fields: [listingId], references: [id], onDelete: Cascade)

  @@unique([userId, listingId])
  @@index([listingId])
}

model ContactRequest {
  id        Int      @id @default(autoincrement())
  senderId  Int
  listingId Int
  message   String   @db.VarChar(1000)
  createdAt DateTime @default(now())

  sender  User    @relation(fields: [senderId], references: [id], onDelete: Cascade)
  listing Listing @relation(fields: [listingId], references: [id], onDelete: Cascade)

  @@index([senderId, createdAt])
  @@index([listingId, senderId, createdAt])
}
```

## Mevcut modellere eklenecek alanlar

`User` modeline (Zemzem ile koordineli):

```prisma
  favorites       Favorite[]
  contactRequests ContactRequest[]
```

`Listing` modeline (Yağız ile koordineli):

```prisma
  favorites       Favorite[]
  contactRequests ContactRequest[]
```

## Tasarım kararları

- **Tekrar favori engeli:** `@@unique([userId, listingId])` aynı kullanıcı–ilan çiftinin ikinci kez eklenmesini veritabanı seviyesinde engeller. Prisma bu durumda `P2002` hatası verir, API bunu 409'a çevirir.
- **Alıcı ayrıca saklanmaz:** İletişim isteğinin alıcısı `listing.userId` üzerinden bulunur. Böylece "alıcı" bilgisinin tek kaynağı ilan sahipliği olur ve iki bilgi birbiriyle çelişemez. Gelen istekler sorgusu: ilan sahibi = giriş yapan kullanıcı.
- **Silme davranışı:** Kullanıcı veya ilan silinirse ilgili favoriler ve iletişim istekleri de silinir (`onDelete: Cascade`). Yağız ile teyit edilecek.
- **Spam kontrolü için indeksler:** `[senderId, createdAt]` "son 1 saatte kaç istek attı" sorgusunu, `[listingId, senderId, createdAt]` "bu ilana son 24 saatte istek attı mı" sorgusunu hızlandırır.
- **Mesaj uzunluğu:** Veritabanında en fazla 1000 karakter (`VarChar(1000)`). Asıl doğrulama (10–1000 karakter, trim) API katmanında zod ile yapılır.