
import { useEffect, useMemo, useState } from 'react'
import {
  Search, RefreshCw, ChevronLeft, ChevronRight,
  Eye, CheckCircle2, XCircle, ImageOff
} from 'lucide-react'
import './AdminListingModeration.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const PAGE_SIZE = 8

const statusLabels = {
  PENDING: 'Onay Bekliyor',
  APPROVED: 'Onaylandı',
  REJECTED: 'Reddedildi'
}

const formatPrice = (price) =>
  new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0
  }).format(Number(price) || 0)

const formatDate = (date) =>
  date ? new Date(date).toLocaleDateString('tr-TR') : '—'

function getImageUrl(url) {
  if (!url || typeof url !== 'string') return null
  if (url.startsWith('/')) return `${API_URL}${url}`
  if (/^https?:\/\//i.test(url)) return url
  return null
}

export default function AdminListingModeration({ onStatsChange }) {
  const [listings, setListings] = useState([])
  const [status, setStatus] = useState('PENDING')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [selectedListing, setSelectedListing] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadListings() {
      setLoading(true)
      setError('')

      try {
        const query = new URLSearchParams()
        if (status !== 'ALL') query.set('status', status)

        const response = await fetch(
          `${API_URL}/api/admin/listings?${query.toString()}`,
          {
            credentials: 'include',
            signal: controller.signal
          }
        )

        if (!response.ok) {
          throw new Error('İlanlar yüklenemedi.')
        }

        const data = await response.json()
        setListings(Array.isArray(data.listings) ? data.listings : [])
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message || 'Bir hata oluştu.')
          setListings([])
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadListings()
    return () => controller.abort()
  }, [status, reloadKey])

  const filteredListings = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase('tr-TR')

    const result = listings.filter((listing) => {
      const searchable = [
        listing.title,
        listing.city,
        listing.district,
        listing.user?.name,
        listing.user?.email,
        String(listing.id)
      ].join(' ').toLocaleLowerCase('tr-TR')

      return searchable.includes(keyword)
    })

    return result.sort((a, b) => {
      if (sort === 'oldest') {
        return new Date(a.createdAt) - new Date(b.createdAt)
      }
      if (sort === 'priceHigh') {
        return Number(b.price) - Number(a.price)
      }
      if (sort === 'priceLow') {
        return Number(a.price) - Number(b.price)
      }
      return new Date(b.createdAt) - new Date(a.createdAt)
    })
  }, [listings, search, sort])

  const pageCount = Math.max(
    1,
    Math.ceil(filteredListings.length / PAGE_SIZE)
  )
  const currentPage = Math.min(page, pageCount)

  const visibleListings = filteredListings.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  )

  function refresh() {
    setReloadKey((value) => value + 1)
    setMessage('')
  }

  async function moderateListing(id, action) {
    const verb = action === 'approve' ? 'onaylamak' : 'reddetmek'

    if (!window.confirm(`Bu ilanı ${verb} istediğinize emin misiniz?`)) {
      return
    }

    setBusyId(id)
    setError('')
    setMessage('')

    try {
      const response = await fetch(
        `${API_URL}/api/admin/listings/${id}/${action}`,
        {
          method: 'PATCH',
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'İşlem başarısız.')
      }

      setListings((previous) =>
        previous.filter((listing) => listing.id !== id)
      )

      setSelectedListing(null)

      setMessage(
        action === 'approve'
          ? 'İlan başarıyla onaylandı.'
          : 'İlan başarıyla reddedildi.'
      )

      onStatsChange?.()
    } catch (err) {
      setError(err.message || 'İşlem gerçekleştirilemedi.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="admin-card moderation-v2">
      <div className="moderation-v2-header">
        <div>
          <h2>İlan Denetimi</h2>
          <p>İlanları inceleyin, arayın ve yönetin.</p>
        </div>

        <button
          type="button"
          className="moderation-v2-refresh"
          onClick={refresh}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Yenile
        </button>
      </div>

      <div className="moderation-v2-filters">
        <label className="moderation-v2-search">
          <Search size={18} />
          <input
            type="search"
            placeholder="İlan, şehir veya ilan sahibi ara..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </label>

        <select
          aria-label="İlan durumu"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
            setMessage('')
          }}
        >
          <option value="ALL">Tüm İlanlar</option>
          <option value="PENDING">Onay Bekleyenler</option>
          <option value="APPROVED">Onaylananlar</option>
          <option value="REJECTED">Reddedilenler</option>
        </select>

        <select
          aria-label="Sıralama"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value)
            setPage(1)
          }}
        >
          <option value="newest">En Yeni</option>
          <option value="oldest">En Eski</option>
          <option value="priceHigh">En Yüksek Fiyat</option>
          <option value="priceLow">En Düşük Fiyat</option>
        </select>
      </div>

      {message && (
        <p role="status" className="moderation-success">
          {message}
        </p>
      )}

      {error && (
        <p role="alert" className="moderation-error">
          {error}
        </p>
      )}

      {loading ? (
        <p>İlanlar yükleniyor...</p>
      ) : (
        <>
          <div className="moderation-v2-count">
            {filteredListings.length} ilan bulundu
          </div>

          {filteredListings.length === 0 ? (
            <p>Seçilen kriterlere uygun ilan bulunamadı.</p>
          ) : (
            <div className="moderation-v2-table-wrap">
              <table className="moderation-v2-table">
                <thead>
                  <tr>
                    <th>İlan</th>
                    <th>İlan Sahibi</th>
                    <th>Fiyat</th>
                    <th>Durum</th>
                    <th>Tarih</th>
                    <th>İşlem</th>
                  </tr>
                </thead>

                <tbody>
                  {visibleListings.map((listing) => {
                    const thumbnail = getImageUrl(listing.images?.[0]?.url)

                    return (
                      <tr key={listing.id}>
                        <td>
                          <div className="moderation-v2-listing">
                            {thumbnail ? (
                              <img
                                src={thumbnail}
                                alt=""
                                loading="lazy"
                              />
                            ) : (
                              <div className="moderation-v2-placeholder">
                                <ImageOff size={21} />
                              </div>
                            )}

                            <div>
                              <strong>{listing.title}</strong>
                              <small>
                                {listing.city} / {listing.district}
                              </small>
                            </div>
                          </div>
                        </td>

                        <td>
                          <strong>{listing.user?.name || 'Bilinmiyor'}</strong>
                          <small>{listing.user?.email}</small>
                        </td>

                        <td>{formatPrice(listing.price)}</td>

                        <td>
                          <span
                            className={`moderation-v2-status ${listing.status.toLowerCase()}`}
                          >
                            {statusLabels[listing.status] || listing.status}
                          </span>
                        </td>

                        <td>{formatDate(listing.createdAt)}</td>

                        <td>
                          <button
                            className="moderation-v2-detail-button"
                            type="button"
                            onClick={() => setSelectedListing(listing)}
                          >
                            <Eye size={16} />
                            İncele
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {pageCount > 1 && (
            <div className="moderation-v2-pagination">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage(currentPage - 1)}
              >
                <ChevronLeft size={18} />
                Önceki
              </button>

              <span>Sayfa {currentPage} / {pageCount}</span>

              <button
                type="button"
                disabled={currentPage === pageCount}
                onClick={() => setPage(currentPage + 1)}
              >
                Sonraki
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </>
      )}

      {selectedListing && (
        <div
          className="moderation-v2-overlay"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedListing(null)
            }
          }}
        >
          <div
            className="moderation-v2-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="moderation-detail-title"
          >
            <div className="moderation-v2-modal-header">
              <h2 id="moderation-detail-title">İlan Detayları</h2>
              <button
                type="button"
                onClick={() => setSelectedListing(null)}
                aria-label="Kapat"
              >
                ✕
              </button>
            </div>

            <h3>{selectedListing.title}</h3>

            {selectedListing.images?.length > 0 && (
              <div className="moderation-v2-gallery">
                {selectedListing.images.map((img) => {
                  const src = getImageUrl(img.url)
                  return src ? (
                    <img
                      key={img.id}
                      src={src}
                      alt="İlan fotoğrafı"
                      loading="lazy"
                    />
                  ) : null
                })}
              </div>
            )}

            <div className="moderation-v2-details">
              <p><strong>İlan No:</strong> {selectedListing.id}</p>
              <p><strong>Şehir:</strong> {selectedListing.city}</p>
              <p><strong>İlçe:</strong> {selectedListing.district}</p>
              <p><strong>Fiyat:</strong> {formatPrice(selectedListing.price)}</p>
              <p><strong>Alan:</strong> {selectedListing.area} m²</p>
              <p><strong>Oda:</strong> {selectedListing.roomCount || '—'}</p>
              <p><strong>İlan Sahibi:</strong> {selectedListing.user?.name || '—'}</p>
              <p><strong>E-posta:</strong> {selectedListing.user?.email || '—'}</p>
              <p><strong>Durum:</strong> {statusLabels[selectedListing.status]}</p>
              <p><strong>Tarih:</strong> {formatDate(selectedListing.createdAt)}</p>
            </div>

            <div className="moderation-v2-description">
              <strong>Açıklama</strong>
              <p>{selectedListing.description}</p>
            </div>

            {selectedListing.status === 'PENDING' && (
              <div className="moderation-v2-actions">
                <button
                  type="button"
                  className="moderation-approve"
                  disabled={busyId !== null}
                  onClick={() =>
                    moderateListing(selectedListing.id, 'approve')
                  }
                >
                  <CheckCircle2 size={18} />
                  {busyId === selectedListing.id
                    ? 'İşleniyor...'
                    : 'İlanı Onayla'}
                </button>

                <button
                  type="button"
                  className="moderation-reject"
                  disabled={busyId !== null}
                  onClick={() =>
                    moderateListing(selectedListing.id, 'reject')
                  }
                >
                  <XCircle size={18} />
                  İlanı Reddet
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
