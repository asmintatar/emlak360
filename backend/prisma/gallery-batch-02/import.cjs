// Emlak360 batch 02: DEMO-SEED-05,06,07 galerileri.
// Kurgusal demo verilerinde kullanilmak uzere AI uretilmis gorseller.
const { PrismaClient } = require('@prisma/client');
const fs = require('node:fs/promises');
const path = require('node:path');
const prisma = new PrismaClient();
const uploadDir = path.resolve(__dirname, '../../uploads/listings');
const rooms = ['living', 'kitchen', 'bedroom'];

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('Production ortaminda calistirmayin.');
  await fs.mkdir(uploadDir, { recursive: true });
  for (const code of ['05', '06', '07']) {
    const marker = `[DEMO-SEED-${code}]`;
    const listing = await prisma.listing.findFirst({
      where: { description: { contains: marker } },
      include: { images: { select: { url: true } } },
    });
    if (!listing) { console.warn(`${marker}: ilan bulunamadi, atlandi`); continue; }
    let added = 0;
    for (const room of rooms) {
      const filename = `emlak360-demo-${code}-${room}.jpg`;
      const url = `/uploads/listings/${filename}`;
      if (listing.images.some(image => image.url === url)) continue;
      const source = path.join(__dirname, `demo-${code}-${room}.jpg`);
      await fs.copyFile(source, path.join(uploadDir, filename));
      await prisma.listingImage.create({ data: { listingId: listing.id, url } });
      added++;
    }
    console.log(`${marker} ${listing.title}: ${added} fotograf eklendi`);
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
