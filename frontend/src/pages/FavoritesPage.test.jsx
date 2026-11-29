import React from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'

const reply = (data, status = 200) => new Response(JSON.stringify(data), { status })
const account = { id: 1, name: 'Demo Kullanıcı', email: 'demo@example.com', role: 'USER' }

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
  })

  it('giriş yapan kullanıcının favorilerini listeler ve yayında olmayanı işaretler', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => reply({ user: account })))
    render(<App />)

    expect(await screen.findByText('Favori ilanlarım')).toBeInTheDocument()
    expect(screen.getByText('Deniz Manzaralı Modern Daire')).toBeInTheDocument()
    expect(screen.getByText('3 ilan')).toBeInTheDocument()
    expect(screen.getByText('Yayında değil')).toBeInTheDocument()
  })

  it('favoriden çıkarılan ilan listeden kalkar, liste boşalınca bilgi mesajı görünür', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => reply({ user: account })))
    render(<App />)
    const user = userEvent.setup()

    await screen.findByText('Favori ilanlarım')
    for (const button of screen.getAllByRole('button', { name: /favorilerden çıkar/i })) {
      await user.click(button)
    }

    expect(await screen.findByText('Henüz favori ilanın yok')).toBeInTheDocument()
  })
})
