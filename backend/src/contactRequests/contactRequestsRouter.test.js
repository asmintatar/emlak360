// İLETİŞİM İSTEKLERİ API ROTA TESTLERİ (sahte veritabanıyla)
// favoritesRouter.test.js ile aynı yapı: geçici portta gerçek Express sunucusu,
// gerçek HTTP istekleri, bellekte çalışan sahte "prisma".
// Çalıştırmak için backend/ klasöründe:
//   node --test src/contactRequests/contactRequestsRouter.test.js
const { describe, test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { createContactRequestsRouter, HOURLY_LIMIT } = require("./contactRequestsRouter");

// Kullanıcılar: 1 = ilan sahibi (Ayşe), 2 = alıcı aday (Leyla), 3 = başka biri (Can)
const USERS = {
  1: { id: 1, name: "Ayşe Yılmaz", email: "ayse@example.com" },
  2: { id: 2, name: "Leyla Erdemir", email: "leyla@example.com" },
  3: { id: 3, name: "Can Demir", email: "can@example.com" },
};

// İlanlar: 10 ve 11 Ayşe'nin onaylı ilanları, 12 onay bekliyor
const LISTINGS = {
  10: { id: 10, userId: 1, title: "Deniz Manzaralı Daire", status: "APPROVED" },
  11: { id: 11, userId: 1, title: "Bahçeli Villa", status: "APPROVED" },
  12: { id: 12, userId: 1, title: "Onay Bekleyen Arsa", status: "PENDING" },
};

function fakeRequireAuth(req, res, next) {
  const userId = Number(req.headers["x-test-user"]);
  if (!userId) {
    return res.status(401).json({ message: "Bu işlem için giriş yapmalısınız." });
  }
  req.user = { id: userId, role: "USER" };
  next();
}

let rows;
let nextId;
let clock;
let failNext;

const fakePrisma = {
  listing: {
    async findFirst({ where }) {
      const listing = LISTINGS[where.id];
      return listing && listing.status === where.status ? { id: listing.id, userId: listing.userId } : null;
    },
  },
  contactRequest: {
    async count({ where }) {
      return rows.filter((row) =>
        row.senderId === where.senderId
        && (where.listingId === undefined || row.listingId === where.listingId)
        && row.createdAt >= where.createdAt.gte).length;
    },
    async create({ data }) {
      const row = { id: nextId++, ...data, createdAt: new Date(clock) };
      rows.push(row);
      return { id: row.id, listingId: row.listingId, message: row.message, createdAt: row.createdAt };
    },
    async findMany({ where, select }) {
      if (failNext) throw new Error("veritabanı kapalı");
      return rows
        .filter((row) => (where.listing
          ? LISTINGS[row.listingId].userId === where.listing.userId
          : row.senderId === where.senderId))
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((row) => {
          const result = {
            id: row.id,
            message: row.message,
            createdAt: row.createdAt,
            listing: { id: row.listingId, title: LISTINGS[row.listingId].title },
          };
          if (select.sender) result.sender = USERS[row.senderId];
          return result;
        });
    },
  },
};

let server;
let baseUrl;

before(async () => {
  const app = express();
  app.use(express.json());
  app.use(
    "/api/contact-requests",
    createContactRequestsRouter(fakePrisma, fakeRequireAuth, { now: () => new Date(clock) }),
  );
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api/contact-requests`;
});

after(() => server.close());

beforeEach(() => {
  rows = [];
  nextId = 1;
  clock = new Date("2026-12-09T10:00:00Z").getTime();
  failNext = false;
});

const HOUR = 60 * 60 * 1000;
const VALID = "Merhaba, ilanınızla ilgileniyorum. Hafta sonu görebilir miyim?";

function api(path, { user, method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (user) headers["x-test-user"] = String(user);
  return fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const send = (user, listingId, message = VALID) => api("", { user, method: "POST", body: { listingId, message } });

describe("İletişim: oturum kontrolü", () => {
  test("giriş yapmadan istek gönderilemez (401)", async () => {
    const res = await api("", { method: "POST", body: { listingId: 10, message: VALID } });
    assert.equal(res.status, 401);
    assert.equal(rows.length, 0);
  });

  test("giriş yapmadan gelen/gönderilen istekler görüntülenemez (401)", async () => {
    assert.equal((await api("/received")).status, 401);
    assert.equal((await api("/sent")).status, 401);
  });
});

describe("İletişim: gönderme", () => {
  test("geçerli istek ilan sahibine gönderilir (201)", async () => {
    const res = await send(2, 10);
    const data = await res.json();
    assert.equal(res.status, 201);
    assert.equal(data.contactRequest.listingId, 10);
    assert.deepEqual(rows.map((row) => [row.senderId, row.listingId]), [[2, 10]]);
  });

  test("gönderen istek gövdesinden değil oturumdan alınır", async () => {
    const res = await api("", { user: 2, method: "POST", body: { listingId: 10, message: VALID, senderId: 3 } });
    assert.equal(res.status, 201);
    assert.equal(rows[0].senderId, 2);
  });

  test("mesaj kaydedilmeden önce baştaki/sondaki boşluklar temizlenir", async () => {
    await send(2, 10, `   ${VALID}   `);
    assert.equal(rows[0].message, VALID);
  });

  for (const [label, message] of [
    ["boş mesaj", ""],
    ["sadece boşluk", "          "],
    ["10 karakterden kısa", "Merhaba"],
    ["1000 karakterden uzun", "a".repeat(1001)],
    ["metin olmayan mesaj", 12345678901],
  ]) {
    test(`${label} reddedilir (400)`, async () => {
      const res = await send(2, 10, message);
      const data = await res.json();
      assert.equal(res.status, 400);
      assert.match(data.message, /Mesaj 10 ile 1000 karakter/);
      assert.equal(rows.length, 0);
    });
  }

  test("geçersiz ilan numarası reddedilir (400)", async () => {
    const res = await api("", { user: 2, method: "POST", body: { listingId: "10", message: VALID } });
    assert.equal(res.status, 400);
  });

  test("kendi ilanına istek gönderilemez (403)", async () => {
    const res = await send(1, 10);
    assert.equal(res.status, 403);
    assert.equal(rows.length, 0);
  });

  test("onay bekleyen ilana istek gönderilemez (404)", async () => {
    const res = await send(2, 12);
    assert.equal(res.status, 404);
  });

  test("olmayan ilana istek gönderilemez (404)", async () => {
    const res = await send(2, 999);
    assert.equal(res.status, 404);
  });
});

describe("İletişim: spam kontrolü", () => {
  test("aynı ilana 24 saat içinde ikinci istek gönderilemez (429)", async () => {
    await send(2, 10);
    clock += 23 * HOUR;
    const res = await send(2, 10);
    assert.equal(res.status, 429);
    assert.equal(rows.length, 1);
  });

  test("24 saat geçtikten sonra aynı ilana tekrar istek gönderilebilir", async () => {
    await send(2, 10);
    clock += 25 * HOUR;
    const res = await send(2, 10);
    assert.equal(res.status, 201);
  });

  test("aynı ilana başka bir kullanıcı istek gönderebilir", async () => {
    await send(2, 10);
    const res = await send(3, 10);
    assert.equal(res.status, 201);
  });

  test(`bir saatte ${HOURLY_LIMIT}'dan fazla istek gönderilemez (429)`, async () => {
    // Son bir saat içinde farklı ilanlara gönderilmiş 10 istek varmış gibi kayıt eklenir.
    for (let i = 0; i < HOURLY_LIMIT; i += 1) {
      rows.push({ id: nextId++, senderId: 2, listingId: 1000 + i, message: VALID, createdAt: new Date(clock - i * 60 * 1000) });
    }
    const res = await send(2, 10);
    assert.equal(res.status, 429);
    assert.match((await res.json()).message, /Çok fazla/);
  });

  test("bir saatten eski istekler saatlik sınıra sayılmaz", async () => {
    for (let i = 0; i < HOURLY_LIMIT; i += 1) {
      rows.push({ id: nextId++, senderId: 2, listingId: 1000 + i, message: VALID, createdAt: new Date(clock - 2 * HOUR) });
    }
    const res = await send(2, 10);
    assert.equal(res.status, 201);
  });
});

describe("İletişim: gelen ve gönderilen istekler", () => {
  test("ilan sahibi gelen istekleri gönderen bilgisiyle görür", async () => {
    await send(2, 10);
    const data = await (await api("/received", { user: 1 })).json();
    assert.equal(data.contactRequests.length, 1);
    assert.equal(data.contactRequests[0].sender.name, "Leyla Erdemir");
    assert.equal(data.contactRequests[0].sender.email, "leyla@example.com");
    assert.equal(data.contactRequests[0].listing.title, "Deniz Manzaralı Daire");
  });

  test("gönderen kendi isteğini gönderilenlerde görür; ilan sahibinin bilgisi dönmez", async () => {
    await send(2, 10);
    const data = await (await api("/sent", { user: 2 })).json();
    assert.equal(data.contactRequests.length, 1);
    assert.equal(data.contactRequests[0].sender, undefined);
    assert.equal(JSON.stringify(data).includes("ayse@example.com"), false);
  });

  test("başka bir kullanıcı bu istekleri göremez", async () => {
    await send(2, 10);
    const received = await (await api("/received", { user: 3 })).json();
    const sent = await (await api("/sent", { user: 3 })).json();
    assert.equal(received.contactRequests.length, 0);
    assert.equal(sent.contactRequests.length, 0);
  });

  test("gönderen, ilan sahibinin gelen kutusunu göremez", async () => {
    await send(2, 10);
    const data = await (await api("/received", { user: 2 })).json();
    assert.equal(data.contactRequests.length, 0);
  });

  test("veritabanı hatasında iç ayrıntı sızdırılmaz (500)", async () => {
    failNext = true;
    const res = await api("/received", { user: 1 });
    assert.equal(res.status, 500);
    assert.equal((await res.json()).message, "Sunucu hatası.");
  });
});
