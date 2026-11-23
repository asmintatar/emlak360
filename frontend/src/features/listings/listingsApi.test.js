// GERÇEK BACKEND BAĞLANTISI TESTLERİ (sahte fetch ile)
// Backend çalışmadan, tarayıcının fetch fonksiyonu sahtesiyle değiştirilerek
// listingsService.js'in sunucu yanıtlarını doğru işlediği test edilir.
// Çalıştırmak için frontend/ klasöründe:
//   node --test src/features/listings/
// Test numaraları docs/quality/LISTELEME_TEST_SENARYOLARI.md ile aynıdır.
import { afterEach, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { ListingError, fetchListingByIdFromApi, fetchListingsFromApi } from './listingsService.js'

const originalFetch = globalThis.fetch
let requestedUrls = []

// fetch'i, verilen yanıtı döndüren (veya hata fırlatan) sahte bir fonksiyonla değiştirir
function fakeFetch(respond) {
  requestedUrls = []
  globalThis.fetch = async (url) => {
    requestedUrls.push(url)
    return respond()
  }
}

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const sampleList = {
  listings: [{ id: 1, title: 'Deniz Manzaralı Modern Daire' }],
  pagination: { page: 1, pageSize: 6, total: 1, totalPages: 1 },
}

async function assertListingError(promise, status, messagePart) {
  await assert.rejects(promise, (error) => {
    assert.ok(error instanceof ListingError, 'ListingError bekleniyordu')
    assert.equal(error.status, status)
    assert.match(error.message, new RegExp(messagePart))
    return true
  })
}

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('Liste isteği', () => {
  test('FA-01 parametresiz istek /api/listings adresine gider', async () => {
    fakeFetch(() => jsonResponse(sampleList))
    await fetchListingsFromApi()
    assert.deepEqual(requestedUrls, ['/api/listings'])
  })

  test('FA-02 yalnızca dolu parametreler gönderilir, Türkçe karakterler kodlanır', async () => {
    fakeFetch(() => jsonResponse(sampleList))
    await fetchListingsFromApi({ city: 'İzmir', search: ' deniz ', page: '', district: null })
    assert.deepEqual(requestedUrls, ['/api/listings?city=%C4%B0zmir&search=deniz'])
  })

  test('FA-03 başarılı yanıt olduğu gibi döner', async () => {
    fakeFetch(() => jsonResponse(sampleList))
    assert.deepEqual(await fetchListingsFromApi({ page: 1 }), sampleList)
  })

  test('FA-04 400 hatasında backend mesajı gösterilir', async () => {
    fakeFetch(() => jsonResponse({ message: 'Minimum fiyat geçerli bir sayı olmalı.' }, 400))
    await assertListingError(fetchListingsFromApi({ minPrice: 'abc' }), 400, 'Minimum fiyat')
  })

  test('FA-05 sunucuya ulaşılamazsa anlaşılır mesaj (status 0)', async () => {
    fakeFetch(() => {
      throw new TypeError('fetch failed')
    })
    await assertListingError(fetchListingsFromApi(), 0, 'Sunucuya ulaşılamadı')
  })

  test('FA-06 JSON olmayan hata yanıtında genel mesaj', async () => {
    fakeFetch(() => new Response('<html>Bad Gateway</html>', { status: 502 }))
    await assertListingError(fetchListingsFromApi(), 502, 'beklenmeyen bir hata')
  })

  test('FA-07 başarılı ama beklenmeyen biçimli yanıt reddedilir', async () => {
    fakeFetch(() => jsonResponse({ items: [] }))
    await assertListingError(fetchListingsFromApi(), 500, 'beklenmeyen bir yanıt')
  })

  test('FA-08 başarılı ama JSON olmayan yanıt reddedilir', async () => {
    fakeFetch(() => new Response('tamam', { status: 200 }))
    await assertListingError(fetchListingsFromApi(), 200, 'beklenmeyen bir yanıt')
  })
})

describe('Detay isteği', () => {
  test('FA-09 doğru adrese gider ve ilanı döndürür', async () => {
    fakeFetch(() => jsonResponse({ listing: { id: 1 } }))
    assert.deepEqual(await fetchListingByIdFromApi('1'), { listing: { id: 1 } })
    assert.deepEqual(requestedUrls, ['/api/listings/1'])
  })

  test('FA-10 numara adres içinde kodlanır (adres manipülasyonu engellenir)', async () => {
    fakeFetch(() => jsonResponse({ message: 'Geçersiz ilan numarası.' }, 400))
    await assertListingError(fetchListingByIdFromApi('1/../../admin'), 400, 'Geçersiz')
    assert.deepEqual(requestedUrls, ['/api/listings/1%2F..%2F..%2Fadmin'])
  })

  test('FA-11 404 hatasında backend mesajı ve durum kodu korunur', async () => {
    fakeFetch(() => jsonResponse({ message: 'İlan bulunamadı veya yayında değil.' }, 404))
    await assertListingError(fetchListingByIdFromApi('9'), 404, 'bulunamadı')
  })

  test('FA-12 listing alanı olmayan yanıt reddedilir', async () => {
    fakeFetch(() => jsonResponse({}))
    await assertListingError(fetchListingByIdFromApi('1'), 500, 'beklenmeyen bir yanıt')
  })
})
