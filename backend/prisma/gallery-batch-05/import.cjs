// Emlak360 demo arsa galerileri (Gölbaşı, Edremit, Kartepe).
const { PrismaClient } = require('@prisma/client');
const fs = require('node:fs/promises');
const path = require('node:path');
const prisma = new PrismaClient();
const uploadDir = path.resolve(__dirname, '../../uploads/listings');
const plans = {"14": ["overview", "road", "panorama"], "15": ["grove", "path", "panorama"], "16": ["overview", "access", "panorama"]};

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo galeriler production ortaminda yuklenmez.');
  }
  await fs.mkdir(uploadDir, { recursive: true });
  for (const [code, views] of Object.entries(plans)) {
    const marker = `[DEMO-SEED-${code}]`;
    const listing = await prisma.listing.findFirst({
      where: { description: { contains: marker } },
      include: { images: { select: { url: true } } },
    });
    if (!listing) {
      console.warn(`${marker}: ilan bulunamadi, atlandi.`);
      continue;
    }
    let added = 0;
    for (const view of views) {
      const filename = `emlak360-demo-${code}-${view}.jpg`;
      const url = `/uploads/listings/${filename}`;
      const source = path.join(__dirname, `demo-${code}-${view}.jpg`);
      await fs.copyFile(source, path.join(uploadDir, filename));
      if (!listing.images.some(image => image.url === url)) {
        await prisma.listingImage.create({ data: { listingId: listing.id, url } });
        added++;
      }
    }
    console.log(`${marker}: ${added} yeni fotograf, ${views.length - added} mevcut.`);
  }
}
main().catch(err => { console.error(err); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
