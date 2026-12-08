// İLAN DETAY SAYFASI (/ilanlar/:id)
// Kalite kararları:
// - Yalnızca herkese açık bilgiler gösterilir: ilan sahibinin sadece adı (e-posta vb. yok).
// - Geçersiz numara (400) ile bulunamayan/onaysız ilan (404) farklı mesaj alır.
// - Favori ve iletişim işlevleri Leyla'nın sorumluluğundadır; burada yalnızca yer ayrılmıştır.
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, CalendarDays, Home, ImageOff, LoaderCircle, MapPin, Square, Tag, UserRound,
} from 'lucide-react'
import { ListingError, fetchListingById } from './listingsService.js'
import {
  LISTING_TYPE_LABELS,
  PROPERTY_TYPE_LABELS,
  formatArea,
  formatDate,
  formatLocation,
  formatPrice,
  labelOf,
} from './listingFormat.js'
import './listings.css'

export default function ListingDetailPage() {
  const { id } = useParams()
  // Sonuç, hangi ilan numarası için geldiğiyle birlikte saklanır (bkz. ListingsPage)
  const [result, setResult] = useState({ id: null, listing: null, error: null })

  useEffect(() => {
    let ignore = false
    fetchListingById(id)
      .then(({ listing }) => {
        if (!ignore) setResult({ id, listing, error: null })
      })
      .catch((error) => {
        if (ignore) return
        const status = error instanceof ListingError ? error.status : 500
        setResult({ id, listing: null, error: { status, message: error.message } })
      })
    return () => { ignore = true }
  }, [id])

  if (result.id !== id) {
    return (
      <main className="listings-detail container">
        <div className="listings-state"><LoaderCircle size={32} className="listings-spin" /><p>İlan yükleniyor...</p></div>
      </main>
    )
  }

  if (result.error) return <DetailError status={result.error.status} />

  const { listing } = result

  return (
    <main className="listings-detail container">
      <BackLink />

      {/* key: başka ilana geçilince galeri ilk görselden başlasın */}
      <Gallery key={listing.id} images={(listing.images ?? []).map((image) => image.url)} title={listing.title} />

      <div className="listings-detail-layout">
        <div className="listings-detail-main">
          <div className="listings-detail-badges">
            <span className={`listings-badge static ${listing.listingType === 'RENT' ? 'rent' : 'sale'}`}>
              {labelOf(LISTING_TYPE_LABELS, listing.listingType)}
            </span>
            <span className="listings-detail-type">{labelOf(PROPERTY_TYPE_LABELS, listing.propertyType)}</span>
          </div>
          <h1>{listing.title}</h1>
          <p className="listings-detail-location"><MapPin size={17} /> {formatLocation(listing)}</p>

          <section className="listings-detail-section">
            <h2>Özellikler</h2>
            <dl className="listings-detail-features">
              <div><dt><Tag size={16} /> İlan no</dt><dd>{listing.id}</dd></div>
              <div><dt><Home size={16} /> Gayrimenkul türü</dt><dd>{labelOf(PROPERTY_TYPE_LABELS, listing.propertyType)}</dd></div>
              <div><dt><Tag size={16} /> İlan tipi</dt><dd>{labelOf(LISTING_TYPE_LABELS, listing.listingType)}</dd></div>
              <div><dt><Square size={16} /> Metrekare</dt><dd>{formatArea(listing.area)}</dd></div>
              <div><dt><Home size={16} /> Oda sayısı</dt><dd>{listing.roomCount ?? 'Belirtilmemiş'}</dd></div>
              <div><dt><MapPin size={16} /> İl / İlçe</dt><dd>{listing.city} / {listing.district}</dd></div>
              <div><dt><CalendarDays size={16} /> Yayın tarihi</dt><dd>{formatDate(listing.createdAt)}</dd></div>
            </dl>
          </section>

          <section className="listings-detail-section">
            <h2>Açıklama</h2>
            <p className="listings-detail-description">{listing.description || 'Açıklama eklenmemiş.'}</p>
          </section>
        </div>

        <aside className="listings-detail-side">
          <div className="listings-detail-card">
            <span className="listings-detail-price-label">Fiyat</span>
            <div className="listings-detail-price">{formatPrice(listing.price, listing.listingType)}</div>
            <div className="listings-detail-owner">
              <span className="listings-detail-avatar"><UserRound size={18} /></span>
              <div>
                <small>İlan sahibi</small>
                <strong>{listing.user?.name ?? 'Bilinmiyor'}</strong>
              </div>
            </div>
            <p className="listings-detail-date"><CalendarDays size={15} /> {formatDate(listing.createdAt)} tarihinde yayınlandı</p>
          </div>

          {/*
            ===== LEYLA İÇİN ENTEGRASYON ALANI =====
            Favori butonu ve iletişim formu bileşenleri buraya eklenecek.
            Kullanılabilecek bilgiler: listing.id (ilan numarası), listing.user.id (ilan sahibi).
            Örnek: <FavoriteButton listingId={listing.id} />
                   <ContactForm listingId={listing.id} ownerId={listing.user?.id} />
            Bu kutu (data-integration-slot) bileşenler eklenince kaldırılabilir.
          */}
          <div className="listings-integration-slot" data-integration-slot="favorite-contact">
            <strong>Favori ve iletişim alanı</strong>
            <span>Leyla tarafından eklenecek</span>
          </div>
        </aside>
      </div>
    </main>
  )
}

// Kullanıcı listeden geldiyse geri döner (filtreleri korunur); doğrudan linkle geldiyse /ilanlar'a gider
function BackLink() {
  const navigate = useNavigate()
  const cameFromSite = (window.history.state?.idx ?? 0) > 0

  return (
    <button
      className="listings-back"
      type="button"
      onClick={() => (cameFromSite ? navigate(-1) : navigate('/ilanlar'))}
    >
      <ArrowLeft size={16} /> İlanlara dön
    </button>
  )
}

function Gallery({ images, title }) {
  const [active, setActive] = useState(0)

  if (images.length === 0) {
    return (
      <div className="listings-gallery">
        <div className="listings-gallery-main listings-no-image"><ImageOff size={36} /><span>Bu ilan için görsel eklenmemiş</span></div>
      </div>
    )
  }

  return (
    <div className="listings-gallery">
      <div className="listings-gallery-main">
        <img src={images[active]} alt={`${title} - görsel ${active + 1}`} />
        {images.length > 1 && <span className="listings-gallery-counter">{active + 1} / {images.length}</span>}
      </div>
      {images.length > 1 && (
        <div className="listings-gallery-thumbs">
          {images.map((src, index) => (
            <button
              key={src + index}
              type="button"
              className={index === active ? 'active' : ''}
              onClick={() => setActive(index)}
              aria-label={`${index + 1}. görseli göster`}
              aria-current={index === active ? 'true' : undefined}
            >
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function DetailError({ status }) {
  const invalid = status === 400
  const notFound = status === 404
  const title = invalid ? 'Geçersiz ilan numarası' : notFound ? 'İlan bulunamadı' : 'Bir hata oluştu'
  const message = invalid
    ? 'Adresteki ilan numarası geçerli değil. Lütfen bağlantıyı kontrol edin.'
    : notFound
      ? 'Bu ilan kaldırılmış, henüz onaylanmamış ya da hiç var olmamış olabilir.'
      : 'İlan yüklenirken beklenmeyen bir sorun oluştu. Lütfen daha sonra tekrar deneyin.'

  return (
    <main className="listings-detail container">
      <div className="listings-state">
        <ImageOff size={40} />
        <h2>{title}</h2>
        <p>{message}</p>
        <Link className="button button-primary" to="/ilanlar">Tüm ilanlara dön</Link>
      </div>
    </main>
  )
}
