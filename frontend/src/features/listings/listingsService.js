// İLAN VERİ SERVİSİ (GEÇİCİ: örnek veriyle çalışır)
// Backend hazır olduğunda yalnızca bu dosyanın içi fetch() ile değişecek.
// Sayfalar bu fonksiyonları çağırdığı için onların kodu değişmeyecek.
import { mockListings } from './mockListings.js'

export const PAGE_SIZE = 6

// Ağ gecikmesini taklit eder (yükleniyor durumunu test edebilmek için)
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Hata türü: ekranda doğru mesajı göstermek için durum kodunu da taşır
export class ListingError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

// Türkçe büyük/küçük harf duyarsız karşılaştırma (İ/i, I/ı)
function normalize(text) {
  return String(text ?? '').toLocaleLowerCase('tr-TR').trim()
}

// Boş değer -> null, geçersiz veya negatif sayı -> hata
function toNumber(value, label) {
  if (value === undefined || value === null || value === '') return null
  const number = Number(value)
  if (!Number.isFinite(number) || number < 0) {
    throw new ListingError(`${label} geçerli bir sayı olmalı.`, 400)
  }
  return number
}

function checkRange(min, max, label) {
  if (min !== null && max !== null && min > max) {
    throw new ListingError(`Minimum ${label}, maksimum ${label} değerinden büyük olamaz.`, 400)
  }
}

const SORTERS = {
  newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  oldest: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
  price_asc: (a, b) => a.price - b.price,
  price_desc: (a, b) => b.price - a.price,
}

export async function fetchListings(params = {}) {
  await wait(300)

  // 1) Girdileri doğrula
  const search = normalize(params.search)
  if (search.length > 100) {
    throw new ListingError('Arama metni en fazla 100 karakter olabilir.', 400)
  }
  const minPrice = toNumber(params.minPrice, 'Minimum fiyat')
  const maxPrice = toNumber(params.maxPrice, 'Maksimum fiyat')
  const minArea = toNumber(params.minArea, 'Minimum metrekare')
  const maxArea = toNumber(params.maxArea, 'Maksimum metrekare')
  checkRange(minPrice, maxPrice, 'fiyat')
  checkRange(minArea, maxArea, 'metrekare')
  const sort = SORTERS[params.sort] ? params.sort : 'newest'

  // 2) Yalnızca onaylı ilanlar herkese açıktır
  let results = mockListings.filter((listing) => listing.status === 'APPROVED')

  // 3) Arama ve filtreler (hepsi birlikte uygulanır)
  if (search) {
    results = results.filter((l) => normalize(`${l.title} ${l.description}`).includes(search))
  }
  if (params.city) results = results.filter((l) => normalize(l.city) === normalize(params.city))
  if (params.district) results = results.filter((l) => normalize(l.district) === normalize(params.district))
  if (params.listingType) results = results.filter((l) => l.listingType === params.listingType)
  if (params.propertyType) results = results.filter((l) => l.propertyType === params.propertyType)
  if (params.roomCount) results = results.filter((l) => l.roomCount === params.roomCount)
  if (minPrice !== null) results = results.filter((l) => l.price >= minPrice)
  if (maxPrice !== null) results = results.filter((l) => l.price <= maxPrice)
  if (minArea !== null) results = results.filter((l) => l.squareMeters >= minArea)
  if (maxArea !== null) results = results.filter((l) => l.squareMeters <= maxArea)

  // 4) Sıralama (orijinal diziyi bozmamak için kopyası sıralanır)
  results = [...results].sort(SORTERS[sort])

  // 5) Sayfalama
  const total = results.length
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const requestedPage = Number.parseInt(params.page, 10) || 1
  const page = Math.min(Math.max(1, requestedPage), totalPages)
  const start = (page - 1) * PAGE_SIZE

  return {
    listings: results.slice(start, start + PAGE_SIZE),
    pagination: { page, pageSize: PAGE_SIZE, total, totalPages },
  }
}

export async function fetchListingById(id) {
  await wait(200)
  const numericId = Number(id)
  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw new ListingError('Geçersiz ilan numarası.', 400)
  }
  // Onaylanmamış ilan da "bulunamadı" olarak döner (varlığı sızdırılmaz)
  const listing = mockListings.find((l) => l.id === numericId && l.status === 'APPROVED')
  if (!listing) {
    throw new ListingError('İlan bulunamadı veya yayında değil.', 404)
  }
  return { listing }
}