// Kalite testi bulgusu: "Giriş yapılsa da yapılmasa da kalp kırmızı oluyor ama favorilere düşmüyor."
// Bu testler o hatanın FavoriteButton'da olmadığını doğrular.
import React from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../../auth'
import { FavoritesProvider } from './FavoritesProvider'
import FavoriteButton from './FavoriteButton'

const reply = (data, status = 200) => new Response(JSON.stringify(data), { status })
const account = { id: 1, name: 'Demo Kullanıcı', email: 'demo@example.com', role: 'USER' }

function LoginStub() {
  const location = useLocation()
  return <p>Giriş sayfası: {location.state?.message}</p>
}

function renderButton(listingId = 5) {
  return render(
    <AuthProvider>
      <FavoritesProvider>
        <MemoryRouter initialEntries={['/ilanlar']}>
          <Routes>
            <Route path="/ilanlar" element={<div style={{ position: 'relative' }}><FavoriteButton listingId={listingId} /></div>} />
            <Route path="/giris" element={<LoginStub />} />
          </Routes>
        </MemoryRouter>
      </FavoritesProvider>
    </AuthProvider>,
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('FavoriteButton', () => {
  it('giriş yapmamış kullanıcıda kalp kırmızı olmaz, giriş sayfasına mesajla yönlendirir', async () => {
    const fetchMock = vi.fn(async () => reply({ message: 'Giriş yapmalısınız.' }, 401))
    vi.stubGlobal('fetch', fetchMock)
    renderButton()
    const user = userEvent.setup()

    const button = await screen.findByRole('button', { name: 'Favorilere ekle' })
    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    await user.click(button)

    expect(await screen.findByText(/Favorilere eklemek için giriş yapmalısın/)).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([url]) => url.includes('/favorites'))).toBe(false)
  })

  it('giriş yapmış kullanıcıda ilanı favorilere ekler (POST) ve kalp dolu olur', async () => {
    const fetchMock = vi.fn(async (url, options = {}) => {
      if (url.endsWith('/auth/me')) return reply({ user: account })
      if (url.endsWith('/favorites/ids')) return reply({ listingIds: [] })
      if (options.method === 'POST') return reply({ message: 'İlan favorilere eklendi.' }, 201)
      return reply({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)
    renderButton(5)
    const user = userEvent.setup()

    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => url.endsWith('/favorites/ids'))).toBe(true))
    await user.click(await screen.findByRole('button', { name: 'Favorilere ekle' }))

    const button = await screen.findByRole('button', { name: 'Favorilerden çıkar' })
    expect(button).toHaveAttribute('aria-pressed', 'true')
    const post = fetchMock.mock.calls.find(([, options]) => options?.method === 'POST')
    expect(JSON.parse(post[1].body)).toEqual({ listingId: 5 })
  })

  it('daha önce favorilenmiş ilanı dolu kalp ile gösterir ve tıklayınca çıkarır (DELETE)', async () => {
    const fetchMock = vi.fn(async (url, options = {}) => {
      if (url.endsWith('/auth/me')) return reply({ user: account })
      if (url.endsWith('/favorites/ids')) return reply({ listingIds: [5] })
      if (options.method === 'DELETE') return reply({ message: 'İlan favorilerden çıkarıldı.' })
      return reply({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)
    renderButton(5)
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Favorilerden çıkar' }))

    expect(await screen.findByRole('button', { name: 'Favorilere ekle' })).toHaveAttribute('aria-pressed', 'false')
    expect(fetchMock.mock.calls.some(([url, options]) => options?.method === 'DELETE' && url.endsWith('/favorites/5'))).toBe(true)
  })

  it('kaydetme başarısız olursa kalp eski hâline döner ve hata gösterilir', async () => {
    const fetchMock = vi.fn(async (url, options = {}) => {
      if (url.endsWith('/auth/me')) return reply({ user: account })
      if (url.endsWith('/favorites/ids')) return reply({ listingIds: [] })
      if (options.method === 'POST') return reply({ message: 'İlan bulunamadı veya yayında değil.' }, 404)
      return reply({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)
    renderButton(5)
    const user = userEvent.setup()

    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => url.endsWith('/favorites/ids'))).toBe(true))
    await user.click(await screen.findByRole('button', { name: 'Favorilere ekle' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('İlan bulunamadı veya yayında değil.')
    expect(screen.getByRole('button', { name: 'Favorilere ekle' })).toHaveAttribute('aria-pressed', 'false')
  })
})
