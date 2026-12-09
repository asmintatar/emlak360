import React from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../../auth'
import ContactForm from './ContactForm'

const reply = (data, status = 200) => new Response(JSON.stringify(data), { status })
const account = { id: 2, name: 'Leyla Erdemir', email: 'leyla@example.com', role: 'USER' }
const VALID = 'Merhaba, ilanınızla ilgileniyorum. Görebilir miyim?'

function LoginStub() {
  const location = useLocation()
  return <p>Giriş sayfası: {location.state?.message}</p>
}

function renderForm({ ownerId = 1 } = {}) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/ilanlar/10']}>
        <Routes>
          <Route path="/ilanlar/10" element={<ContactForm listingId={10} ownerId={ownerId} />} />
          <Route path="/giris" element={<LoginStub />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

function loggedIn(postReply = reply({ message: 'İletişim isteğiniz ilan sahibine iletildi.' }, 201)) {
  return vi.fn(async (url, options = {}) => {
    if (url.endsWith('/auth/me')) return reply({ user: account })
    if (options.method === 'POST' && url.endsWith('/contact-requests')) return postReply
    return reply({}, 404)
  })
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('ContactForm', () => {
  it('giriş yapmamış kullanıcıya form yerine giriş bağlantısı gösterir', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => reply({ message: 'Giriş yapmalısınız.' }, 401)))
    renderForm()
    const user = userEvent.setup()

    await user.click(await screen.findByRole('link', { name: 'Giriş yap' }))
    expect(await screen.findByText(/İlan sahibine mesaj göndermek için giriş yapmalısın/)).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('ilan sahibine kendi ilanında form gösterilmez', async () => {
    vi.stubGlobal('fetch', loggedIn())
    renderForm({ ownerId: account.id })

    expect(await screen.findByText(/Bu senin ilanın/)).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('10 karakterden kısa mesajı backend\'e göndermez', async () => {
    const fetchMock = loggedIn()
    vi.stubGlobal('fetch', fetchMock)
    renderForm()
    const user = userEvent.setup()

    await user.type(await screen.findByRole('textbox', { name: 'Mesajın' }), 'Merhaba')
    await user.click(screen.getByRole('button', { name: /Gönder/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('en az 10 karakter')
    expect(fetchMock.mock.calls.some(([, options]) => options?.method === 'POST')).toBe(false)
  })

  it('geçerli mesajı gönderir, başarı mesajı gösterir ve alanı temizler', async () => {
    const fetchMock = loggedIn()
    vi.stubGlobal('fetch', fetchMock)
    renderForm()
    const user = userEvent.setup()

    const textarea = await screen.findByRole('textbox', { name: 'Mesajın' })
    await user.type(textarea, `  ${VALID}  `)
    await user.click(screen.getByRole('button', { name: /Gönder/ }))

    expect(await screen.findByRole('status')).toHaveTextContent('İletişim isteğiniz ilan sahibine iletildi.')
    expect(textarea).toHaveValue('')
    const post = fetchMock.mock.calls.find(([, options]) => options?.method === 'POST')
    expect(JSON.parse(post[1].body)).toEqual({ listingId: 10, message: VALID })
  })

  it('spam sınırına takılınca backend\'in mesajını gösterir ve yazılanı silmez', async () => {
    const limit = reply({ message: 'Bu ilana son 24 saat içinde zaten istek gönderdiniz.' }, 429)
    vi.stubGlobal('fetch', loggedIn(limit))
    renderForm()
    const user = userEvent.setup()

    const textarea = await screen.findByRole('textbox', { name: 'Mesajın' })
    await user.type(textarea, VALID)
    await user.click(screen.getByRole('button', { name: /Gönder/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('son 24 saat içinde')
    await waitFor(() => expect(textarea).toHaveValue(VALID))
  })
})
