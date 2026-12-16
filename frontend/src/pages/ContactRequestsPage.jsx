import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { ArrowUpRight, Inbox, MessageSquare, Search, Send, RefreshCw } from 'lucide-react'
import { useAuth } from '../useAuth'
import '../features/contact/contact.css'

const TABS = {
  gelen: { label: 'Gelen', path: '/contact-requests/received', empty: 'Henüz ilanlarına gelen bir mesaj yok.' },
  gonderilen: { label: 'Gönderilen', path: '/contact-requests/sent', empty: 'Henüz kimseye mesaj göndermedin.' },
}
function formatDate(value) {
  if (!value || Number.isNaN(new Date(value).getTime())) return ''
  return new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}
function ContactWorkspace({ current, activeTab, setSearchParams, request, user }) {
  const [selectedId, setSelectedId] = useState(null)
  const [query, setQuery] = useState('')
  const [replies, setReplies] = useState([])
  const [replyError, setReplyError] = useState('')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [loadingReplies, setLoadingReplies] = useState(false)
  const [refreshToken, setRefreshToken] = useState(0)
  const items = current.lists?.[activeTab] ?? []
  const filtered = items.filter(item => `${item.listing?.title || ''} ${item.sender?.name || ''} ${item.message || ''}`.toLocaleLowerCase('tr-TR').includes(query.toLocaleLowerCase('tr-TR').trim()))
  const selectedItem = filtered.find(item => item.id === selectedId) ?? filtered[0]
  const incoming = activeTab === 'gelen'
  const contactId = selectedItem?.id

  const loadReplies = useCallback(async (id, signal) => {
    const data = await request(`/conversations/${id}/replies`, { signal })
    return data.replies ?? []
  }, [request])

  useEffect(() => {
    if (!contactId) { setReplies([]); setReplyError(''); return }
    const controller = new AbortController()
    setLoadingReplies(true)
    setReplyError('')
    setReplies([])
    setDraft('')
    loadReplies(contactId, controller.signal)
      .then(result => { if (!controller.signal.aborted) setReplies(result) })
      .catch(error => { if (!controller.signal.aborted) setReplyError(error.message) })
      .finally(() => { if (!controller.signal.aborted) setLoadingReplies(false) })
    return () => controller.abort()
  }, [contactId, loadReplies, refreshToken, user.id])

  // New messages become visible without page reload. Only selected conversation is queried.
  useEffect(() => {
    if (!contactId) return
    const timer = setInterval(() => {
      loadReplies(contactId).then(setReplies).catch(() => {})
    }, 12000)
    return () => clearInterval(timer)
  }, [contactId, loadReplies])

  async function sendReply(event) {
    event.preventDefault()
    const message = draft.trim()
    if (!message || message.length > 1000 || !contactId || sending) return
    setSending(true)
    setReplyError('')
    try {
      const data = await request(`/conversations/${contactId}/replies`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      })
      setReplies(previous => previous.some(reply => reply.id === data.reply.id) ? previous : [...previous, data.reply])
      setDraft('')
    } catch (error) { setReplyError(error.message) }
    finally { setSending(false) }
  }

  return (
    <main className="container contact-page contact-workspace-page">
      <header className="contact-workspace-heading">
        <div><span className="eyebrow">Hesabım / İletişim</span><h2>Mesajlarım</h2><p>İlanlarla ilgili görüşmelerini tek yerden takip et.</p></div>
        <span className="contact-total-pill"><MessageSquare size={16} /> {(current.lists?.gelen?.length ?? 0) + (current.lists?.gonderilen?.length ?? 0)} görüşme</span>
      </header>
      <div className="contact-workspace">
        <section className="contact-inbox-pane" aria-label="Mesaj listesi">
          <div className="contact-inbox-header">
            <h3>Konuşmalar</h3>
            <div className="contact-tabs" role="tablist" aria-label="İletişim istekleri">
              {Object.entries(TABS).map(([key, tab]) => (
                <button key={key} type="button" role="tab" aria-selected={activeTab === key}
                  className={activeTab === key ? 'active' : ''}
                  onClick={() => { setSelectedId(null); setQuery(''); setSearchParams({ sekme: key }) }}>
                  {key === 'gelen' ? <Inbox size={16} /> : <Send size={16} />}
                  {tab.label}<span className="contact-tab-count">{current.lists?.[key]?.length ?? 0}</span>
                </button>
              ))}
            </div>
            <label className="contact-search-box"><Search size={17} aria-hidden="true" /><span className="sr-only">Mesajlarda ara</span>
              <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Mesaj veya ilan ara..." />
            </label>
          </div>
          {current.error && <div className="alert error" role="alert">{current.error}</div>}
          {!current.error && items.length === 0 && <div className="contact-empty" role="tabpanel"><p>{TABS[activeTab].empty}</p>{activeTab === 'gonderilen' && <Link className="button button-primary" to="/ilanlar">İlanlara göz at</Link>}</div>}
          {!current.error && items.length > 0 && filtered.length === 0 && <div className="contact-empty" role="status">Aramana uygun mesaj bulunamadı.</div>}
          {!current.error && filtered.length > 0 && <ul className="contact-conversation-list" role="tabpanel">
            {filtered.map(item => <li key={item.id}><button className={`contact-conversation ${selectedItem?.id === item.id ? 'is-selected' : ''}`}
              type="button" aria-pressed={selectedItem?.id === item.id} onClick={() => setSelectedId(item.id)}>
              <span className="contact-avatar">{incoming ? (item.sender?.name?.[0] || 'K').toLocaleUpperCase('tr-TR') : <Send size={18} />}</span>
              <span className="contact-conversation-copy"><span className="contact-conversation-top"><strong>{incoming ? item.sender?.name || 'İlgilenen kullanıcı' : 'İlan sahibine mesaj'}</strong><time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time></span>
                <span className="contact-conversation-listing">{item.listing?.title || 'İlan'}</span><span className="contact-conversation-preview">{item.message}</span>
              </span>
            </button></li>)}
          </ul>}
        </section>
        <section className="contact-detail-pane" aria-label="Seçilen görüşme">
          {selectedItem && !current.error ? <>
            <div className="contact-detail-header"><span className="contact-detail-icon"><MessageSquare size={21} /></span><div><span className="contact-detail-kicker">{incoming ? 'Gelen mesaj' : 'Gönderdiğin mesaj'}</span><h3>{incoming ? selectedItem.sender?.name || 'İlgilenen kullanıcı' : 'İlan sahibiyle görüşme'}</h3></div>
              <button className="contact-reload" type="button" aria-label="Mesajları yenile" title="Mesajları yenile" onClick={() => setRefreshToken(value => value + 1)}><RefreshCw size={17} /></button>
            </div>
            <div className="contact-detail-body">
              <div className="contact-related-listing"><span>İLGİLİ İLAN</span><Link to={`/ilanlar/${selectedItem.listing.id}`} className="contact-item-listing">{selectedItem.listing.title} <ArrowUpRight size={16} /></Link></div>
              <div className="contact-message-thread" aria-live="polite">
                <div className="contact-message-section"><time dateTime={selectedItem.createdAt}>{formatDate(selectedItem.createdAt)}</time><div className={`contact-message-bubble ${incoming ? 'is-incoming' : 'is-outgoing'}`}><p className="contact-item-message">{selectedItem.message}</p></div></div>
                {loadingReplies && <p className="contact-loading-replies">Yanıtlar yükleniyor...</p>}
                {replies.map(reply => <div key={reply.id} className="contact-message-section"><time dateTime={reply.createdAt}>{reply.authorName} · {formatDate(reply.createdAt)}</time><div className={`contact-message-bubble ${Number(reply.authorId) === Number(user.id) ? 'is-outgoing' : 'is-incoming'}`}><p className="contact-item-message">{reply.body}</p></div></div>)}
              </div>
            </div>
            <form className="contact-reply-form" onSubmit={sendReply}>
              {replyError && <div className="alert error" role="alert">{replyError}</div>}
              <label className="sr-only" htmlFor="conversation-draft">Yanıt yaz</label>
              <textarea id="conversation-draft" placeholder="Mesajını yaz..." value={draft} maxLength={1000} rows={2} onChange={event => setDraft(event.target.value)} />
              <button type="submit" className="small-primary" disabled={sending || !draft.trim() || loadingReplies}><Send size={17} /> {sending ? 'Gönderiliyor...' : 'Gönder'}</button>
            </form>
          </> : <div className="contact-detail-placeholder"><MessageSquare size={34} /><h3>Konuşmaların</h3><p>{current.error ? 'Mesajlar yüklenemedi.' : 'Görüntülenecek bir görüşme seç.'}</p></div>}
        </section>
      </div>
    </main>
  )
}

export default function ContactRequestsPage() {
  const { user, loading, sessionError, refreshSession, request } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = TABS[searchParams.get('sekme')] ? searchParams.get('sekme') : 'gelen'
  const [state, setState] = useState(null)
  const userId = user?.id
  const current = state?.userId === userId ? state : null
  useEffect(() => {
    if (!userId) return
    const controller = new AbortController()
    const load = path => request(path, { signal: controller.signal }).then(data => data.contactRequests)
    Promise.all([load(TABS.gelen.path), load(TABS.gonderilen.path)])
      .then(([gelen, gonderilen]) => { if (!controller.signal.aborted) setState({ userId, lists: { gelen, gonderilen } }) })
      .catch(error => { if (!controller.signal.aborted) setState({ userId, error: error.message }) })
    return () => controller.abort()
  }, [request, userId])
  if (loading) return <main className="loading-page"><div className="loading-spinner" /> Oturum kontrol ediliyor...</main>
  if (sessionError) return <main className="container"><p role="alert">{sessionError}</p><button onClick={() => refreshSession()}>Tekrar dene</button></main>
  if (!user) return <Navigate to="/giris" replace state={{ message: 'Mesajlarını görmek için giriş yapmalısın.' }} />
  if (!current) return <main className="loading-page"><div className="loading-spinner" /> Mesajlar yükleniyor...</main>
  return <ContactWorkspace current={current} activeTab={activeTab} setSearchParams={setSearchParams} request={request} user={user} />
}
