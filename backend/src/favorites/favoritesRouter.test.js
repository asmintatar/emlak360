// FAVORİ API ROTA TESTLERİ (sahte veritabanıyla)
// Kübra'nın listingsRouter.test.js yapısıyla aynı: gerçek bir Express sunucusu geçici
// bir portta başlatılır, gerçek HTTP istekleri gönderilir, veritabanı yerine sahte
// bir "prisma" nesnesi kullanılır.
// Çalıştırmak için backend/ klasöründe:
//   node --test src/favorites/favoritesRouter.test.js
const { describe, test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { createFavoritesRouter } = require("./favoritesRouter");

// Sahte oturum: "x-test-user" başlığı varsa o kullanıcı giriş yapmış sayılır.
// Gerçek requireAuth gibi oturum yoksa 401 döner.
function fakeRequireAuth(req, res, next) {
  const userId = Number(req.headers["x-test-user"]);
  if (!userId) {
    return res.status(401).json({ message: "Bu işlem için giriş yapmalısınız." });
  }
  req.user = { id: userId, role: "USER" };
  next();
}

const LISTINGS = {
  1: { id: 1, status: "APPROVED" },
  2: { id: 2, status: "PENDING" },
};

// Sahte veritabanı: favori kayıtlarını bellekte tutar, çağrıları kaydeder.
let rows;
let calls;
let failNext;

function prismaError(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

const fakePrisma = {
  listing: {
    async findFirst({ where }) {
      const listing = LISTINGS[where.id];
      return listing && listing.status === where.status ? { id: listing.id } : null;
    },
  },
  favorite: {
    async findMany(args) {
      calls.push(["findMany", args]);
      if (failNext) throw new Error("veritabanı kapalı");
      return rows
        .filter((row) => row.userId === args.where.userId)
        .map((row) => ({
          listingId: row.listingId,
          createdAt: row.createdAt,
          listing: { id: row.listingId, title: `İlan ${row.listingId}`, price: "7250000.00", images: [] },
        }));
    },
    async create({ data }) {
      calls.push(["create", data]);
      if (!LISTINGS[data.listingId]) throw prismaError("P2003");
      if (rows.some((row) => row.userId === data.userId && row.listingId === data.listingId)) {
        throw prismaError("P2002");
      }
      const row = { ...data, createdAt: new Date("2026-12-01T10:00:00Z") };
      rows.push(row);
      return { listingId: row.listingId, createdAt: row.createdAt };
    },
    async deleteMany({ where }) {
      calls.push(["deleteMany", where]);
      const before = rows.length;
      rows = rows.filter((row) => !(row.userId === where.userId && row.listingId === where.listingId));
      return { count: before - rows.length };
    },
  },
};

let server;
let baseUrl;

before(async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/favorites", createFavoritesRouter(fakePrisma, fakeRequireAuth));
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api/favorites`;
});

after(() => server.close());

beforeEach(() => {
  rows = [];
  calls = [];
  failNext = false;
});

function api(path, { user, method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (user) headers["x-test-user"] = String(user);
  return fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

describe("Favoriler: oturum kontrolü", () => {
  test("giriş yapmadan favori eklenemez (401)", async () => {
    const res = await api("", { method: "POST", body: { listingId: 1 } });
    assert.equal(res.status, 401);
    assert.equal(calls.length, 0, "veritabanına hiç gidilmemeli");
  });

  test("giriş yapmadan favoriler listelenemez (401)", async () => {
    const res = await api("");
    assert.equal(res.status, 401);
  });
});

describe("Favoriler: ekleme", () => {
  test("onaylı ilan favorilere eklenir (201)", async () => {
    const res = await api("", { user: 7, method: "POST", body: { listingId: 1 } });
    assert.equal(res.status, 201);
    assert.deepEqual(rows.map((row) => [row.userId, row.listingId]), [[7, 1]]);
  });

  test("istek gövdesindeki userId yok sayılır, kimlik oturumdan alınır", async () => {
    const res = await api("", { user: 7, method: "POST", body: { listingId: 1, userId: 99 } });
    assert.equal(res.status, 201);
    assert.equal(rows[0].userId, 7);
  });

  test("aynı ilan ikinci kez eklenemez (409)", async () => {
    await api("", { user: 7, method: "POST", body: { listingId: 1 } });
    const res = await api("", { user: 7, method: "POST", body: { listingId: 1 } });
    assert.equal(res.status, 409);
    assert.equal(rows.length, 1);
  });

  test("onay bekleyen ilan favorilenemez (404)", async () => {
    const res = await api("", { user: 7, method: "POST", body: { listingId: 2 } });
    assert.equal(res.status, 404);
    assert.equal(rows.length, 0);
  });

  test("olmayan ilan favorilenemez (404)", async () => {
    const res = await api("", { user: 7, method: "POST", body: { listingId: 999 } });
    assert.equal(res.status, 404);
  });

  for (const listingId of [0, -3, 1.5, "1", true, null]) {
    test(`geçersiz listingId reddedilir (${JSON.stringify(listingId)} -> 400)`, async () => {
      const res = await api("", { user: 7, method: "POST", body: { listingId } });
      assert.equal(res.status, 400);
    });
  }
});

describe("Favoriler: listeleme", () => {
  test("kullanıcı yalnızca kendi favorilerini görür", async () => {
    await api("", { user: 7, method: "POST", body: { listingId: 1 } });
    const own = await (await api("", { user: 7 })).json();
    const other = await (await api("", { user: 8 })).json();

    assert.equal(own.favorites.length, 1);
    assert.equal(other.favorites.length, 0);
  });

  test("fiyat metin yerine sayı olarak döner", async () => {
    await api("", { user: 7, method: "POST", body: { listingId: 1 } });
    const data = await (await api("", { user: 7 })).json();
    assert.equal(data.favorites[0].listing.price, 7250000);
  });

  test("/ids yalnızca ilan numaralarını döner", async () => {
    await api("", { user: 7, method: "POST", body: { listingId: 1 } });
    const data = await (await api("/ids", { user: 7 })).json();
    assert.deepEqual(data, { listingIds: [1] });
  });

  test("veritabanı hatasında iç ayrıntı sızdırılmaz (500)", async () => {
    failNext = true;
    const res = await api("", { user: 7 });
    const data = await res.json();
    assert.equal(res.status, 500);
    assert.equal(data.message, "Sunucu hatası.");
  });
});

describe("Favoriler: çıkarma", () => {
  test("favoriden çıkarılır (200)", async () => {
    await api("", { user: 7, method: "POST", body: { listingId: 1 } });
    const res = await api("/1", { user: 7, method: "DELETE" });
    assert.equal(res.status, 200);
    assert.equal(rows.length, 0);
  });

  test("başka kullanıcının favorisi silinemez (404, kayıt yerinde kalır)", async () => {
    await api("", { user: 7, method: "POST", body: { listingId: 1 } });
    const res = await api("/1", { user: 8, method: "DELETE" });
    assert.equal(res.status, 404);
    assert.equal(rows.length, 1);
  });

  test("geçersiz ilan numarası reddedilir (400)", async () => {
    const res = await api("/abc", { user: 7, method: "DELETE" });
    assert.equal(res.status, 400);
  });
});
