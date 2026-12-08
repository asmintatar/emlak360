// İLAN SORGU HAZIRLAMA TESTLERİ
// Node.js'in yerleşik test aracı kullanılır; ek paket gerekmez.
// Çalıştırmak için backend/ klasöründe:
//   node --test src/listings/
const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const {
  PAGE_SIZE,
  PUBLIC_LISTING_SELECT,
  toPublicListing,
  parseListingsQuery,
  buildListingsWhere,
  buildListingsOrderBy,
  buildPagination,
  parseListingId,
} = require("./listingsQuery");

// Geçerli bir isteği doğrulayıp "where" koşulunu döndürür
function whereFor(query) {
  const result = parseListingsQuery(query);
  assert.equal(result.ok, true, result.message);
  return buildListingsWhere(result.data);
}

function rejects(query, messagePart) {
  const result = parseListingsQuery(query);
  assert.equal(result.ok, false, "istek reddedilmeliydi");
  if (messagePart) assert.match(result.message, new RegExp(messagePart));
}

describe("İstek doğrulama", () => {
  test("BE-01 parametresiz istek geçerli, varsayılanlar uygulanır", () => {
    const result = parseListingsQuery({});
    assert.equal(result.ok, true);
    assert.equal(result.data.sort, "newest");
    assert.equal(result.data.page, 1);
  });

  test("BE-02 boş metinler gönderilmemiş sayılır", () => {
    const result = parseListingsQuery({ city: "", minPrice: "", search: "   " });
    assert.equal(result.ok, true);
    assert.equal(result.data.city, undefined);
    assert.equal(result.data.minPrice, undefined);
    assert.equal(result.data.search, undefined);
  });

  test("BE-03 sayısal metinler sayıya çevrilir", () => {
    const result = parseListingsQuery({ minPrice: "1000000", maxArea: "200", page: "2" });
    assert.equal(result.data.minPrice, 1000000);
    assert.equal(result.data.maxArea, 200);
    assert.equal(result.data.page, 2);
  });

  test("BE-04 harf içeren fiyat reddedilir", () => rejects({ minPrice: "abc" }, "geçerli bir sayı"));
  test("BE-05 negatif fiyat reddedilir", () => rejects({ maxPrice: "-5" }, "negatif"));
  test("BE-06 ondalıklı fiyat ve metrekare kabul edilir (modelde Decimal/Float)", () => {
    const result = parseListingsQuery({ minPrice: "1500000.50", minArea: "10.5" });
    assert.equal(result.ok, true);
    assert.equal(result.data.minPrice, 1500000.5);
    assert.equal(result.data.minArea, 10.5);
  });
  test("BE-07 aşırı büyük sayı reddedilir (Decimal(15,2) taşması)", () => rejects({ maxPrice: "99999999999999" }, "çok büyük"));
  test("BE-08 minimum fiyat > maksimum fiyat reddedilir", () => rejects({ minPrice: "5", maxPrice: "1" }, "Minimum fiyat"));
  test("BE-09 minimum m² > maksimum m² reddedilir", () => rejects({ minArea: "300", maxArea: "100" }, "Minimum metrekare"));
  test("BE-10 100 karakterden uzun arama reddedilir", () => rejects({ search: "a".repeat(101) }, "100 karakter"));
  test("BE-11 bilinmeyen ilan tipi reddedilir", () => rejects({ listingType: "GIFT" }, "İlan tipi"));
  test("BE-12 bilinmeyen gayrimenkul türü reddedilir", () => rejects({ propertyType: "CASTLE" }, "Gayrimenkul"));
  test("BE-12b ilan formundaki türler kabul edilir", () => {
    for (const propertyType of ["APARTMENT", "VILLA", "LAND", "OFFICE"]) {
      assert.equal(parseListingsQuery({ propertyType }).ok, true, propertyType);
    }
  });
  test("BE-13 aynı parametre iki kez gönderilirse reddedilir", () => rejects({ city: ["İzmir", "Ankara"] }));

  test("BE-14 bilinmeyen sıralama varsayılana döner", () => {
    assert.equal(parseListingsQuery({ sort: "random" }).data.sort, "newest");
  });

  test("BE-15 geçersiz sayfa numarası 1'e döner", () => {
    for (const page of ["abc", "0", "-3", "1.5"]) {
      assert.equal(parseListingsQuery({ page }).data.page, 1, `page=${page}`);
    }
  });

  test("BE-16 tanımsız parametreler yok sayılır", () => {
    const result = parseListingsQuery({ status: "PENDING", pageSize: "1000" });
    assert.equal(result.ok, true);
    assert.equal(result.data.status, undefined);
    assert.equal(result.data.pageSize, undefined);
  });
});

describe("Sorgu koşulu (where)", () => {
  test("BE-17 her zaman yalnızca onaylı ilanlar", () => {
    assert.deepEqual(whereFor({}), { status: "APPROVED" });
  });

  test("BE-18 kullanıcı status göndererek gizli ilanları isteyemez", () => {
    assert.equal(whereFor({ status: "PENDING" }).status, "APPROVED");
  });

  test("BE-19 arama başlık VEYA açıklamada, harf duyarsız", () => {
    assert.deepEqual(whereFor({ search: " deniz " }).OR, [
      { title: { contains: "deniz", mode: "insensitive" } },
      { description: { contains: "deniz", mode: "insensitive" } },
    ]);
  });

  test("BE-20 il ve ilçe harf duyarsız tam eşleşme", () => {
    const where = whereFor({ city: "izmir", district: "konak" });
    assert.deepEqual(where.city, { equals: "izmir", mode: "insensitive" });
    assert.deepEqual(where.district, { equals: "konak", mode: "insensitive" });
  });

  test("BE-21 fiyat aralığı ve tek taraflı metrekare", () => {
    const where = whereFor({ minPrice: "1000000", maxPrice: "5000000", minArea: "100" });
    assert.deepEqual(where.price, { gte: 1000000, lte: 5000000 });
    assert.deepEqual(where.area, { gte: 100 });
  });

  test("BE-22 sıfır geçerli bir sınırdır (yok sayılmaz)", () => {
    assert.deepEqual(whereFor({ minPrice: "0" }).price, { gte: 0 });
  });

  test("BE-23 çoklu filtre birlikte uygulanır", () => {
    assert.deepEqual(whereFor({ city: "İzmir", listingType: "RENT", propertyType: "OFFICE", roomCount: "2+1" }), {
      status: "APPROVED",
      city: { equals: "İzmir", mode: "insensitive" },
      listingType: "RENT",
      propertyType: "OFFICE",
      roomCount: "2+1",
    });
  });
});

describe("Sıralama", () => {
  test("BE-24 her seçenek ikinci ölçüt olarak id kullanır (kararlı sıralama)", () => {
    assert.deepEqual(buildListingsOrderBy("newest"), [{ createdAt: "desc" }, { id: "desc" }]);
    assert.deepEqual(buildListingsOrderBy("oldest"), [{ createdAt: "asc" }, { id: "asc" }]);
    assert.deepEqual(buildListingsOrderBy("price_asc"), [{ price: "asc" }, { id: "asc" }]);
    assert.deepEqual(buildListingsOrderBy("price_desc"), [{ price: "desc" }, { id: "desc" }]);
  });
});

describe("Sayfalama", () => {
  test("BE-25 8 ilan, 1. sayfa", () => {
    assert.deepEqual(buildPagination(8, 1), { page: 1, pageSize: PAGE_SIZE, total: 8, totalPages: 2, skip: 0, take: 6 });
  });

  test("BE-26 8 ilan, 2. sayfa 7. ilandan başlar", () => {
    assert.equal(buildPagination(8, 2).skip, 6);
  });

  test("BE-27 olmayan sayfa son sayfaya çekilir", () => {
    const pagination = buildPagination(8, 99);
    assert.equal(pagination.page, 2);
    assert.equal(pagination.skip, 6);
  });

  test("BE-28 sonuç yoksa 1 sayfa, hata yok", () => {
    assert.deepEqual(buildPagination(0, 5), { page: 1, pageSize: 6, total: 0, totalPages: 1, skip: 0, take: 6 });
  });
});

describe("İlan numarası", () => {
  test("BE-29 geçerli numaralar", () => {
    assert.equal(parseListingId("1"), 1);
    assert.equal(parseListingId("2147483647"), 2147483647);
  });

  test("BE-30 geçersiz numaralar reddedilir", () => {
    for (const raw of ["abc", "0", "-1", "1.5", "1e3", "01", " 7", "", "2147483648", undefined]) {
      assert.equal(parseListingId(raw), null, `id=${JSON.stringify(raw)}`);
    }
  });
});

describe("Gizlilik", () => {
  test("BE-31 yanıt alanlarında gizli bilgi yok", () => {
    for (const field of ["status", "userId", "updatedAt", "address"]) {
      assert.equal(PUBLIC_LISTING_SELECT[field], undefined, field);
    }
    assert.deepEqual(PUBLIC_LISTING_SELECT.user, { select: { id: true, name: true } });
    assert.deepEqual(PUBLIC_LISTING_SELECT.images.select, { id: true, url: true });
  });

  test("BE-32 Decimal fiyat sayıya çevrilir, diğer alanlar korunur", () => {
    // Prisma Decimal nesnesi gibi davranan sahte değer (toString ile metin verir)
    const decimalLike = { toString: () => "7250000.5", valueOf: () => "7250000.5" };
    assert.deepEqual(toPublicListing({ id: 1, price: decimalLike }), { id: 1, price: 7250000.5 });
    assert.deepEqual(toPublicListing({ id: 2, price: "28000" }), { id: 2, price: 28000 });
  });
});
