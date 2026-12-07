// İLAN SERVİSİ OTOMATİK TESTLERİ
// Ekibin test aracı Vitest ile çalışır. frontend/ klasöründe:
//   npm test
// Test numaraları docs/quality/LISTELEME_TEST_SENARYOLARI.md ile aynıdır.
import { describe, test } from 'vitest'
import assert from 'node:assert/strict'
// Sahte veri kaynağı doğrudan test edilir (USE_MOCK_DATA değerinden bağımsız)
import {
  ListingError,
  PAGE_SIZE,
  fetchListingByIdFromMock as fetchListingById,
  fetchListingsFromMock as fetchListings,
} from './listingsService.js'
import { firstImageUrl, formatArea, formatPrice } from './listingFormat.js'
import { mockListings } from './mockListings.js'

// Bir isteğin belirli bir durum koduyla reddedildiğini doğrular
async function assertRejects(promise, status) {
  await assert.rejects(promise, (error) => error instanceof ListingError && error.status === status)
}

const approvedCount = mockListings.filter((l) => l.status === 'APPROVED').length

describe('Listeleme ve yayın durumu', () => {
  test('LST-01 yalnızca onaylı ilanlar listelenir', async () => {
    const { listings, pagination } = await fetchListings()
    assert.equal(pagination.total, approvedCount)
    assert.ok(listings.every((l) => l.status === 'APPROVED'))
  })

  test('LST-02 sayfa başına 6 ilan, toplam 2 sayfa', async () => {
    const { listings, pagination } = await fetchListings()
    assert.equal(listings.length, PAGE_SIZE)
    assert.equal(pagination.totalPages, Math.ceil(approvedCount / PAGE_SIZE))
  })

  test('LST-03 varsayılan sıralama en yeni', async () => {
    const { listings } = await fetchListings()
    const dates = listings.map((l) => new Date(l.createdAt).getTime())
    assert.deepEqual(dates, [...dates].sort((a, b) => b - a))
  })
})

describe('Sayfalama', () => {
  test('LST-04 ikinci sayfa kalan ilanları getirir', async () => {
    const { listings } = await fetchListings({ page: 2 })
    assert.equal(listings.length, approvedCount - PAGE_SIZE)
  })

  test('LST-05 olmayan sayfa son sayfaya çekilir', async () => {
    const { pagination } = await fetchListings({ page: 99 })
    assert.equal(pagination.page, pagination.totalPages)
  })
})

describe('Arama', () => {
  test('LST-06 büyük harfli Türkçe arama çalışır', async () => {
    const { listings } = await fetchListings({ search: 'DENİZ' })
    assert.ok(listings.some((l) => l.id === 1))
  })

  test('LST-07 sonuçsuz arama hata vermez', async () => {
    const { listings, pagination } = await fetchListings({ search: 'zzzyyy' })
    assert.equal(pagination.total, 0)
    assert.equal(listings.length, 0)
  })

  test('LST-08 100 karakterden uzun arama reddedilir', async () => {
    await assertRejects(fetchListings({ search: 'a'.repeat(101) }), 400)
  })
})

describe('Filtreleme', () => {
  test('LST-09 il filtresi büyük/küçük harf duyarsız', async () => {
    const { listings, pagination } = await fetchListings({ city: 'istanbul' })
    assert.ok(pagination.total > 0)
    assert.ok(listings.every((l) => l.city === 'İstanbul'))
  })

  test('LST-10 çoklu filtre (İzmir + Kiralık)', async () => {
    const { listings } = await fetchListings({ city: 'İzmir', listingType: 'RENT' })
    assert.deepEqual(listings.map((l) => l.id), [6])
  })

  test('LST-11 fiyat aralığı', async () => {
    const { listings } = await fetchListings({ minPrice: 1000000, maxPrice: 10000000, page: 1 })
    assert.ok(listings.length > 0)
    assert.ok(listings.every((l) => l.price >= 1000000 && l.price <= 10000000))
  })

  test('LST-12 harf içeren fiyat reddedilir', async () => {
    await assertRejects(fetchListings({ minPrice: 'abc' }), 400)
  })

  test('LST-13 negatif fiyat reddedilir', async () => {
    await assertRejects(fetchListings({ minPrice: -5 }), 400)
  })

  test('LST-14 minimum > maksimum reddedilir', async () => {
    await assertRejects(fetchListings({ minPrice: 5, maxPrice: 1 }), 400)
  })
})

describe('Sıralama', () => {
  test('LST-15 fiyat artan', async () => {
    const { listings } = await fetchListings({ sort: 'price_asc' })
    const prices = listings.map((l) => l.price)
    assert.deepEqual(prices, [...prices].sort((a, b) => a - b))
  })

  test('LST-16 fiyat azalan', async () => {
    const { listings } = await fetchListings({ sort: 'price_desc' })
    const prices = listings.map((l) => l.price)
    assert.deepEqual(prices, [...prices].sort((a, b) => b - a))
  })
})

describe('İlan detayı', () => {
  test('LST-17 geçerli ilan döner', async () => {
    const { listing } = await fetchListingById('1')
    assert.equal(listing.id, 1)
  })

  test('LST-18 geçersiz numara 400 döner', async () => {
    await assertRejects(fetchListingById('abc'), 400)
  })

  test('LST-19 olmayan ilan 404 döner', async () => {
    await assertRejects(fetchListingById('999'), 404)
  })

  test('LST-20 onay bekleyen ilan 404 döner (varlığı sızdırılmaz)', async () => {
    const pending = mockListings.find((l) => l.status === 'PENDING')
    await assertRejects(fetchListingById(String(pending.id)), 404)
  })
})

describe('Biçimlendirme', () => {
  test('LST-21 satılık fiyat biçimi', () => {
    assert.equal(formatPrice(7250000, 'SALE'), '7.250.000 TL')
  })

  test('LST-22 kiralık fiyat biçimi', () => {
    assert.equal(formatPrice(28000, 'RENT'), '28.000 TL / ay')
  })

  test('LST-23 kuruşlu ve metin olarak gelen fiyat (Decimal)', () => {
    assert.equal(formatPrice('7250000.00', 'SALE'), '7.250.000 TL')
    assert.equal(formatPrice(1500.5, 'SALE'), '1.500,5 TL')
    assert.equal(formatPrice('abc', 'SALE'), 'Fiyat belirtilmemiş')
    assert.equal(formatPrice(null, 'SALE'), 'Fiyat belirtilmemiş')
  })

  test('LST-24 metrekare biçimi (Float)', () => {
    assert.equal(formatArea(155), '155 m²')
    assert.equal(formatArea(120.5), '120,5 m²')
    assert.equal(formatArea(undefined), '-')
  })

  test('LST-25 ilk görsel adresi (ListingImage ilişkisi)', () => {
    assert.equal(firstImageUrl({ images: [{ id: 3, url: '/uploads/listings/a.jpg' }] }), '/uploads/listings/a.jpg')
    assert.equal(firstImageUrl({ images: [] }), null)
    assert.equal(firstImageUrl({}), null)
  })
})
