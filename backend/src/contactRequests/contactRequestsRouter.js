// İLETİŞİM İSTEKLERİ API'Sİ (Leyla)
//   POST /api/contact-requests           -> { listingId, message } ilan sahibine istek gönderir
//   GET  /api/contact-requests/received  -> giriş yapan kullanıcının ilanlarına gelen istekler
//   GET  /api/contact-requests/sent      -> giriş yapan kullanıcının gönderdiği istekler
// Sözleşme: docs/architecture/API_CONTRACT.md (İletişim istekleri bölümü)
//
// Güvenlik kararları:
//   - Tüm rotalar requireAuth ile korunur; gönderen her zaman oturumdaki kullanıcıdır (req.user.id).
//   - Alıcı istemciden alınmaz: ilan sahibi veritabanındaki listing.userId'den bulunur.
//     Böylece bir mesaj başka birine yönlendirilemez.
//   - Yalnızca onaylı (APPROVED) ilanlara istek gönderilebilir; kullanıcı kendi ilanına gönderemez.
//   - Spam önlemi (DİR Risk 2): aynı ilana 24 saatte en fazla 1 istek, toplamda saatte en fazla 10 istek.
//   - Gönderenin e-postası yalnızca ilan sahibine (gelen istekler) gösterilir; gönderilen
//     istekler listesinde ilan sahibinin iletişim bilgisi hiç dönmez.
//
// Yapı favoritesRouter.js ve Kübra'nın listingsRouter.js dosyasıyla aynıdır.
const express = require("express");
const { z } = require("zod");

const MESSAGE_MIN = 10;
const MESSAGE_MAX = 1000;
const SAME_LISTING_WINDOW_MS = 24 * 60 * 60 * 1000;
const HOURLY_WINDOW_MS = 60 * 60 * 1000;
const HOURLY_LIMIT = 10;

const createSchema = z.object({
  listingId: z.number().int().positive(),
  message: z.string().trim().min(MESSAGE_MIN).max(MESSAGE_MAX),
});

function createContactRequestsRouter(prisma, requireAuth, { now = () => new Date() } = {}) {
  const router = express.Router();
  router.use(requireAuth);

  router.post("/", async (req, res) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      const messageIssue = parsed.error.issues.some((issue) => issue.path[0] === "message");
      return res.status(400).json({
        message: messageIssue
          ? `Mesaj ${MESSAGE_MIN} ile ${MESSAGE_MAX} karakter arasında olmalıdır.`
          : "Geçersiz ilan numarası.",
      });
    }

    const { listingId, message } = parsed.data;
    const senderId = req.user.id;

    try {
      const listing = await prisma.listing.findFirst({
        where: { id: listingId, status: "APPROVED" },
        select: { id: true, userId: true },
      });

      if (!listing) {
        return res.status(404).json({ message: "İlan bulunamadı veya yayında değil." });
      }

      if (listing.userId === senderId) {
        return res.status(403).json({ message: "Kendi ilanınıza iletişim isteği gönderemezsiniz." });
      }

      const current = now();
      const [sameListingCount, lastHourCount] = await Promise.all([
        prisma.contactRequest.count({
          where: {
            senderId,
            listingId,
            createdAt: { gte: new Date(current.getTime() - SAME_LISTING_WINDOW_MS) },
          },
        }),
        prisma.contactRequest.count({
          where: {
            senderId,
            createdAt: { gte: new Date(current.getTime() - HOURLY_WINDOW_MS) },
          },
        }),
      ]);

      if (sameListingCount > 0) {
        return res.status(429).json({
          message: "Bu ilana son 24 saat içinde zaten istek gönderdiniz. İlan sahibinin dönüşünü bekleyin.",
        });
      }

      if (lastHourCount >= HOURLY_LIMIT) {
        return res.status(429).json({
          message: "Çok fazla iletişim isteği gönderdiniz. Lütfen bir süre sonra tekrar deneyin.",
        });
      }

      const contactRequest = await prisma.contactRequest.create({
        data: { senderId, listingId, message },
        select: { id: true, listingId: true, message: true, createdAt: true },
      });

      return res.status(201).json({ message: "İletişim isteğiniz ilan sahibine iletildi.", contactRequest });
    } catch (error) {
      // İlan kontrol ile kayıt arasında silinirse yabancı anahtar hatası oluşur.
      if (error.code === "P2003") {
        return res.status(404).json({ message: "İlan bulunamadı veya yayında değil." });
      }

      console.error("İletişim isteği gönderme hatası:", error);
      return res.status(500).json({ message: "Sunucu hatası." });
    }
  });

  router.get("/received", async (req, res) => {
    try {
      const contactRequests = await prisma.contactRequest.findMany({
        where: { listing: { userId: req.user.id } },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          message: true,
          createdAt: true,
          listing: { select: { id: true, title: true } },
          sender: { select: { id: true, name: true, email: true } },
        },
      });

      return res.json({ contactRequests });
    } catch (error) {
      console.error("Gelen iletişim istekleri hatası:", error);
      return res.status(500).json({ message: "Sunucu hatası." });
    }
  });

  router.get("/sent", async (req, res) => {
    try {
      const contactRequests = await prisma.contactRequest.findMany({
        where: { senderId: req.user.id },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          message: true,
          createdAt: true,
          listing: { select: { id: true, title: true } },
        },
      });

      return res.json({ contactRequests });
    } catch (error) {
      console.error("Gönderilen iletişim istekleri hatası:", error);
      return res.status(500).json({ message: "Sunucu hatası." });
    }
  });

  return router;
}

module.exports = { createContactRequestsRouter, MESSAGE_MIN, MESSAGE_MAX, HOURLY_LIMIT };
