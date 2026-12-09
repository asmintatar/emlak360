// İLETİŞİM İSTEKLERİ SAYFASI (Leyla)
// /iletisim-istekleri  -> iki sekme: Gelen (ilanlarıma gelen mesajlar) ve Gönderilen (benim mesajlarım)
// Kullanıcı yalnızca kendisiyle ilgili kayıtları görür; bu kural backend'de uygulanır.
import { useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { Inbox, Mail, Send } from 'lucide-react'
import { useAuth } from '../useAuth'
import '../features/contact/contact.css'

const TABS = {
  gelen: { label: 'Gelen', path: '/contact-requests/received', empty: 'Henüz ilanlarına gelen bir mesaj yok.' },
  gonderilen: { label: 'Gönderilen', path: '/contact-requests/sent', empty: 'Henüz kimseye mesaj göndermedin.' },
}

function formatDate(value) {
  return new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

function RequestItem({ item, incoming }) {
  return (
    <li className="contact-item">
      <div className="contact-item-head">
        <Link to={`/ilanlar/${item.listing.id}`} className="contact-item-listing">{item.listing.title}</Link>
        <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
      </div>
      {incoming && (
        <p className="contact-item-sender">
          <strong>{item.sender.name}</strong>
          <a href={`mailto:${item.sender.email}`}><Mail size={14} /> {item.sender.email}</a>
        </p>
      )}
      <p className="contact-item-message">{item.message}</p>
    </li>
  )
}

export default function ContactRequestsPage() {
  const { user, loading, sessionError, refreshSession, request } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = TABS[searchParams.get('sekme')] ? searchParams.get('sekme') : 'gelen'
  const [state, setState] = useState(null)
  const userId = user?.id

  // Veriler, ait olduğu kullanıcıyla birlikte saklanır; oturum değişirse eski kullanıcının mesajları gösterilmez.
  const current = state?.userId === userId ? state : null

  useEffect(() => {
    if (!userId) return
    const controller = new AbortController()
    const load = (path) => request(path, { signal: controller.signal }).then((data) => data.contactRequests)

    Promise.all([load(TABS.gelen.path), load(TABS.gonderilen.path)])
      .then(([gelen, gonderilen]) => {
        if (!controller.signal.aborted) setState({ userId, lists: { gelen, gonderilen } })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ userId, error: error.message })
      })

    return () => controller.abort()
  }, [request, userId])

  if (loading) return <main className="loading-page"><div className="loading-spinner" /> Oturum kontrol ediliyor...</main>
  if (sessionError) return <main className="container"><p role="alert">{sessionError}</p><button onClick={() => refreshSession()}>Tekrar dene</button></main>
  if (!user) return <Navigate to="/giris" replace state={{ message: 'Mesajlarını görmek için giriş yapmalısın.' }} />
  if (!current) return <main className="loading-page"><div className="loading-spinner" /> Mesajlar yükleniyor...</main>

  const items = current.lists?.[activeTab] ?? []

  return (
    <main className="container contact-page">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Hesabım</span>
          <h2>İletişim istekleri</h2>
        </div>
      </div>

      <div className="contact-tabs" role="tablist" aria-label="İletişim istekleri">
        {Object.entries(TABS).map(([key, tab]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={activeTab === key}
            className={activeTab === key ? 'active' : ''}
            onClick={() => setSearchParams({ sekme: key })}
          >
            {key === 'gelen' ? <Inbox size={16} /> : <Send size={16} />}
            {tab.label}
            {current.lists && <span className="contact-tab-count">{current.lists[key].length}</span>}
          </button>
        ))}
      </div>

      {current.error && <div className="alert error" role="alert">{current.error}</div>}

      {!current.error && items.length === 0 && (
        <div className="contact-empty" role="tabpanel">
          <p>{TABS[activeTab].empty}</p>
          {activeTab === 'gonderilen' && <Link className="button button-primary" to="/ilanlar">İlanlara göz at</Link>}
        </div>
      )}

      {items.length > 0 && (
        <ul className="contact-list" role="tabpanel">
          {items.map((item) => <RequestItem key={item.id} item={item} incoming={activeTab === 'gelen'} />)}
        </ul>
      )}
    </main>
  )
}
