// İLAN LİSTELEME — İSTEK DOĞRULAMA VE SORGU HAZIRLAMA
// Bu dosya veritabanına dokunmaz; yalnızca gelen isteği doğrular ve
// Prisma'ya gönderilecek sorgu nesnelerini hazırlar (saf fonksiyonlar).
// Böylece Listing modeli olmadan da test edilebilir.
// Model: Yağız'ın Listing modeli (backend/prisma/schema.prisma)
// Sözleşme: docs/architecture/API_CONTRACT.md (genel ilan listeleme bölümü)
const { z } = require("zod");

const PAGE_SIZE = 6;
const MAX_SEARCH_LENGTH = 100;
// PostgreSQL "integer" üst sınırı (ilan numarası ve sayfa için)
const MAX_INT = 2147483647;
// Listing.price: Decimal(15, 2) -> en fazla 9.999.999.999.999,99
const MAX_PRICE = 9999999999999.99;
// Listing.area: Float; makul bir üst sınır (aşırı büyük girdileri reddetmek için)
const MAX_AREA = 10000000;

// Yağız'ın ilan formundaki değerlerle aynı (ListingManagement.jsx)
const LISTING_TYPES = ["SALE", "RENT"];
const PROPERTY_TYPES = ["APARTMENT", "VILLA", "LAND", "OFFICE"];
const SORT_OPTIONS = ["newest", "oldest", "price_asc", "price_desc"];

// Herkese açık yanıtta yer alacak alanlar (beyaz liste).
// status, userId, updatedAt, açık adres (address) ve ilan sahibinin e-postası BİLEREK yoktur.
const PUBLIC_LISTING_SELECT = {
  id: true,
  title: true,
  description: true,
  price: true,
  listingType: true,
  propertyType: true,
  city: true,
  district: true,
  area: true,
  roomCount: true,
  createdAt: true,
  user: { select: { id: true, name: true } },
  images: { select: { id: true, url: true }, orderBy: { id: "asc" } },
};

// Prisma Decimal alanı JSON'da metin ("7250000") olarak döner; ön yüz sayı bekler.
// Fiyat üst sınırı (MAX_PRICE) JavaScript sayılarının hassas aralığındadır.
function toPublicListing(listing) {
  return { ...listing, price: listing.price === null || listing.price === undefined ? null : Number(listing.price) };
}

// Boş metin ("?city=") gönderilmemiş sayılır
const emptyToUndefined = (value) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalText = (label, max) =>
  z.preprocess(
    emptyToUndefined,
    z
      .string({ error: `${label} metin olmalı.` })
      .trim()
      .max(max, { error: `${label} en fazla ${max} karakter olabilir.` })
      .optional()
  );

// Fiyat ve metrekare modelde ondalıklı olabildiği için ondalıklı filtre değerleri kabul edilir
const optionalAmount = (label, max) =>
  z.preprocess(
    emptyToUndefined,
    z.coerce
      .number({ error: `${label} geçerli bir sayı olmalı.` })
      .finite({ error: `${label} geçerli bir sayı olmalı.` })
      .min(0, { error: `${label} negatif olamaz.` })
      .max(max, { error: `${label} çok büyük.` })
      .optional()
  );

const optionalEnum = (label, values) =>
  z.preprocess(
    emptyToUndefined,
    z.enum(values, { error: `${label} geçersiz.` }).optional()
  );

const listingsQuerySchema = z
  .object({
    search: optionalText("Arama metni", MAX_SEARCH_LENGTH),
    city: optionalText("İl", 60),
    district: optionalText("İlçe", 60),
    roomCount: optionalText("Oda sayısı", 10),
    listingType: optionalEnum("İlan tipi", LISTING_TYPES),
    propertyType: optionalEnum("Gayrimenkul türü", PROPERTY_TYPES),
    minPrice: optionalAmount("Minimum fiyat", MAX_PRICE),
    maxPrice: optionalAmount("Maksimum fiyat", MAX_PRICE),
    minArea: optionalAmount("Minimum metrekare", MAX_AREA),
    maxArea: optionalAmount("Maksimum metrekare", MAX_AREA),
    // Bilinmeyen sıralama veya geçersiz sayfa hata değildir; varsayılana döner
    // (ön yüzdeki örnek veri servisiyle aynı davranış).
    sort: z.enum(SORT_OPTIONS).catch("newest"),
    page: z.coerce.number().int().min(1).max(MAX_INT).catch(1),
  })
  .superRefine((data, ctx) => {
    if (data.minPrice !== undefined && data.maxPrice !== undefined && data.minPrice > data.maxPrice) {
      ctx.addIssue({ code: "custom", path: ["minPrice"], message: "Minimum fiyat, maksimum fiyat değerinden büyük olamaz." });
    }
    if (data.minArea !== undefined && data.maxArea !== undefined && data.minArea > data.maxArea) {
      ctx.addIssue({ code: "custom", path: ["minArea"], message: "Minimum metrekare, maksimum metrekare değerinden büyük olamaz." });
    }
  });

// İstek parametrelerini doğrular.
// Başarılıysa { ok: true, data }, değilse { ok: false, message } döner.
function parseListingsQuery(query) {
  const result = listingsQuerySchema.safeParse(query ?? {});
  if (!result.success) {
    return { ok: false, message: result.error.issues[0]?.message ?? "Geçersiz arama parametreleri." };
  }
  return { ok: true, data: result.data };
}

// "Büyük/küçük harf duyarsız tam eşleşme" koşulu.
// DİKKAT: PostgreSQL'in harf duyarsız karşılaştırması Türkçe İ/ı/I/i dönüşümlerini
// veritabanı ayarına göre farklı yapabilir ("istanbul" ↔ "İstanbul").
// Listing modeli geldiğinde gerçek veritabanında test edilmelidir (test belgesi API-05).
const equalsInsensitive = (value) => ({ equals: value, mode: "insensitive" });

function rangeFilter(min, max) {
  if (min === undefined && max === undefined) return undefined;
  return {
    ...(min !== undefined && { gte: min }),
    ...(max !== undefined && { lte: max }),
  };
}

// Doğrulanmış parametrelerden Prisma "where" koşulunu üretir.
// status: APPROVED her zaman eklenir; kullanıcı girdisi bunu değiştiremez.
function buildListingsWhere(data) {
  const where = { status: "APPROVED" };

  if (data.search) {
    where.OR = [
      { title: { contains: data.search, mode: "insensitive" } },
      { description: { contains: data.search, mode: "insensitive" } },
    ];
  }
  if (data.city) where.city = equalsInsensitive(data.city);
  if (data.district) where.district = equalsInsensitive(data.district);
  if (data.roomCount) where.roomCount = data.roomCount;
  if (data.listingType) where.listingType = data.listingType;
  if (data.propertyType) where.propertyType = data.propertyType;

  const price = rangeFilter(data.minPrice, data.maxPrice);
  if (price) where.price = price;
  const area = rangeFilter(data.minArea, data.maxArea);
  if (area) where.area = area;

  return where;
}

// Sıralama. İkinci ölçüt (id), eşit değerli ilanların sayfalar arasında
// kaymasını / iki sayfada birden görünmesini engeller (kararlı sıralama).
const ORDER_BY = {
  newest: [{ createdAt: "desc" }, { id: "desc" }],
  oldest: [{ createdAt: "asc" }, { id: "asc" }],
  price_asc: [{ price: "asc" }, { id: "asc" }],
  price_desc: [{ price: "desc" }, { id: "desc" }],
};

function buildListingsOrderBy(sort) {
  return ORDER_BY[sort] ?? ORDER_BY.newest;
}

// Toplam kayıt sayısına göre sayfa bilgisini hesaplar.
// İstenen sayfa son sayfadan büyükse son sayfaya çekilir.
function buildPagination(total, requestedPage) {
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, requestedPage), totalPages);
  return {
    page,
    pageSize: PAGE_SIZE,
    total,
    totalPages,
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  };
}

// "/api/listings/:id" parametresini doğrular. Geçerliyse sayı, değilse null döner.
// Yalnızca rakamlardan oluşan, 1 ile MAX_INT arasındaki değerler kabul edilir
// ("1e3", "01.5", "-2", " 7" gibi değerler reddedilir).
function parseListingId(raw) {
  if (typeof raw !== "string" || !/^[1-9]\d*$/.test(raw)) return null;
  const id = Number(raw);
  return id <= MAX_INT ? id : null;
}

module.exports = {
  PAGE_SIZE,
  PUBLIC_LISTING_SELECT,
  toPublicListing,
  parseListingsQuery,
  buildListingsWhere,
  buildListingsOrderBy,
  buildPagination,
  parseListingId,
};
