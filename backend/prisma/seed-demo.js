
const { PrismaClient } = require("@prisma/client");
const argon2 = require("argon2");
const crypto = require("node:crypto");

const prisma = new PrismaClient();

// Tamamı kurgusal demo hesaplarıdır.
const demoUsers = [
  ["Zeynep Demir", "zeynep.demo@example.com"],
  ["Mehmet Kaya", "mehmet.demo@example.com"],
  ["Elif Yılmaz", "elif.demo@example.com"],
  ["Burak Arslan", "burak.demo@example.com"],
  ["Selin Aydın", "selin.demo@example.com"],
  ["Mert Çelik", "mert.demo@example.com"],
  ["Derya Şahin", "derya.demo@example.com"],
  ["Emre Koç", "emre.demo@example.com"],
  ["Ceren Öz", "ceren.demo@example.com"],
  ["Deniz Aksoy", "deniz.demo@example.com"],
];

// Alanlar:
// kullanici, baslik, sehir, ilce, tur, islem, fiyat, m2, oda
const demoListings = [
  [0, "Kadıköy'de merkezi konumda ferah daire", "İstanbul", "Kadıköy", "APARTMENT", "SALE", 8250000, 135, "3+1"],
  [1, "Çankaya'da modern aile dairesi", "Ankara", "Çankaya", "APARTMENT", "SALE", 5900000, 155, "4+1"],
  [2, "Karşıyaka'da denize yakın kiralık daire", "İzmir", "Karşıyaka", "APARTMENT", "RENT", 35000, 95, "2+1"],
  [3, "Nilüfer'de yeni binada satılık daire", "Bursa", "Nilüfer", "APARTMENT", "SALE", 4750000, 110, "2+1"],
  [4, "Serdivan'da üniversiteye yakın daire", "Sakarya", "Serdivan", "APARTMENT", "RENT", 22000, 65, "1+1"],
  [5, "Tepebaşı'nda geniş aile dairesi", "Eskişehir", "Tepebaşı", "APARTMENT", "SALE", 4250000, 145, "3+1"],
  [6, "Ortahisar'da manzaralı satılık daire", "Trabzon", "Ortahisar", "APARTMENT", "SALE", 6100000, 170, "4+1"],
  [7, "Yenişehir'de modern kiralık daire", "Mersin", "Yenişehir", "APARTMENT", "RENT", 28000, 120, "3+1"],

  [8, "Konyaaltı'nda havuzlu lüks villa", "Antalya", "Konyaaltı", "VILLA", "SALE", 23500000, 320, "5+1"],
  [9, "Bodrum'da deniz manzaralı özel villa", "Muğla", "Bodrum", "VILLA", "SALE", 38500000, 410, "5+2"],
  [0, "Sapanca'da bahçeli kiralık villa", "Sakarya", "Sapanca", "VILLA", "RENT", 85000, 240, "4+1"],
  [1, "Çeşme'de müstakil havuzlu villa", "İzmir", "Çeşme", "VILLA", "SALE", 29500000, 290, "4+1"],

  [2, "Urla'da konut imarlı satılık arsa", "İzmir", "Urla", "LAND", "SALE", 9700000, 650, null],
  [3, "Gölbaşı'nda yatırım fırsatı arsa", "Ankara", "Gölbaşı", "LAND", "SALE", 5400000, 950, null],
  [4, "Edremit'te zeytinlik ve arazi", "Balıkesir", "Edremit", "LAND", "SALE", 3850000, 1600, null],
  [5, "Kartepe'de doğa içinde satılık arsa", "Kocaeli", "Kartepe", "LAND", "SALE", 6900000, 850, null],

  [6, "Şişli'de merkezi konumda kiralık ofis", "İstanbul", "Şişli", "OFFICE", "RENT", 65000, 160, null],
  [7, "Çankaya'da prestijli satılık iş yeri", "Ankara", "Çankaya", "OFFICE", "SALE", 11900000, 210, null],
  [8, "Bornova'da cadde üzerinde kiralık mağaza", "İzmir", "Bornova", "OFFICE", "RENT", 48000, 130, null],
  [9, "Osmangazi'de satılık ticari iş yeri", "Bursa", "Osmangazi", "OFFICE", "SALE", 7850000, 175, null],
];

async function main() {
  // Yanlışlıkla üretim veritabanında çalıştırmayı önle.
  if (process.env.NODE_ENV === "production") {
    throw new Error("Demo seed üretim ortamında çalıştırılamaz.");
  }

  const users = [];
  let createdUsers = 0;
  let createdListings = 0;

  console.log("Emlak360 demo verileri hazırlanıyor...");

  for (const [name, email] of demoUsers) {
    let user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      const password =
        crypto.randomBytes(18).toString("base64url") + "Aa1!";

      user = await prisma.user.create({
        data: {
          name,
          email,
          passwordHash: await argon2.hash(password),
          role: "USER",
        },
      });

      createdUsers++;

      // Yalnızca yeni oluşturulan hesapların bilgileri gösterilir.
      console.log(`Demo hesap: ${email} | Sifre: ${password}`);
    }

    users.push(user);
  }

  for (let i = 0; i < demoListings.length; i++) {
    const [
      userIndex,
      title,
      city,
      district,
      propertyType,
      listingType,
      price,
      area,
      roomCount,
    ] = demoListings[i];

    // İlanı sonraki çalıştırmalarda tanıyabilmek için
    // açıklamada benzersiz demo etiketi tutuyoruz.
    const seedKey = `[DEMO-SEED-${String(i + 1).padStart(2, "0")}]`;

    const existing = await prisma.listing.findFirst({
      where: {
        description: { contains: seedKey },
      },
      select: { id: true },
    });

    

    const description = [
      `${title}.`,
      `${city}, ${district} bölgesinde yer almaktadır.`,
      `${area} m² kullanım alanına sahiptir.`,
      roomCount ? `Oda düzeni: ${roomCount}.` : "",
      listingType === "RENT"
        ? "Kiralık gayrimenkul için örnek ilan."
        : "Satılık gayrimenkul için örnek ilan.",
      "Bu ilan Emlak360 geliştirme ve filtreleme testleri için oluşturulmuş kurgusal demo verisidir.",
      seedKey,
    ]
      .filter(Boolean)
      .join(" ");
      
if (existing) {
  await prisma.listing.update({
    where: { id: existing.id },
    data: {
      title,
      description,
      city,
      district,
      propertyType,
      listingType,
      price,
      area,
      roomCount,
    },
  });

  continue;
}


    await prisma.listing.create({
      data: {
        userId: users[userIndex].id,
        title,
        description,
        price,
        listingType,
        propertyType,
        city,
        district,
        area,
        roomCount,
        status: "APPROVED",
      },
    });

    createdListings++;
  }

  console.log("-------------------------------");
  console.log(`Yeni demo kullanici: ${createdUsers}`);
  console.log(`Yeni demo ilan: ${createdListings}`);
  console.log(`Hedef demo ilan sayisi: ${demoListings.length}`);
  console.log("Seed islemi tamamlandi.");
}

main()
  .catch((error) => {
    console.error("Seed hatasi:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
