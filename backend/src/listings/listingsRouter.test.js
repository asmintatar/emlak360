// İLAN API ROTA TESTLERİ (sahte veritabanıyla)
// Gerçek bir Express sunucusu geçici bir portta başlatılır ve gerçek HTTP
// istekleri gönderilir. Veritabanı yerine, çağrıları kaydeden sahte bir
// "prisma" nesnesi verilir; böylece Listing modeli olmadan test edilebilir.
// Çalıştırmak için backend/ klasöründe:
//   node --test src/listings/
const { describe, test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { createListingsRouter } = require("./listingsRouter");

// Veritabanından gelen hâl: Prisma Decimal fiyatı JSON'da metin olurdu
const dbListing = {
  id: 1,
  title: "Deniz Manzaralı Modern Daire",
  price: "7250000",
  area: 155,
  user: { id: 2, name: "Ayşe Yılmaz" },
  images: [{ id: 1, url: "/uploads/listings/a.jpg" }],
};
// API'nin döndürmesi beklenen hâl: fiyat sayı
const sampleListing = { ...dbListing, price: 7250000 };

// Sahte veritabanı: her testte davranışı değiştirilebilir, çağrıları kaydeder
const fakeDb = {
  calls: [],
  total: 8,
  rows: [dbListing],
  detail: dbListing,
  fail: false,
};

const fakePrisma = {
  listing: {
    async count(args) {
      fakeDb.calls.push(["count", args]);
      if (fakeDb.fail) throw new Error("veritabanı kapalı");
      return fakeDb.total;
    },
    async findMany(args) {
      fakeDb.calls.push(["findMany", args]);
      return fakeDb.rows;
    },
    async findFirst(args) {
      fakeDb.calls.push(["findFirst", args]);
      if (fakeDb.fail) throw new Error("veritabanı kapalı");
      return fakeDb.detail;
    },
  },
};

let server;
let baseUrl;

before(async () => {
  const app = express();
  app.use("/api/listings", createListingsRouter(fakePrisma));
  await new Promise((resolve) => {
    server = app.listen(0, resolve); // 0: boş bir port seç
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api/listings`;
});

after(() => server.close());

beforeEach(() => {
  Object.assign(fakeDb, { calls: [], total: 8, rows: [dbListing], detail: dbListing, fail: false });
});

// Testlerde 500 hatasının konsola yazdığı beklenen mesajı gizler
async function quietly(fn) {
  const original = console.error;
  console.error = () => {};
  try {
    return await fn();
  } finally {
    console.error = original;
  }
}

async function get(path) {
  const response = await fetch(baseUrl + path);
  return { status: response.status, body: await response.json() };
}

const callArgs = (name) => fakeDb.calls.find(([call]) => call === name)?.[1];

describe("GET /api/listings", () => {
  test("RT-01 başarılı yanıt: ilanlar ve sayfa bilgisi", async () => {
    const { status, body } = await get("");
    assert.equal(status, 200);
    assert.deepEqual(body.listings, [sampleListing]);
    assert.deepEqual(body.pagination, { page: 1, pageSize: 6, total: 8, totalPages: 2 });
  });

  test("RT-02 veritabanına yalnızca onaylı ilanlar sorulur", async () => {
    await get("?status=PENDING");
    assert.equal(callArgs("count").where.status, "APPROVED");
    assert.equal(callArgs("findMany").where.status, "APPROVED");
  });

  test("RT-03 sayım ve listeleme aynı koşulu kullanır", async () => {
    await get("?city=İzmir&listingType=RENT");
    assert.deepEqual(callArgs("count").where, callArgs("findMany").where);
  });

  test("RT-04 sayfalama veritabanında yapılır (skip/take)", async () => {
    const { body } = await get("?page=2");
    assert.equal(callArgs("findMany").skip, 6);
    assert.equal(callArgs("findMany").take, 6);
    assert.equal(body.pagination.page, 2);
  });

  test("RT-05 yanıtta skip/take gibi iç bilgiler yok", async () => {
    const { body } = await get("");
    assert.deepEqual(Object.keys(body.pagination).sort(), ["page", "pageSize", "total", "totalPages"]);
  });

  test("RT-06 yalnızca izinli alanlar seçilir", async () => {
    await get("");
    const { select } = callArgs("findMany");
    assert.equal(select.status, undefined);
    assert.equal(select.userId, undefined);
    assert.deepEqual(select.user, { select: { id: true, name: true } });
    assert.equal(select.address, undefined);
  });

  test("RT-06b fiyat yanıtta sayı olarak döner (Decimal → number)", async () => {
    const { body } = await get("");
    assert.equal(typeof body.listings[0].price, "number");
  });

  test("RT-07 sıralama veritabanına iletilir", async () => {
    await get("?sort=price_desc");
    assert.deepEqual(callArgs("findMany").orderBy, [{ price: "desc" }, { id: "desc" }]);
  });

  test("RT-08 geçersiz parametre 400 ve açıklayıcı mesaj, veritabanına gidilmez", async () => {
    const { status, body } = await get("?minPrice=abc");
    assert.equal(status, 400);
    assert.match(body.message, /geçerli bir sayı/);
    assert.equal(fakeDb.calls.length, 0);
  });

  test("RT-09 min > max 400", async () => {
    const { status } = await get("?minPrice=5&maxPrice=1");
    assert.equal(status, 400);
  });

  test("RT-10 sonuç yoksa 200 ve boş liste", async () => {
    fakeDb.total = 0;
    fakeDb.rows = [];
    const { status, body } = await get("?search=zzzyyy");
    assert.equal(status, 200);
    assert.deepEqual(body.listings, []);
    assert.equal(body.pagination.totalPages, 1);
  });

  test("RT-11 veritabanı hatasında 500, iç ayrıntı sızdırılmaz", async () => {
    fakeDb.fail = true;
    const { status, body } = await quietly(() => get(""));
    assert.equal(status, 500);
    assert.deepEqual(body, { message: "Sunucu hatası." });
  });
});

describe("GET /api/listings/:id", () => {
  test("RT-12 geçerli ilan 200", async () => {
    const { status, body } = await get("/1");
    assert.equal(status, 200);
    assert.deepEqual(body.listing, sampleListing);
  });

  test("RT-13 yalnızca onaylı ilan aranır, izinli alanlarla", async () => {
    await get("/1");
    const args = callArgs("findFirst");
    assert.deepEqual(args.where, { id: 1, status: "APPROVED" });
    assert.equal(args.select.status, undefined);
  });

  test("RT-14 geçersiz numara 400, veritabanına gidilmez", async () => {
    for (const id of ["abc", "0", "-1", "1.5", "99999999999"]) {
      fakeDb.calls = [];
      const { status, body } = await get(`/${id}`);
      assert.equal(status, 400, `id=${id}`);
      assert.equal(body.message, "Geçersiz ilan numarası.");
      assert.equal(fakeDb.calls.length, 0);
    }
  });

  test("RT-15 bulunamayan veya onaysız ilan 404", async () => {
    fakeDb.detail = null;
    const { status, body } = await get("/9");
    assert.equal(status, 404);
    assert.equal(body.message, "İlan bulunamadı veya yayında değil.");
  });

  test("RT-16 veritabanı hatasında 500", async () => {
    fakeDb.fail = true;
    const { status, body } = await quietly(() => get("/1"));
    assert.equal(status, 500);
    assert.deepEqual(body, { message: "Sunucu hatası." });
  });
});
