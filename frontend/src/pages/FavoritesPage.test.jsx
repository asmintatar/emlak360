import React from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'

const reply = (data, status = 200) => new Response(JSON.stringify(data), { status })
const account = { id: 1, name: 'Demo Kullanıcı', email: 'demo@example.com', role: 'USER' }

// GET /api/favorites yanıtı (API sözleşmesindeki biçim)
const favorites = [
  {
    listingId: 1,
    createdAt: '2026-11-20T10:00:00.000Z',
    listing: {
      id: 1, title: 'Deniz Manzaralı Modern Daire', price: 7250000, listingType: 'SALE', propertyType: 'APARTMENT',
      city: 'Muğla', district: 'Marmaris', area: 155, roomCount: '3+1', status: 'APPROVED',
      images: [{ id: 1, url: '/uploads/listings/a.jpg' }],
    },
  },
  {
    listingId: 3,
    createdAt: '2026-11-18T15:30:00.000Z',
    listing: {
      id: 3, title: 'Sakin Bahçe Katı Daire', price: 25000, listingType: 'RENT', propertyType: 'APARTMENT',
      city: 'Ankara', district: 'Çankaya', area: 118, roomCount: '2+1', status: 'APPROVED', images: [],
    },
  },
  {
    listingId: 2,
    createdAt: '2026-11-10T09:00:00.000Z',
    listing: {
      id: 2, title: 'Şehir Merkezinde Lüks Villa', price: 32000000, listingType: 'SALE', propertyType: 'VILLA',
      city: 'İstanbul', district: 'Beşiktaş', area: 420, roomCount: '5+2', status: 'REJECTED', images: [],
    },
  },
]

// Giriş yapmış kullanıcı için sahte backend
function loggedInBackend() {
  return vi.fn(async (url, options = {}) => {
    if (url.endsWith('/auth/me')) return reply({ user: account })
    if (url.endsWith('/favorites/ids')) return reply({ listingIds: favorites.map((item) => item.listingId) })
    if (url.endsWith('/favorites')) return reply({ favorites })
    if (options.method === 'DELETE' && url.includes('/favorites/')) return reply({ message: 'İlan favorilerden çıkarıldı.' })
    return reply({ message: 'Bulunamadı' }, 404)
  })
}

beforeEach(() => {
  window.history.pushState({}, '', '/favoriler')
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Favorilerim sayfası', () => {
  it('oturumu olmayan kullanıcıyı giriş ekranına yönlendirir', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => reply({ message: 'Giriş yapmalısınız.' }, 401)))
    render(<App />)

    await waitFor(() => {
      expect(window.location.pathname).toBe('/giris')
    })
    expect(await screen.findByText('Favorilerini görmek için giriş yapmalısın.')).toBeInTheDocument()
  })

  it('favorileri backend\'den yükler ve yayında olmayanı işaretler', async () => {
    const fetchMock = loggedInBackend()
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    expect(await screen.findByText('Favori ilanlarım')).toBeInTheDocument()
    expect(screen.getByText('Deniz Manzaralı Modern Daire')).toBeInTheDocument()
    expect(screen.getByText('3 ilan')).toBeInTheDocument()
    expect(screen.getByText('Yayında değil')).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([url]) => url.endsWith('/favorites'))).toBe(true)
  })

  it('favoriden çıkarma backend\'e DELETE isteği gönderir, liste boşalınca bilgi mesajı görünür', async () => {
    const fetchMock = loggedInBackend()
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    const user = userEvent.setup()

    await screen.findByText('Favori ilanlarım')
    for (const button of screen.getAllByRole('button', { name: /favorilerden çıkar/i })) {
      await user.click(button)
    }

    expect(await screen.findByText('Henüz favori ilanın yok')).toBeInTheDocument()
    const deleted = fetchMock.mock.calls
      .filter(([, options]) => options?.method === 'DELETE')
      .map(([url]) => url)
    expect(deleted).toEqual(['/api/favorites/1', '/api/favorites/3', '/api/favorites/2'])
  })

  it('silme başarısız olursa ilan listede kalır ve hata gösterilir', async () => {
    const fetchMock = loggedInBackend()
    fetchMock.mockImplementation(async (url, options = {}) => {
      if (options.method === 'DELETE') return reply({ message: 'Sunucu hatası.' }, 500)
      if (url.endsWith('/auth/me')) return reply({ user: account })
      if (url.endsWith('/favorites/ids')) return reply({ listingIds: [1, 2, 3] })
      return reply({ favorites })
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    const user = userEvent.setup()

    await screen.findByText('Favori ilanlarım')
    await user.click(screen.getAllByRole('button', { name: /favorilerden çıkar/i })[0])

    expect(await screen.findByText('Sunucu hatası.')).toBeInTheDocument()
    expect(screen.getByText('3 ilan')).toBeInTheDocument()
  })
})
