
import { useEffect, useState } from 'react'
import './AdminListingModeration.css'

const API_URL = 'http://localhost:5000'

const tr = {
  title: '\u0130lan Denetimi',
  statusLabel: '\u0130lan durumu',
  owner: '\u0130lan sahibi',
  loading: '\u0130lanlar y\u00fckleniyor...',
  loadError: '\u0130lanlar y\u00fcklenemedi.',
  pending: 'Onay Bekleyenler',
  approved: 'Onaylananlar',
  rejected: 'Reddedilenler',
  noListings: 'Bu durumda ilan bulunmuyor.',
  unknown: 'Bilinmiyor',
  approve: 'Onayla',
  reject: 'Reddet',
  processing: '\u0130\u015fleniyor...',
  approveSuccess: '\u0130lan ba\u015far\u0131yla onayland\u0131.',
  rejectSuccess: '\u0130lan ba\u015far\u0131yla reddedildi.',
  actionError: '\u0130\u015flem ger\u00e7ekle\u015ftirilemedi.',
}

const statusLabels = {
  PENDING: 'Onay Bekliyor',
  APPROVED: 'Onayland\u0131',
  REJECTED: 'Reddedildi',
}

export default function AdminListingModeration() {
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [status, setStatus] = useState('PENDING')

  useEffect(() => {
    let active = true

    async function loadListings() {
      setLoading(true)
      setError('')
      setListings([])

      try {
        const response = await fetch(
          `${API_URL}/api/admin/listings?status=${status}`,
          { credentials: 'include' }
        )

        if (!response.ok) {
          throw new Error(tr.loadError)
        }

        const data = await response.json()

        if (active) {
          setListings(data.listings)
        }
      } catch (err) {
        if (active) {
          setListings([])
          setError(err.message)
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadListings()

    return () => {
      active = false
    }
  }, [status])

  async function moderateListing(id, action) {
    const actionText =
      action === 'approve' ? 'onaylamak' : 'reddetmek'

    const confirmed = window.confirm(
      `Bu ilan\u0131 ${actionText} istedi\u011finizden emin misiniz?`
    )

    if (!confirmed) return

    setBusyId(id)
    setError('')
    setMessage('')

    try {
      const response = await fetch(
        `${API_URL}/api/admin/listings/${id}/${action}`,
        {
          method: 'PATCH',
          credentials: 'include',
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || tr.actionError)
      }

      setListings((previous) =>
        previous.filter((listing) => listing.id !== id)
      )

      setMessage(
        action === 'approve'
          ? tr.approveSuccess
          : tr.rejectSuccess
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="admin-card">
      <h2>{tr.title}</h2>

      <div className="moderation-toolbar">
        <label htmlFor="moderation-status">
          {tr.statusLabel}
        </label>

        <select
          id="moderation-status"
          value={status}
          onChange={(event) => {
            setMessage('')
            setError('')
            setStatus(event.target.value)
          }}
        >
          <option value="PENDING">{tr.pending}</option>
          <option value="APPROVED">{tr.approved}</option>
          <option value="REJECTED">{tr.rejected}</option>
        </select>
      </div>

      {loading && <p>{tr.loading}</p>}

      {error && (
        <p role="alert" className="moderation-error">
          {error}
        </p>
      )}

      {message && (
        <p role="status" className="moderation-success">
          {message}
        </p>
      )}

      {!loading && !error && listings.length === 0 && (
        <p>{tr.noListings}</p>
      )}

      {!loading && !error && listings.map((listing) => (
        <article
          className="moderation-item"
          key={listing.id}
        >
          <div>
            <h3>{listing.title}</h3>

            <p>
              {listing.city} / {listing.district}
            </p>

            <p>
              Fiyat:{' '}
              {Number(listing.price).toLocaleString('tr-TR')} TL
            </p>

            <p>
              {tr.owner}: {listing.user?.name || tr.unknown}
            </p>

            <p>
              Durum:{' '}
              <strong>
                {statusLabels[listing.status] || listing.status}
              </strong>
            </p>
          </div>

          {listing.status === 'PENDING' && (
            <div className="moderation-actions">
              <button
                type="button"
                className="moderation-approve"
                disabled={busyId !== null}
                onClick={() =>
                  moderateListing(listing.id, 'approve')
                }
              >
                {busyId === listing.id
                  ? tr.processing
                  : tr.approve}
              </button>

              <button
                type="button"
                className="moderation-reject"
                disabled={busyId !== null}
                onClick={() =>
                  moderateListing(listing.id, 'reject')
                }
              >
                {busyId === listing.id
                  ? tr.processing
                  : tr.reject}
              </button>
            </div>
          )}
        </article>
      ))}
    </section>
  )
}
