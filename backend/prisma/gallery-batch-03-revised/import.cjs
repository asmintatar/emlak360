// Revize Galeri Paket 03. Onceki paket uygulanmissa resimleri degistirir; DB'de duplicate olusturmaz.
const { PrismaClient } = require('@prisma/client');
const fs = require('node:fs/promises');
const path = require('node:path');
const prisma = new PrismaClient();
const uploadDir = path.resolve(__dirname, '../../uploads/listings');
const rooms = ['living', 'kitchen', 'bedroom'];

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('Uretim veritabaninda calistirmayin.');
  await fs.mkdir(uploadDir, { recursive: true });
  for (const code of ['08', '09', '10']) {
    const marker = `[DEMO-SEED-${code}]`;
    const listing = await prisma.listing.findFirst({
      where: { description: { contains: marker } },
      include: { images: { select: { url: true } } }
    });
    if (!listing) { console.warn(`${marker}: bulunamadi`); continue; }
    let added = 0, replaced = 0;
    for (const room of rooms) {
      const filename = `emlak360-demo-${code}-${room}.jpg`;
      const url = `/uploads/listings/${filename}`;
      const source = path.join(__dirname, `demo-${code}-${room}.jpg`);
      // Kayit varsa sadece dosyayi yenile, yoksa dosyayi ve kaydi ekle.
      await fs.copyFile(source, path.join(uploadDir, filename));
      if (!listing.images.some(image => image.url === url)) {
        await prisma.listingImage.create({ data: { listingId: listing.id, url } });
        added++;
      } else replaced++;
    }
    console.log(`${marker}: ${added} yeni, ${replaced} fotograf yenilendi`);
  }
}
main().catch(err => { console.error(err); process.exitCode = 1; }).finally(() => prisma.$disconnect());
