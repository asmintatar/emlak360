// İLAN KARTI
// Görsel tasarım Nurşen'in App.css'teki .listing-card sınıflarından gelir.
// Favori butonu (Leyla): bağlantının (<Link>) dışına konur; buton bağlantı içinde olursa
// tıklama detay sayfasına gider ve HTML açısından da geçersiz olur.
import { Link } from 'react-router-dom'
import { Home, ImageOff, MapPin, Square, Tag } from 'lucide-react'
import {
  LISTING_TYPE_LABELS,
  PROPERTY_TYPE_LABELS,
  firstImageUrl,
  formatArea,
  formatLocation,
  formatPrice,
  labelOf,
} from './listingFormat.js'
import FavoriteButton from '../favorites/FavoriteButton.jsx'

export default function ListingCard({ listing }) {
  const image = firstImageUrl(listing)

  return (
    <article className="listing-card listings-card">
      <Link className="listings-card-link" to={`/ilanlar/${listing.id}`}>
        <div className="listing-image-wrap">
          {image ? (
            <img src={image} alt={listing.title} loading="lazy" />
          ) : (
            <div className="listings-no-image"><ImageOff size={28} /><span>Görsel yok</span></div>
          )}
          <span className={`listings-badge ${listing.listingType === 'RENT' ? 'rent' : 'sale'}`}>
            {labelOf(LISTING_TYPE_LABELS, listing.listingType)}
          </span>
        </div>
        <div className="listing-body">
          <div className="listing-price">{formatPrice(listing.price, listing.listingType)}</div>
          <h3>{listing.title}</h3>
          <p><MapPin size={15} /> {formatLocation(listing)}</p>
          <div className="listing-meta">
            <span><Home size={16} /> {labelOf(PROPERTY_TYPE_LABELS, listing.propertyType)}</span>
            <span><Square size={16} /> {formatArea(listing.area)}</span>
            {listing.roomCount && <span><Tag size={16} /> {listing.roomCount}</span>}
          </div>
        </div>
      </Link>
      <FavoriteButton listingId={listing.id} />
    </article>
  )
}
