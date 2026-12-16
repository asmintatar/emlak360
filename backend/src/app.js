const express = require("express");
const { PrismaClient } = require("@prisma/client");
const argon2 = require("argon2");
const { z } = require("zod");
const crypto = require("node:crypto");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const app = express();
const prisma = new PrismaClient();
const allowedOrigin =
  process.env.FRONTEND_URL || "http://localhost:5173";

app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  })
);

// JSON verilerini okuyabilmek için
app.use(express.json());
app.use(cookieParser());
// 1. Sunucu kontrolü
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// 2. Kullanıcı kayıt kuralları
const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().trim().toLowerCase(),
  password: z.string().min(8).max(128),
});

// 3. Kullanıcı kayıt API'si
app.post("/api/auth/register", async (req, res) => {
  const result = registerSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      message: "Geçersiz kayıt bilgileri.",
    });
  }

  const { name, email, password } = result.data;

  try {
    // Şifreyi güvenli biçimde hash'le
    const passwordHash = await argon2.hash(password);

    // Kullanıcıyı veritabanına kaydet
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return res.status(201).json({
      message: "Kayıt başarılı.",
      user,
    });
  } catch (error) {
    // Aynı e-posta zaten kayıtlıysa
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "Bu e-posta zaten kayıtlı.",
      });
    }

    console.error("Kayıt hatası:", error);

    return res.status(500).json({
      message: "Sunucu hatası.",
    });
  }
});

// =====================================
// OTURUM AYARLARI
// =====================================

const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

function hashSessionToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

// =====================================
// LOGIN - KULLANICI GİRİŞİ
// =====================================

const loginSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1),
});

app.post("/api/auth/login", async (req, res) => {
  const result = loginSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      message: "Geçersiz giriş bilgileri.",
    });
  }

  const { email, password } = result.data;

  try {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user || !(await argon2.verify(user.passwordHash, password))) {
      return res.status(401).json({
        message: "E-posta veya şifre hatalı.",
      });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + SESSION_DURATION);

    await prisma.session.create({
      data: {
        id: hashSessionToken(token),
        userId: user.id,
        expiresAt,
      },
    });

    res.cookie("emlak360_session", token, {
      ...cookieOptions,
      maxAge: SESSION_DURATION,
    });

    return res.json({
      message: "Giriş başarılı.",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Giriş hatası:", error);
    return res.status(500).json({ message: "Sunucu hatası." });
  }
});

// =====================================
// ME - GİRİŞ YAPAN KULLANICI
// =====================================

app.get("/api/auth/me", async (req, res) => {
  const token = req.cookies?.emlak360_session;

  if (!token) {
    return res.status(401).json({ message: "Giriş yapmalısınız." });
  }

  try {
    const session = await prisma.session.findUnique({
      where: { id: hashSessionToken(token) },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!session || session.expiresAt <= new Date()) {
      res.clearCookie("emlak360_session", cookieOptions);
      return res.status(401).json({
        message: "Oturum geçersiz veya süresi dolmuş.",
      });
    }

    return res.json({ user: session.user });
  } catch (error) {
    console.error("Oturum hatası:", error);
    return res.status(500).json({ message: "Sunucu hatası." });
  }
});

// =====================================
// LOGOUT - ÇIKIŞ YAPMA
// =====================================

app.post("/api/auth/logout", async (req, res) => {
  const token = req.cookies?.emlak360_session;

  try {
    if (token) {
      await prisma.session.deleteMany({
        where: { id: hashSessionToken(token) },
      });
    }

    res.clearCookie("emlak360_session", cookieOptions);
    return res.json({ message: "Çıkış başarılı." });
  } catch (error) {
    console.error("Çıkış hatası:", error);
    return res.status(500).json({ message: "Sunucu hatası." });
  }
});
// =====================================
// YETKİLENDİRME - AUTH MIDDLEWARE
// =====================================

// Kullanıcının giriş yapıp yapmadığını kontrol eder.
async function requireAuth(req, res, next) {
  const token = req.cookies?.emlak360_session;

  if (!token) {
    return res.status(401).json({
      message: "Bu işlem için giriş yapmalısınız.",
    });
  }

  try {
    const session = await prisma.session.findUnique({
      where: { id: hashSessionToken(token) },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!session || session.expiresAt <= new Date()) {
      res.clearCookie("emlak360_session", cookieOptions);

      return res.status(401).json({
        message: "Oturum geçersiz veya süresi dolmuş.",
      });
    }

    // Doğrulanan kullanıcıyı sonraki işlemlere aktarır.
    req.user = session.user;
    next();
  } catch (error) {
    console.error("Yetkilendirme hatası:", error);

    return res.status(500).json({
      message: "Sunucu hatası.",
    });
  }
}

// Yalnızca yöneticilerin erişmesine izin verir.
function requireAdmin(req, res, next) {
  if (req.user?.role !== "ADMIN") {
    return res.status(403).json({
      message: "Bu işlem için yönetici yetkisi gerekiyor.",
    });
  }

  next();
}

// =====================================
// KORUMALI API ENDPOINTLERİ
// =====================================

// Giriş yapan kullanıcı kendi profilini görebilir.
app.get("/api/users/profile", requireAuth, (req, res) => {
  return res.json({
    user: req.user,
  });
});

// Yalnızca ADMIN kullanıcıları listeleyebilir.
app.get("/api/admin/users", requireAuth, requireAdmin, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.json({ users });
  } catch (error) {
    console.error("Kullanıcı listeleme hatası:", error);

    return res.status(500).json({
      message: "Sunucu hatası.",
    });
  }
});

/* ========================================
   ADMIN - ILAN DENETIMI
======================================== */

app.get(
  "/api/admin/listings/stats",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const counts = await prisma.listing.groupBy({
        by: ["status"],
        _count: { _all: true },
      });

      const stats = {
        total: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
      };

      for (const row of counts) {
        const count = row._count._all;
        stats.total += count;

        if (row.status === "PENDING") stats.pending = count;
        if (row.status === "APPROVED") stats.approved = count;
        if (row.status === "REJECTED") stats.rejected = count;
      }

      return res.json({ stats });
    } catch (error) {
      console.error("Ilan istatistikleri hatasi:", error);
      return res.status(500).json({
        message: "Ilan istatistikleri yuklenemedi.",
      });
    }
  }
);

// Tum ilanlari durumlarina gore listeleme
app.get(
  "/api/admin/listings",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const status = req.query.status;

      if (
        status &&
        !["PENDING", "APPROVED", "REJECTED"].includes(status)
      ) {
        return res.status(400).json({
          message: "Gecersiz ilan durumu.",
        });
      }

      const listings = await prisma.listing.findMany({
        where: status ? { status } : {},
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          images: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      return res.json({ listings });
    } catch (error) {
      console.error("Admin ilan listeleme hatasi:", error);
      return res.status(500).json({
        message: "Ilanlar getirilemedi.",
      });
    }
  }
);

// Ilani onaylama
app.patch(
  "/api/admin/listings/:id/approve",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
          message: "Gecersiz ilan ID.",
        });
      }

      const result = await prisma.listing.updateMany({
        where: { id, status: "PENDING" },
        data: { status: "APPROVED" },
      });

      if (result.count === 0) {
        return res.status(409).json({
          message: "Ilan bulunamadi veya artik onay beklemiyor.",
        });
      }

      return res.json({
        message: "Ilan onaylandi.",
      });
    } catch (error) {
      console.error("Ilan onaylama hatasi:", error);
      return res.status(500).json({
        message: "Ilan onaylanamadi.",
      });
    }
  }
);

// Ilani reddetme
app.patch(
  "/api/admin/listings/:id/reject",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
          message: "Gecersiz ilan ID.",
        });
      }

      const result = await prisma.listing.updateMany({
        where: { id, status: "PENDING" },
        data: { status: "REJECTED" },
      });

      if (result.count === 0) {
        return res.status(409).json({
          message: "Ilan bulunamadi veya artik onay beklemiyor.",
        });
      }

      return res.json({
        message: "Ilan reddedildi.",
      });
    } catch (error) {
      console.error("Ilan reddetme hatasi:", error);
      return res.status(500).json({
        message: "Ilan reddedilemedi.",
      });
    }
  }
);

// =====================================
// PROFİL GÜNCELLEME
// =====================================

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100),
});

app.patch("/api/users/profile", requireAuth, async (req, res) => {
  const result = updateProfileSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      message: "Geçersiz profil bilgileri.",
    });
  }

  try {
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { name: result.data.name },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    return res.json({
      message: "Profil güncellendi.",
      user,
    });
  } catch (error) {
    console.error("Profil güncelleme hatası:", error);
    return res.status(500).json({
      message: "Sunucu hatası.",
    });
  }
});
// =====================================
// ŞİFRE DEĞİŞTİRME
// =====================================

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

app.patch("/api/users/password", requireAuth, async (req, res) => {
  const result = changePasswordSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      message: "Geçersiz şifre bilgileri.",
    });
  }

  const { currentPassword, newPassword } = result.data;

  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(401).json({
        message: "Kullanıcı bulunamadı.",
      });
    }

    const validPassword = await argon2.verify(
      user.passwordHash,
      currentPassword
    );

    if (!validPassword) {
      return res.status(401).json({
        message: "Mevcut şifre hatalı.",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        message: "Yeni şifre eskisinden farklı olmalıdır.",
      });
    }

    const passwordHash = await argon2.hash(newPassword);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      }),
      prisma.session.deleteMany({
        where: { userId: user.id },
      }),
    ]);

    res.clearCookie("emlak360_session", cookieOptions);

    return res.json({
      message: "Şifre değiştirildi. Lütfen tekrar giriş yapın.",
    });
  } catch (error) {
    console.error("Şifre değiştirme hatası:", error);

    return res.status(500).json({
      message: "Sunucu hatası.",
    });
  }
});
// İlan oluşturma veri doğrulama şeması
const createListingSchema = z.object({
  title: z.string().trim().min(5).max(150),
  description: z.string().trim().min(10).max(5000),
  price: z.number().positive().max(9999999999999.99),
  listingType: z.string().trim().min(1),
  propertyType: z.string().trim().min(1),
  city: z.string().trim().min(1),
  district: z.string().trim().min(1),
  address: z.string().trim().optional(),
  area: z.number().positive().finite(),
  roomCount: z.string().trim().optional(),
}).strict();

// Yeni ilan oluşturma
app.post("/api/listings", requireAuth, async (req, res) => {
  try {
    const result = createListingSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: "İlan bilgileri geçersiz.",
        errors: result.error.flatten(),
      });
    }

    const listing = await prisma.listing.create({
      data: {
        ...result.data,
        userId: req.user.id,
        status: "PENDING",
      },
    });

    return res.status(201).json({
      message: "İlan başarıyla oluşturuldu.",
      listing,
    });
  } catch (error) {
    console.error("İlan oluşturma hatası:", error);

    return res.status(500).json({
      message: "Sunucu hatası.",
    });
  }
});

// İlan güncelleme veri doğrulama şeması
const updateListingSchema = createListingSchema.partial();

// İlan ID kontrolü
function parseListingId(value) {
  if (!/^[1-9]\d*$/.test(value)) return null;

  const id = Number(value);

  return Number.isSafeInteger(id) && id <= 2147483647
    ? id
    : null;
}

// İlan düzenleme
app.patch("/api/listings/:id", requireAuth, async (req, res) => {
  try {
    const id = parseListingId(req.params.id);

    if (id === null) {
      return res.status(400).json({
        message: "Geçersiz ilan ID.",
      });
    }

    const result = updateListingSchema.safeParse(req.body);

    if (!result.success || Object.keys(result.data).length === 0) {
      return res.status(400).json({
        message: "Güncelleme bilgileri geçersiz.",
      });
    }

    const listing = await prisma.listing.findUnique({
      where: { id },
    });

    if (!listing) {
      return res.status(404).json({
        message: "İlan bulunamadı.",
      });
    }

    if (listing.userId !== req.user.id) {
      return res.status(403).json({
        message: "Bu ilanı düzenleme yetkiniz yok.",
      });
    }

    const updatedListing = await prisma.listing.update({
      where: { id, userId: req.user.id },
      data: {
        ...result.data,
        status: "PENDING",
      },
    });

    return res.json({
      message: "İlan başarıyla güncellendi.",
      listing: updatedListing,
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        message: "İlan bulunamadı.",
      });
    }

    console.error("İlan güncelleme hatası:", error);

    return res.status(500).json({
      message: "Sunucu hatası.",
    });
  }
});

// İlan silme
app.delete("/api/listings/:id", requireAuth, async (req, res) => {
  try {
    const id = parseListingId(req.params.id);

    if (id === null) {
      return res.status(400).json({
        message: "Geçersiz ilan ID.",
      });
    }

    const listing = await prisma.listing.findUnique({
      where: { id },
    });

    if (!listing) {
      return res.status(404).json({
        message: "İlan bulunamadı.",
      });
    }

    if (listing.userId !== req.user.id) {
      return res.status(403).json({
        message: "Bu ilanı silme yetkiniz yok.",
      });
    }

  const deletedListing = await prisma.listing.delete({
  where: { id, userId: req.user.id },
  include: { images: true },
});

await Promise.allSettled(
  deletedListing.images.map(async (image) => {
    const filePath = listingPath.join(
      listingUploadDir,
      listingPath.basename(image.url)
    );

    try {
      await listingFs.promises.unlink(filePath);
    } catch (error) {
      if (error.code !== "ENOENT") {
        console.error("Görsel temizleme hatası:", error);
      }
    }
  })
);

    return res.json({
      message: "İlan başarıyla silindi.",
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        message: "İlan bulunamadı.",
      });
    }

    console.error("İlan silme hatası:", error);

    return res.status(500).json({
      message: "Sunucu hatası.",
    });
  }
});

// Kullanıcının kendi ilanlarını listeleme
app.get("/api/users/me/listings", requireAuth, async (req, res) => {
  try {
    const listings = await prisma.listing.findMany({
      include: {
  images: true,
},
      where: {
        userId: req.user.id,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.json({ listings });
  } catch (error) {
    console.error("İlan listeleme hatası:", error);

    return res.status(500).json({
      message: "Sunucu hatası.",
    });
  }
});

// İlan görselleri için dosya yükleme ayarları

const listingMulter = require("multer");
const listingFs = require("node:fs");
const listingPath = require("node:path");
const { randomUUID: imageUUID } = require("node:crypto");

const listingUploadDir = listingPath.join(
  __dirname,
  "../uploads/listings"
);

listingFs.mkdirSync(listingUploadDir, {
  recursive: true,
});

const listingUpload = listingMulter({
  storage: listingMulter.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 10,
  },

  fileFilter: (req, file, callback) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return callback(
        new Error("Sadece JPEG, PNG ve WebP yüklenebilir.")
      );
    }

    callback(null, true);
  },
});

function detectListingImageExtension(buffer) {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return ".jpg";
  }

  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    )
  ) {
    return ".png";
  }

  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return ".webp";
  }

  return null;
}
// İlana fotoğraf ekleme

app.post(
  "/api/listings/:id/images",
  requireAuth,
  async (req, res) => {
    const id = parseListingId(req.params.id);

    if (!id) {
      return res.status(400).json({
        message: "Geçersiz ilan numarası.",
      });
    }

    try {
      const listing = await prisma.listing.findUnique({
        where: { id },
      });

      if (!listing) {
        return res.status(404).json({
          message: "İlan bulunamadı.",
        });
      }

      if (listing.userId !== req.user.id) {
        return res.status(403).json({
          message: "Bu ilana fotoğraf ekleme yetkiniz yok.",
        });
      }

      listingUpload.array("images", 10)(
        req,
        res,
        async (error) => {
          if (error) {
            return res.status(400).json({
              message: error.message,
            });
          }

          const files = req.files || [];
          const savedFiles = [];

          if (files.length === 0) {
            return res.status(400).json({
              message: "En az bir fotoğraf seçmelisiniz.",
            });
          }

          const extensions = files.map((file) =>
            detectListingImageExtension(file.buffer)
          );

          if (extensions.some((extension) => !extension)) {
            return res.status(400).json({
              message: "Geçersiz görsel dosyası.",
            });
          }

          try {
            const images = await prisma.$transaction(
              async (tx) => {
                const currentListing =
                  await tx.listing.findUnique({
                    where: { id },
                  });

                if (
                  !currentListing ||
                  currentListing.userId !== req.user.id
                ) {
                  throw new Error("LISTING_UNAVAILABLE");
                }

                const existingCount =
                  await tx.listingImage.count({
                    where: { listingId: id },
                  });

                if (existingCount + files.length > 10) {
                  throw new Error("IMAGE_LIMIT");
                }

                const createdImages = [];

                for (let i = 0; i < files.length; i++) {
                  const filename =
                    imageUUID() + extensions[i];

                  const filePath = listingPath.join(
                    listingUploadDir,
                    filename
                  );

                  savedFiles.push(filePath);

                  await listingFs.promises.writeFile(
                    filePath,
                    files[i].buffer
                  );

                  const image =
                    await tx.listingImage.create({
                      data: {
                        listingId: id,
                        url: `/uploads/listings/${filename}`,
                      },
                    });

                  createdImages.push(image);
                }

                await tx.listing.update({
                  where: { id },
                  data: { status: "PENDING" },
                });

                return createdImages;
              },
              {
                isolationLevel: "Serializable",
              }
            );

            return res.status(201).json({
              message: "Fotoğraflar başarıyla yüklendi.",
              images,
            });
          } catch (error) {
            await Promise.allSettled(
              savedFiles.map((filePath) =>
                listingFs.promises.unlink(filePath)
              )
            );

            if (error.message === "IMAGE_LIMIT") {
              return res.status(400).json({
                message: "Bir ilana en fazla 10 fotoğraf eklenebilir.",
              });
            }

            if (error.message === "LISTING_UNAVAILABLE") {
              return res.status(404).json({
                message: "İlan artık mevcut değil.",
              });
            }

            if (error.code === "P2034") {
              return res.status(409).json({
                message: "Lütfen yüklemeyi tekrar deneyin.",
              });
            }

            console.error("Fotoğraf yükleme hatası:", error);

            return res.status(500).json({
              message: "Fotoğraflar yüklenemedi.",
            });
          }
        }
      );
    } catch (error) {
      console.error("İlan görseli hatası:", error);

      return res.status(500).json({
        message: "Sunucu hatası.",
      });
    }
  }
);

// İlan fotoğraflarını görüntüleme

app.use(
  "/uploads/listings",
  express.static(listingUploadDir, {
    index: false,
    dotfiles: "deny",
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
    },
  })
);

// İlan fotoğrafını silme

app.delete(
  "/api/listings/:id/images/:imageId",
  requireAuth,
  async (req, res) => {
    const id = parseListingId(req.params.id);
    const imageId = parseListingId(req.params.imageId);

    if (!id || !imageId) {
      return res.status(400).json({
        message: "Geçersiz ilan veya fotoğraf numarası.",
      });
    }

    try {
      const listing = await prisma.listing.findUnique({
        where: { id },
      });

      if (!listing) {
        return res.status(404).json({
          message: "İlan bulunamadı.",
        });
      }

      if (listing.userId !== req.user.id) {
        return res.status(403).json({
          message: "Bu fotoğrafı silme yetkiniz yok.",
        });
      }

      const image = await prisma.listingImage.findFirst({
        where: {
          id: imageId,
          listingId: id,
        },
      });

      if (!image) {
        return res.status(404).json({
          message: "Fotoğraf bulunamadı.",
        });
      }

      await prisma.$transaction([
        prisma.listingImage.delete({
          where: { id: imageId },
        }),

        prisma.listing.update({
          where: { id },
          data: { status: "PENDING" },
        }),
      ]);

      const filePath = listingPath.join(
        listingUploadDir,
        listingPath.basename(image.url)
      );

      try {
        await listingFs.promises.unlink(filePath);
      } catch (error) {
        if (error.code !== "ENOENT") {
          console.error("Dosya temizleme hatası:", error);
        }
      }

      return res.json({
        message: "Fotoğraf başarıyla silindi.",
      });
    } catch (error) {
      if (error.code === "P2025") {
        return res.status(404).json({
          message: "Fotoğraf veya ilan bulunamadı.",
        });
      }

      console.error("Fotoğraf silme hatası:", error);

      return res.status(500).json({
        message: "Sunucu hatası.",
      });
    }
  }
);

// Genel ilan listeleme ve detay (Kübra, #12): yalnızca GET isteklerini karşılar.
const { createListingsRouter } = require("./listings/listingsRouter");
app.use("/api/listings", createListingsRouter(prisma));

// Favoriler (Leyla): tüm rotalar requireAuth ile korunur. Ayrıntı: src/favorites/favoritesRouter.js
const { createFavoritesRouter } = require("./favorites/favoritesRouter");
app.use("/api/favorites", createFavoritesRouter(prisma, requireAuth));

// İletişim istekleri (Leyla): tüm rotalar requireAuth ile korunur. Ayrıntı: src/contactRequests/contactRequestsRouter.js
const { createContactRequestsRouter } = require("./contactRequests/contactRequestsRouter");
app.use("/api/contact-requests", createContactRequestsRouter(prisma, requireAuth));
const { createConversationRepliesRouter } = require("./conversations/conversationRepliesRouter");
app.use("/api/conversations", createConversationRepliesRouter(prisma, requireAuth));
module.exports = {
  app,
  requireAuth,
  requireAdmin,
};
