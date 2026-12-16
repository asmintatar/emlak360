import React from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'

const reply = (data, status = 200) => new Response(JSON.stringify(data), { status })
const account = { id: 1, name: 'Ayşe Yılmaz', email: 'ayse@example.com', role: 'USER' }

const received = [{
  id: 7,
  message: 'Merhaba, daireyi hafta sonu görebilir miyim?',
  createdAt: '2026-12-08T09:30:00.000Z',
  listing: { id: 10, title: 'Deniz Manzaralı Daire' },
  sender: { id: 2, name: 'Leyla Erdemir', email: 'leyla@example.com' },
}]

const sent = [{
  id: 9,
  message: 'Villanın aidatı ne kadar acaba?',
  createdAt: '2026-12-07T15:00:00.000Z',
  listing: { id: 20, title: 'Bahçeli Villa' },
}]

function backend({ receivedList = received, sentList = sent } = {}) {
  return vi.fn(async (url) => {
    if (url.endsWith('/auth/me')) return reply({ user: account })
    if (url.endsWith('/favorites/ids')) return reply({ listingIds: [] })
    if (url.endsWith('/contact-requests/received')) return reply({ contactRequests: receivedList })
    if (url.endsWith('/contact-requests/sent')) return reply({ contactRequests: sentList })
    if (/\/conversations\/\d+\/replies$/.test(url)) return reply({ replies: [] })
    return reply({}, 404)
  })
}

beforeEach(() => {
  window.history.pushState({}, '', '/iletisim-istekleri')
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('İletişim istekleri sayfası', () => {
  it('oturumu olmayan kullanıcıyı giriş ekranına yönlendirir', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => reply({ message: 'Giriş yapmalısınız.' }, 401)))
    render(<App />)

    await waitFor(() => expect(window.location.pathname).toBe('/giris'))
    expect(await screen.findByText('Mesajlarını görmek için giriş yapmalısın.')).toBeInTheDocument()
  })

  it('gelen istekleri gönderen adı ve e-postasıyla gösterir', async () => {
    vi.stubGlobal('fetch', backend())
    render(<App />)

    expect((await screen.findAllByText('Leyla Erdemir')).length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: /Deniz Manzaralı Daire/ })).toHaveAttribute('href', '/ilanlar/10')
    expect(screen.getAllByText('Merhaba, daireyi hafta sonu görebilir miyim?').length).toBeGreaterThan(0)
    expect(screen.getByRole('textbox', { name: 'Yanıt yaz' })).toBeInTheDocument()
  })

  it('Gönderilen sekmesine geçince kendi mesajlarını gösterir', async () => {
    vi.stubGlobal('fetch', backend())
    render(<App />)
    const user = userEvent.setup()

    await user.click(await screen.findByRole('tab', { name: /Gönderilen/ }))

    expect((await screen.findAllByText('Villanın aidatı ne kadar acaba?')).length).toBeGreaterThan(0)
    expect(screen.queryByText('Leyla Erdemir')).not.toBeInTheDocument()
    expect(window.location.search).toBe('?sekme=gonderilen')
  })

  it('mesaj yoksa bilgilendirme gösterir', async () => {
    vi.stubGlobal('fetch', backend({ receivedList: [], sentList: [] }))
    render(<App />)

    expect(await screen.findByText('Henüz ilanlarına gelen bir mesaj yok.')).toBeInTheDocument()
  })

  it('giriş yapan kullanıcının menüsünde Mesajlar bağlantısı görünür', async () => {
    vi.stubGlobal('fetch', backend())
    render(<App />)

    expect(await screen.findByRole('link', { name: 'Mesajlar' })).toHaveAttribute('href', '/iletisim-istekleri')
  })
})
