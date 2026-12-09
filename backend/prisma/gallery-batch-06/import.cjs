// Emlak360 demo ticari mekan galerileri (Sisli, Cankaya, Bornova).
const { PrismaClient } = require('@prisma/client');
const fs = require('node:fs/promises');
const path = require('node:path');
const prisma = new PrismaClient();
const uploadDir = path.resolve(__dirname, '../../uploads/listings');
const plans = { '17': ['workspace','reception','meeting'], '18': ['lobby','executive','boardroom'], '19': ['exterior','shopfloor','checkout'] };

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('Production ortaminda demo galeri yuklenmez.');
  await fs.mkdir(uploadDir, { recursive: true });
  for (const [code, views] of Object.entries(plans)) {
    const marker = `[DEMO-SEED-${code}]`;
    const listing = await prisma.listing.findFirst({
      where: { description: { contains: marker } },
      include: { images: { select: { url: true } } },
    });
    if (!listing) { console.warn(`${marker}: ilan bulunamadi.`); continue; }
    let added = 0;
    for (const view of views) {
      const filename = `emlak360-demo-${code}-${view}.jpg`;
      const url = `/uploads/listings/${filename}`;
      await fs.copyFile(path.join(__dirname, `demo-${code}-${view}.jpg`), path.join(uploadDir, filename));
      if (!listing.images.some(i => i.url === url)) {
        await prisma.listingImage.create({ data: { listingId: listing.id, url } });
        added++;
      }
    }
    console.log(`${marker}: ${added} yeni fotograf, ${views.length-added} mevcut.`);
  }
}
main().catch(err => { console.error(err); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
