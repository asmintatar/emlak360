// İLAN VERİ SERVİSİ
// Sayfalar yalnızca fetchListings() ve fetchListingById() çağırır; verinin
// örnek veriden mi gerçek backend'den mi geldiğini bilmez.
import { mockListings } from './mockListings.js'

// VERİ KAYNAĞI ANAHTARI:
//   false -> gerçek backend: GET /api/listings, GET /api/listings/:id
//            (vite.config.js'teki proxy /api ve /uploads isteklerini backend'e yönlendirir)
//   true  -> örnek veri (mockListings.js); backend olmadan arayüzü denemek için.
// Listing modeli develop'a katıldığı için varsayılan gerçek backend'dir.
export const USE_MOCK_DATA = false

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

// ===================== ÖRNEK VERİ KAYNAĞI =====================
// Backend'deki davranışın aynısını taklit eder (backend/src/listings/).

export async function fetchListingsFromMock(params = {}) {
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
  if (minArea !== null) results = results.filter((l) => l.area >= minArea)
  if (maxArea !== null) results = results.filter((l) => l.area <= maxArea)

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

export async function fetchListingByIdFromMock(id) {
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

// ===================== GERÇEK BACKEND KAYNAĞI =====================
// Sözleşme: docs/architecture/LISTINGS_API_TASLAK.md

const API_BASE = '/api/listings'

// Yalnızca dolu parametreleri sorgu metnine çevirir: { city: 'İzmir', page: '' } -> "?city=%C4%B0zmir"
function toQueryString(params) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query.set(key, String(value).trim())
    }
  })
  const text = query.toString()
  return text ? `?${text}` : ''
}

// Üç tür hatayı ayırır; her durumda ekranda anlamlı bir mesaj gösterilebilsin:
//   1) Sunucuya hiç ulaşılamadı (backend kapalı, bağlantı yok) -> status 0
//   2) Sunucu hata döndü (400/404/500)                       -> backend'in mesajı
//   3) Sunucu JSON olmayan / beklenmeyen bir yanıt döndü      -> genel mesaj
async function requestJson(url) {
  let response
  try {
    response = await fetch(url, { headers: { Accept: 'application/json' } })
  } catch {
    throw new ListingError('Sunucuya ulaşılamadı. Lütfen bağlantınızı kontrol edip tekrar deneyin.', 0)
  }

  let body = null
  try {
    body = await response.json()
  } catch {
    // Yanıt JSON değil; aşağıda genel mesaj kullanılır
  }

  if (!response.ok) {
    throw new ListingError(body?.message || 'Sunucuda beklenmeyen bir hata oluştu.', response.status)
  }
  if (body === null) {
    throw new ListingError('Sunucudan beklenmeyen bir yanıt alındı.', response.status)
  }
  return body
}

export async function fetchListingsFromApi(params = {}) {
  const body = await requestJson(API_BASE + toQueryString(params))
  if (!Array.isArray(body.listings) || !body.pagination) {
    throw new ListingError('Sunucudan beklenmeyen bir yanıt alındı.', 500)
  }
  return body
}

export async function fetchListingByIdFromApi(id) {
  const body = await requestJson(`${API_BASE}/${encodeURIComponent(id)}`)
  if (!body.listing) {
    throw new ListingError('Sunucudan beklenmeyen bir yanıt alındı.', 500)
  }
  return body
}

// ===================== SAYFALARIN KULLANDIĞI FONKSİYONLAR =====================

export function fetchListings(params = {}) {
  return USE_MOCK_DATA ? fetchListingsFromMock(params) : fetchListingsFromApi(params)
}

export function fetchListingById(id) {
  return USE_MOCK_DATA ? fetchListingByIdFromMock(id) : fetchListingByIdFromApi(id)
}
