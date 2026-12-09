// Emlak360: DEMO-SEED-20 Osmangazi ticari is yeri galerisi.
const { PrismaClient } = require('@prisma/client');
const fs = require('node:fs/promises');
const path = require('node:path');
const prisma = new PrismaClient();
const uploadDir = path.resolve(__dirname, '../../uploads/listings');

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo galerisi production ortaminda yuklenemez.');
  }
  const marker = '[DEMO-SEED-20]';
  const listing = await prisma.listing.findFirst({
    where: { description: { contains: marker } },
    include: { images: { select: { url: true } } },
  });
  if (!listing) throw new Error(`${marker} etiketli ilan bulunamadi.`);

  await fs.mkdir(uploadDir, { recursive: true });
  let added = 0;
  for (const view of ['exterior', 'hall', 'mezzanine']) {
    const filename = `emlak360-demo-20-${view}.jpg`;
    const url = `/uploads/listings/${filename}`;
    await fs.copyFile(path.join(__dirname, `demo-20-${view}.jpg`), path.join(uploadDir, filename));
    if (!listing.images.some(image => image.url === url)) {
      await prisma.listingImage.create({ data: { listingId: listing.id, url } });
      added++;
    }
  }
  console.log(`${marker}: ${added} yeni fotograf eklendi, ${3 - added} fotograf zaten kayitli.`);
}
main().catch(error => { console.error(error); process.exitCode = 1; })
.finally(() => prisma.$disconnect());
