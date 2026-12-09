// FAVORİ API'Sİ (Leyla)
//   GET    /api/favorites             -> giriş yapan kullanıcının favori ilanları
//   GET    /api/favorites/ids         -> yalnızca favori ilan ID'leri (kalp butonlarının durumu için)
//   POST   /api/favorites             -> { listingId } ilanı favorilere ekler
//   DELETE /api/favorites/:listingId  -> ilanı favorilerden çıkarır
// Sözleşme: docs/architecture/API_CONTRACT.md (Favoriler bölümü)
//
// Güvenlik kararları:
//   - Tüm rotalar requireAuth ile korunur; kullanıcı kimliği yalnızca oturumdan (req.user.id) alınır.
//     İstek gövdesinde gelen bir userId hiçbir zaman kullanılmaz (DİR Risk 1).
//   - Yalnızca onaylı (APPROVED) ilanlar favorilenebilir.
//   - Aynı ilanın ikinci kez eklenmesi veritabanındaki @@unique([userId, listingId]) ile engellenir (409).
//
// Yapı Kübra'nın listingsRouter.js dosyasıyla aynıdır: prisma ve requireAuth dışarıdan verilir.
// Böylece app.js ile döngüsel import oluşmaz ve testlerde sahte veritabanı kullanılabilir.
const express = require("express");
const { z } = require("zod");

const FAVORITE_LISTING_SELECT = {
  id: true,
  title: true,
  price: true,
  listingType: true,
  propertyType: true,
  city: true,
  district: true,
  area: true,
  roomCount: true,
  status: true,
  images: {
    select: { id: true, url: true },
    orderBy: { id: "asc" },
    take: 1,
  },
};

// URL parametresi her zaman metindir ("12"), bu yüzden sayıya çevrilir.
const listingIdParamSchema = z.coerce.number().int().positive();
// İstek gövdesinde ise gerçek bir sayı beklenir; true veya "12" gibi değerler reddedilir.
const addFavoriteSchema = z.object({ listingId: z.number().int().positive() });

// Prisma Decimal alanı JSON'da metin olarak döner; ön yüz için sayıya çevrilir.
function toFavoriteResponse(favorite) {
  return {
    listingId: favorite.listingId,
    createdAt: favorite.createdAt,
    listing: { ...favorite.listing, price: Number(favorite.listing.price) },
  };
}

function createFavoritesRouter(prisma, requireAuth) {
  const router = express.Router();
  router.use(requireAuth);

  router.get("/", async (req, res) => {
    try {
      const favorites = await prisma.favorite.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: "desc" },
        select: {
          listingId: true,
          createdAt: true,
          listing: { select: FAVORITE_LISTING_SELECT },
        },
      });

      return res.json({ favorites: favorites.map(toFavoriteResponse) });
    } catch (error) {
      console.error("Favori listeleme hatası:", error);
      return res.status(500).json({ message: "Sunucu hatası." });
    }
  });

  router.get("/ids", async (req, res) => {
    try {
      const favorites = await prisma.favorite.findMany({
        where: { userId: req.user.id },
        select: { listingId: true },
      });

      return res.json({ listingIds: favorites.map((item) => item.listingId) });
    } catch (error) {
      console.error("Favori ID listeleme hatası:", error);
      return res.status(500).json({ message: "Sunucu hatası." });
    }
  });

  router.post("/", async (req, res) => {
    const parsed = addFavoriteSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: "Geçersiz ilan numarası." });
    }

    const { listingId } = parsed.data;

    try {
      const listing = await prisma.listing.findFirst({
        where: { id: listingId, status: "APPROVED" },
        select: { id: true },
      });

      if (!listing) {
        return res.status(404).json({ message: "İlan bulunamadı veya yayında değil." });
      }

      const favorite = await prisma.favorite.create({
        data: { userId: req.user.id, listingId },
        select: { listingId: true, createdAt: true },
      });

      return res.status(201).json({ message: "İlan favorilere eklendi.", favorite });
    } catch (error) {
      if (error.code === "P2002") {
        return res.status(409).json({ message: "Bu ilan zaten favorilerinizde." });
      }
      // İlan kontrol ile kayıt arasında silinirse yabancı anahtar hatası oluşur.
      if (error.code === "P2003") {
        return res.status(404).json({ message: "İlan bulunamadı veya yayında değil." });
      }

      console.error("Favori ekleme hatası:", error);
      return res.status(500).json({ message: "Sunucu hatası." });
    }
  });

  router.delete("/:listingId", async (req, res) => {
    const parsed = listingIdParamSchema.safeParse(req.params.listingId);
    if (!parsed.success) {
      return res.status(400).json({ message: "Geçersiz ilan numarası." });
    }

    try {
      // deleteMany + userId koşulu: kullanıcı yalnızca kendi favori kaydını silebilir.
      const result = await prisma.favorite.deleteMany({
        where: { userId: req.user.id, listingId: parsed.data },
      });

      if (result.count === 0) {
        return res.status(404).json({ message: "Bu ilan favorilerinizde değil." });
      }

      return res.json({ message: "İlan favorilerden çıkarıldı." });
    } catch (error) {
      console.error("Favori silme hatası:", error);
      return res.status(500).json({ message: "Sunucu hatası." });
    }
  });

  return router;
}

module.exports = { createFavoritesRouter, toFavoriteResponse };
