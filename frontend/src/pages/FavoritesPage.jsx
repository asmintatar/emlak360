import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { BedDouble, Building2, Heart, Home, MapPin, Square } from 'lucide-react'
import { useAuth } from '../useAuth'
import { useFavorites } from '../features/favorites/useFavorites'
import './FavoritesPage.css'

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
  const { removeFavorite } = useFavorites()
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

    request('/favorites', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setState({ userId, favorites: data.favorites })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ userId, error: error.message })
      })

    return () => controller.abort()
  }, [request, userId])

  const handleRemove = async (listingId) => {
    setActionError('')
    setRemovingId(listingId)
    try {
      // Paylaşılan favori durumu da güncellenir; böylece diğer sayfalardaki kalpler de boşalır.
      await removeFavorite(listingId)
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
  if (!user) return <Navigate to="/giris" replace state={{ message: 'Favorilerini görmek için giriş yapmalısın.' }} />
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
              onRemove={handleRemove}
              removing={removingId === favorite.listingId}
            />
          ))}
        </div>
      )}
    </main>
  )
}
