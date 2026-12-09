// Emlak360 — demo galerilerini toplu bağlama.
// Çalıştırma: backend klasöründe node prisma/import-demo-galleries.js --dry-run
// Onaydan sonra: node prisma/import-demo-galleries.js --apply
// Sadece [DEMO-SEED-XX] etiketli ilanlara dokunur.
const { PrismaClient } = require('@prisma/client');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const prisma = new PrismaClient();
const apply = process.argv.includes('--apply');
const base = path.resolve(__dirname, 'demo-galleries');
const publicDir = path.resolve(__dirname, '..', 'uploads', 'listings', 'demo');
const extensions = ['.png', '.jpg', '.jpeg', '.webp'];
const mimeSniff = buf => {
  if (buf.length >= 3 && buf[0] === 255 && buf[1] === 216 && buf[2] === 255) return '.jpg';
  if (buf.length >= 8 && buf.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return '.png';
  if (buf.length >= 12 && buf.toString('ascii',0,4) === 'RIFF' && buf.toString('ascii',8,12)==='WEBP') return '.webp';
  return null;
};
async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('Demo script must not run in production.');
  const summary = { listingsFound: 0, galleriesReady: 0, added: 0, alreadyLinked: 0, missing: [] };
  if (apply) await fs.mkdir(publicDir, {recursive:true});
  for (let i=1;i<=20;i++) {
    const label = String(i).padStart(2,'0');
    const marker = `[DEMO-SEED-${label}]`;
    const listing = await prisma.listing.findFirst({
      where:{description:{contains:marker}},
      select:{id:true,title:true,images:{select:{url:true}}}
    });
    if (!listing) {summary.missing.push(`İlan ${label} bulunamadı`);continue;}
    summary.listingsFound++;
    const dir = path.join(base,label);
    let entries;
    try { entries = await fs.readdir(dir); }
    catch { summary.missing.push(`Galeri ${label} bulunamadı`); continue; }
    const photos = entries.filter(x => extensions.includes(path.extname(x).toLowerCase())).sort();
    if (photos.length !== 3) { summary.missing.push(`Galeri ${label}: 3 yerine ${photos.length} fotoğraf`); continue; }
    summary.galleriesReady++;
    console.log(`${label} | ${listing.title} | 3 fotoğraf ${apply?'ekleniyor':'hazır'}`);
    for (const [index,filename] of photos.entries()) {
      const buf = await fs.readFile(path.join(dir,filename));
      const ext = mimeSniff(buf);
      if (!ext || buf.length > 12_000_000) {summary.missing.push(`${label}/${filename}: geçersiz veya büyük`);continue;}
      const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0,16);
      const target = `demo-${label}-${index+1}-${hash}${ext}`;
      const url = `/uploads/listings/demo/${target}`;
      if (listing.images.some(x => x.url===url)) {summary.alreadyLinked++;continue;}
      if (!apply) continue;
      const destination = path.join(publicDir,target);
      try { await fs.writeFile(destination,buf,{flag:'wx'}); }
      catch(e) { if(e.code!=='EEXIST') throw e; }
      try {
        await prisma.listingImage.create({data:{listingId:listing.id,url}});
      } catch(e) {
        // Kayıt başarısızsa sadece bu dosyanın kopyasını temizle (başka ilanın dosyasına dokunma).
        await fs.unlink(destination).catch(()=>{});
        throw e;
      }
      summary.added++;
    }
  }
  console.log('\nSonuç:',summary);
  if (!apply) console.log('Bu yalnızca kontroldü. Eklemek için --apply kullan.');
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>prisma.$disconnect());
