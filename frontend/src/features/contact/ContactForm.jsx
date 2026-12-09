// İLAN SAHİBİNE İLETİŞİM FORMU (Leyla)
// Kübra'nın ilan detay sayfasındaki entegrasyon alanına eklenmek üzere hazırlanmıştır:
//   <ContactForm listingId={listing.id} ownerId={listing.user?.id} />
// Durumlar:
//   - Giriş yapılmamışsa form yerine giriş bağlantısı gösterilir.
//   - Kullanıcı ilanın sahibiyse form gösterilmez (backend de 403 ile engeller).
//   - Mesaj 10-1000 karakter olmalıdır; aynı kural backend'de de denetlenir.
//   - İlan sahibinin telefon/e-posta bilgisi bu formda hiçbir zaman gösterilmez.
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { MessageSquare, Send } from 'lucide-react'
import { useAuth } from '../../useAuth'
import './contact.css'

export const MESSAGE_MIN = 10
export const MESSAGE_MAX = 1000

export default function ContactForm({ listingId, ownerId }) {
  const { user, request } = useAuth()
  const location = useLocation()
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState({ type: 'idle', text: '' })
  const trimmedLength = message.trim().length
  const tooShort = trimmedLength < MESSAGE_MIN

  if (!user) {
    return (
      <section className="contact-card" aria-labelledby="contact-title">
        <h3 id="contact-title"><MessageSquare size={18} /> İlan sahibiyle iletişime geç</h3>
        <p className="contact-muted">İlan sahibine mesaj göndermek için giriş yapmalısın.</p>
        <Link
          className="small-primary contact-login"
          to="/giris"
          state={{ message: 'İlan sahibine mesaj göndermek için giriş yapmalısın.', from: location.pathname }}
        >
          Giriş yap
        </Link>
      </section>
    )
  }

  if (ownerId && user.id === ownerId) {
    return (
      <section className="contact-card" aria-labelledby="contact-title">
        <h3 id="contact-title"><MessageSquare size={18} /> İletişim istekleri</h3>
        <p className="contact-muted">
          Bu senin ilanın. Gelen mesajları <Link to="/iletisim-istekleri">İletişim İstekleri</Link> sayfasında görebilirsin.
        </p>
      </section>
    )
  }

  const submit = async (event) => {
    event.preventDefault()
    if (tooShort) {
      setStatus({ type: 'error', text: `Mesaj en az ${MESSAGE_MIN} karakter olmalıdır.` })
      return
    }

    setStatus({ type: 'sending', text: '' })
    try {
      const data = await request('/contact-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId, message: message.trim() }),
      })
      setMessage('')
      setStatus({ type: 'success', text: data.message })
    } catch (error) {
      setStatus({ type: 'error', text: error.message })
    }
  }

  return (
    <section className="contact-card" aria-labelledby="contact-title">
      <h3 id="contact-title"><MessageSquare size={18} /> İlan sahibiyle iletişime geç</h3>
      <p className="contact-muted">Mesajın ilan sahibine iletilir. Sana e-posta adresin üzerinden dönüş yapabilir.</p>

      {status.type === 'success' && <div className="alert success" role="status">{status.text}</div>}
      {status.type === 'error' && <div className="alert error" role="alert">{status.text}</div>}

      <form className="contact-form" onSubmit={submit}>
        <label htmlFor={`contact-message-${listingId}`}>Mesajın</label>
        <textarea
          id={`contact-message-${listingId}`}
          name="message"
          rows={4}
          maxLength={MESSAGE_MAX}
          placeholder="Merhaba, ilanınızla ilgileniyorum. Görmek için uygun bir zaman var mı?"
          value={message}
          onChange={(event) => {
            setMessage(event.target.value)
            if (status.type !== 'sending') setStatus({ type: 'idle', text: '' })
          }}
          aria-describedby={`contact-counter-${listingId}`}
        />
        <div className="contact-form-footer">
          <span id={`contact-counter-${listingId}`} className={tooShort && trimmedLength > 0 ? 'contact-counter warn' : 'contact-counter'}>
            {trimmedLength}/{MESSAGE_MAX}
            {tooShort && trimmedLength > 0 && ` · en az ${MESSAGE_MIN} karakter`}
          </span>
          <button className="small-primary" type="submit" disabled={status.type === 'sending'}>
            <Send size={15} /> {status.type === 'sending' ? 'Gönderiliyor...' : 'Gönder'}
          </button>
        </div>
      </form>
    </section>
  )
}
