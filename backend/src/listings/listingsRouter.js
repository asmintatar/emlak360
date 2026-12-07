// İLAN LİSTELEME VE DETAY API'Sİ
//   GET /api/listings      -> onaylı ilanlar (arama, filtre, sıralama, sayfalama)
//   GET /api/listings/:id  -> tek onaylı ilanın detayı
// Sözleşme: docs/architecture/API_CONTRACT.md (genel ilan listeleme bölümü)
//
// Kalite kararı (bağımlılık enjeksiyonu): Router veritabanı bağlantısını kendisi
// oluşturmaz, dışarıdan alır. Böylece
//   - app.js'teki mevcut PrismaClient kullanılır (ikinci bağlantı açılmaz),
//   - app.js ile döngüsel import oluşmaz (bkz. API_CONTRACT.md),
//   - testlerde gerçek veritabanı yerine sahte bir nesne verilebilir.
//
// app.js'e bağlamak için (app.js Zemzem'in dosyasıdır; ekleme onun tarafından yapılır):
//   const { createListingsRouter } = require("./listings/listingsRouter");
//   app.use("/api/listings", createListingsRouter(prisma));
const express = require("express");
const {
  PUBLIC_LISTING_SELECT,
  toPublicListing,
  parseListingsQuery,
  buildListingsWhere,
  buildListingsOrderBy,
  buildPagination,
  parseListingId,
} = require("./listingsQuery");

function createListingsRouter(prisma) {
  const router = express.Router();

  router.get("/", async (req, res) => {
    const parsed = parseListingsQuery(req.query);
    if (!parsed.ok) {
      return res.status(400).json({ message: parsed.message });
    }

    try {
      const where = buildListingsWhere(parsed.data);

      // Önce toplam sayı: istenen sayfa son sayfadan büyükse son sayfaya çekmek için
      const total = await prisma.listing.count({ where });
      const { skip, take, ...pagination } = buildPagination(total, parsed.data.page);

      // Sayfalama veritabanında yapılır (skip/take); tüm tablo belleğe alınmaz
      const listings = await prisma.listing.findMany({
        where,
        orderBy: buildListingsOrderBy(parsed.data.sort),
        skip,
        take,
        select: PUBLIC_LISTING_SELECT,
      });

      return res.json({ listings: listings.map(toPublicListing), pagination });
    } catch (error) {
      console.error("İlan listeleme hatası:", error);
      return res.status(500).json({ message: "Sunucu hatası." });
    }
  });

  router.get("/:id", async (req, res) => {
    const id = parseListingId(req.params.id);
    if (id === null) {
      return res.status(400).json({ message: "Geçersiz ilan numarası." });
    }

    try {
      // Onaylanmamış ilan da "bulunamadı" sayılır (403 değil 404):
      // numara tahmin eden biri gizli ilanın varlığını öğrenemez.
      const listing = await prisma.listing.findFirst({
        where: { id, status: "APPROVED" },
        select: PUBLIC_LISTING_SELECT,
      });

      if (!listing) {
        return res.status(404).json({ message: "İlan bulunamadı veya yayında değil." });
      }
      return res.json({ listing: toPublicListing(listing) });
    } catch (error) {
      console.error("İlan detay hatası:", error);
      return res.status(500).json({ message: "Sunucu hatası." });
    }
  });

  return router;
}

module.exports = { createListingsRouter };
