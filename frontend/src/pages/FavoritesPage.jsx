import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { BedDouble, Building2, Heart, Home, MapPin, Square } from 'lucide-react'
import { useAuth } from '../useAuth'
import './FavoritesPage.css'

// Backend favori API'si hazır olana kadar sahte veri kullanılıyor.
// Veri yapısı docs/architecture/API_CONTRACT.md içindeki
// GET /api/favorites yanıtıyla aynıdır; backend gelince USE_MOCK_DATA = false yapılacak.
const USE_MOCK_DATA = true

const MOCK_FAVORITES = [
  {
    listingId: 1,
    createdAt: '2026-11-20T10:00:00.000Z',
    listing: {
      id: 1,
      title: 'Deniz Manzaralı Modern Daire',
      price: '7250000.00',
      listingType: 'SALE',
      propertyType: 'APARTMENT',
      city: 'Muğla',
      district: 'Marmaris',
      area: 155,
      roomCount: '3+1',
      status: 'APPROVED',
      images: [{ id: 1, url: 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=900&q=85' }],
    },
  },
  {
    listingId: 3,
    createdAt: '2026-11-18T15:30:00.000Z',
    listing: {
      id: 3,
      title: 'Sakin Bahçe Katı Daire',
      price: '25000.00',
      listingType: 'RENT',
      propertyType: 'APARTMENT',
      city: 'Ankara',
      district: 'Çankaya',
      area: 118,
      roomCount: '2+1',
      status: 'APPROVED',
      images: [],
    },
  },
  {
    listingId: 2,
    createdAt: '2026-11-10T09:00:00.000Z',
    listing: {
      id: 2,
      title: 'Şehir Merkezinde Lüks Villa',
      price: '32000000.00',
      listingType: 'SALE',
      propertyType: 'VILLA',
      city: 'İstanbul',
      district: 'Beşiktaş',
      area: 420,
      roomCount: '5+2',
      status: 'REJECTED',
      images: [{ id: 3, url: 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=900&q=85' }],
    },
  },
]

// Değerler Yağız'ın ilan formuyla aynıdır (ListingManagement.jsx).
const LISTING_TYPE_LABELS = { SALE: 'Satılık', RENT: 'Kiralık' }
const PROPERTY_TYPE_LABELS = { APARTMENT: 'Daire', VILLA: 'Villa', LAND: 'Arsa' }

// Prisma Decimal alanı API'den string olarak gelebilir ("7250000.00"), bu yüzden Number() ile çeviriyoruz.
function formatPrice(price) {
  return `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(Number(price))} TL`
}

function FavoriteCard({ favorite, onRemove, removing }) {
  const { listing } = favorite
  const isActive = listing.status === 'APPROVED'
  const coverImage = listing.images?.[0]?.url
  const listingType = LISTING_TYPE_LABELS[listing.listingType] ?? listing.listingType
  const propertyType = PROPERTY_TYPE_LABELS[listing.propertyType] ?? listing.propertyType

  return (
    <article className={isActive ? 'listing-card' : 'listing-card favorite-inactive'}>
      <div className="listing-image-wrap">
        {coverImage
          ? <img src={coverImage} alt={listing.title} />
          : <div className="favorite-no-image"><Building2 size={36} /></div>}
        <button
          className="favorite-button active"
          type="button"
          onClick={() => onRemove(listing.id)}
          disabled={removing}
          aria-label={`${listing.title} ilanını favorilerden çıkar`}
          title="Favorilerden çıkar"
        >
          <Heart size={18} fill="currentColor" />
        </button>
        {!isActive && <span className="favorite-badge">Yayında değil</span>}
      </div>
      <div className="listing-body">
        <div className="listing-price">
          {formatPrice(listing.price)}
          {listing.listingType === 'RENT' && <small> / ay</small>}
        </div>
        <h3>
          {isActive ? <Link to={`/ilanlar/${listing.id}`}>{listing.title}</Link> : listing.title}
        </h3>
        <p><MapPin size={15} /> {listing.district}, {listing.city}</p>
        <div className="listing-meta">
          <span><Home size={16} /> {listingType} {propertyType}</span>
          {listing.roomCount && <span><BedDouble size={16} /> {listing.roomCount}</span>}
          <span><Square size={16} /> {listing.area} m²</span>
        </div>
      </div>
    </article>
  )
}

export default function FavoritesPage() {
  const { user, loading, sessionError, refreshSession, request } = useAuth()
  const [state, setState] = useState(null)
  const [removingId, setRemovingId] = useState(null)
  const [actionError, setActionError] = useState('')
  const userId = user?.id

  // Liste, ait olduğu kullanıcıyla birlikte saklanır; oturum değişirse eski kullanıcının favorileri gösterilmez.
  const current = state?.userId === userId ? state : null
  const favorites = current?.favorites ?? []

  useEffect(() => {
    if (!userId) return
    const controller = new AbortController()

    const load = USE_MOCK_DATA
      ? Promise.resolve({ favorites: MOCK_FAVORITES })
      : request('/favorites', { signal: controller.signal })

    load
      .then((data) => {
        if (!controller.signal.aborted) setState({ userId, favorites: data.favorites })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ userId, error: error.message })
      })

    return () => controller.abort()
  }, [request, userId])

  const removeFavorite = async (listingId) => {
    setActionError('')
    setRemovingId(listingId)
    try {
      if (!USE_MOCK_DATA) {
        await request(`/favorites/${listingId}`, { method: 'DELETE' })
      }
      setState((prev) => ({
        ...prev,
        favorites: prev.favorites.filter((item) => item.listingId !== listingId),
      }))
    } catch (error) {
      setActionError(error.message)
    } finally {
      setRemovingId(null)
    }
  }

  if (loading) return <main className="loading-page"><div className="loading-spinner" /> Oturum kontrol ediliyor...</main>
  if (sessionError) return <main className="container"><p role="alert">{sessionError}</p><button onClick={() => refreshSession()}>Tekrar dene</button></main>
  if (!user) return <Navigate to="/giris" replace />
  if (!current) return <main className="loading-page"><div className="loading-spinner" /> Favoriler yükleniyor...</main>

  return (
    <main className="container favorites-page">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Hesabım</span>
          <h2>Favori ilanlarım</h2>
        </div>
        {favorites.length > 0 && <span className="favorites-count">{favorites.length} ilan</span>}
      </div>

      {current.error && <div className="alert error" role="alert">{current.error}</div>}
      {actionError && <div className="alert error" role="alert">{actionError}</div>}

      {!current.error && favorites.length === 0 && (
        <div className="favorites-empty">
          <Heart size={40} />
          <h3>Henüz favori ilanın yok</h3>
          <p>Beğendiğin ilanlardaki kalp simgesine tıklayarak onları buraya ekleyebilirsin.</p>
          <Link className="button button-primary" to="/ilanlar">İlanlara göz at</Link>
        </div>
      )}

      {favorites.length > 0 && (
        <div className="listing-grid">
          {favorites.map((favorite) => (
            <FavoriteCard
              key={favorite.listingId}
              favorite={favorite}
              onRemove={removeFavorite}
              removing={removingId === favorite.listingId}
            />
          ))}
        </div>
      )}
    </main>
  )
}
