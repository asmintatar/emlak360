// ENTEGRASYON TESTLERİ (Leyla): Kübra'nın ilan sayfaları + favori butonu + iletişim formu
// Kalite testi bulgusu: "Kalp kırmızı oluyor ama favorilere düşmüyor." Bu testler,
// gerçek ilan kartında kalbe basınca backend'e kayıt isteği gittiğini doğrular.
import React from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../../App'

const reply = (data, status = 200) => new Response(JSON.stringify(data), { status })
const account = { id: 2, name: 'Leyla Erdemir', email: 'leyla@example.com', role: 'USER' }

const listing = {
  id: 10,
  title: 'Deniz Manzaralı Daire',
  description: 'Denize sıfır, geniş balkonlu daire.',
  price: 7250000,
  listingType: 'SALE',
  propertyType: 'APARTMENT',
  city: 'Muğla',
  district: 'Marmaris',
  area: 155,
  roomCount: '3+1',
  status: 'APPROVED',
  createdAt: '2026-12-01T10:00:00.000Z',
  user: { id: 1, name: 'Ayşe Yılmaz' },
  images: [],
}

function backend({ loggedIn = true, favoriteIds = [] } = {}) {
  return vi.fn(async (url, options = {}) => {
    if (url.endsWith('/auth/me')) {
      return loggedIn ? reply({ user: account }) : reply({ message: 'Giriş yapmalısınız.' }, 401)
    }
    if (url.endsWith('/favorites/ids')) return reply({ listingIds: favoriteIds })
    if (options.method === 'POST' && url.endsWith('/favorites')) return reply({ message: 'İlan favorilere eklendi.' }, 201)
    if (options.method === 'POST' && url.endsWith('/contact-requests')) {
      return reply({ message: 'İletişim isteğiniz ilan sahibine iletildi.' }, 201)
    }
    if (url.includes('/api/listings/10')) return reply({ listing })
    if (url.includes('/api/listings')) {
      return reply({ listings: [listing], pagination: { page: 1, pageSize: 6, total: 1, totalPages: 1 } })
    }
    return reply({}, 404)
  })
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('İlan listesi + favori butonu', () => {
  it('kartta kalbe basınca favori kaydedilir ve detay sayfasına gidilmez', async () => {
    window.history.pushState({}, '', '/ilanlar')
    const fetchMock = backend()
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    const user = userEvent.setup()

    await screen.findByText('Deniz Manzaralı Daire')
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => url.endsWith('/favorites/ids'))).toBe(true))
    await user.click(screen.getByRole('button', { name: 'Favorilere ekle' }))

    expect(await screen.findByRole('button', { name: 'Favorilerden çıkar' })).toHaveAttribute('aria-pressed', 'true')
    expect(window.location.pathname).toBe('/ilanlar')
    const post = fetchMock.mock.calls.find(([url, options]) => options?.method === 'POST' && url.endsWith('/favorites'))
    expect(JSON.parse(post[1].body)).toEqual({ listingId: 10 })
  })

  it('daha önce favorilenmiş ilan kartta dolu kalple görünür', async () => {
    window.history.pushState({}, '', '/ilanlar')
    vi.stubGlobal('fetch', backend({ favoriteIds: [10] }))
    render(<App />)

    expect(await screen.findByRole('button', { name: 'Favorilerden çıkar' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('giriş yapmamış kullanıcı kalbe basınca kalp kırmızı olmaz, giriş sayfasına gider', async () => {
    window.history.pushState({}, '', '/ilanlar')
    const fetchMock = backend({ loggedIn: false })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    const user = userEvent.setup()

    await screen.findByText('Deniz Manzaralı Daire')
    await user.click(screen.getByRole('button', { name: 'Favorilere ekle' }))

    await waitFor(() => expect(window.location.pathname).toBe('/giris'))
    expect(await screen.findByText('Favorilere eklemek için giriş yapmalısın.')).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([, options]) => options?.method === 'POST')).toBe(false)
  })
})

describe('İlan detay sayfası + favori + iletişim formu', () => {
  it('detay sayfasında kalp ve iletişim formu çalışır', async () => {
    window.history.pushState({}, '', '/ilanlar/10')
    const fetchMock = backend()
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    const user = userEvent.setup()

    expect(await screen.findByRole('heading', { name: 'Deniz Manzaralı Daire' })).toBeInTheDocument()
    expect(screen.queryByText('Leyla tarafından eklenecek')).not.toBeInTheDocument()

    await user.type(screen.getByRole('textbox', { name: 'Mesajın' }), 'Merhaba, daireyi görmek isterim.')
    await user.click(screen.getByRole('button', { name: /Gönder/ }))
    expect(await screen.findByText('İletişim isteğiniz ilan sahibine iletildi.')).toBeInTheDocument()

    const post = fetchMock.mock.calls.find(([url, options]) => options?.method === 'POST' && url.endsWith('/contact-requests'))
    expect(JSON.parse(post[1].body)).toEqual({ listingId: 10, message: 'Merhaba, daireyi görmek isterim.' })
  })

  it('ilan sahibi kendi ilanında iletişim formu görmez', async () => {
    window.history.pushState({}, '', '/ilanlar/10')
    const owner = vi.fn(async (url) => {
      if (url.endsWith('/auth/me')) return reply({ user: { ...account, id: 1, name: 'Ayşe Yılmaz' } })
      if (url.endsWith('/favorites/ids')) return reply({ listingIds: [] })
      if (url.includes('/api/listings/10')) return reply({ listing })
      return reply({}, 404)
    })
    vi.stubGlobal('fetch', owner)
    render(<App />)

    expect(await screen.findByText(/Bu senin ilanın/)).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Mesajın' })).not.toBeInTheDocument()
  })
})
