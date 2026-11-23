// İLAN GÖRÜNTÜLEME YARDIMCILARI
// Veritabanındaki enum değerlerini (SALE, APARTMENT...) kullanıcıya gösterilecek
// Türkçe metinlere çevirir. Listeleme ve detay sayfası aynı sözlüğü kullanır;
// böylece bir etiket değişirse tek yerden güncellenir.

export const LISTING_TYPE_LABELS = {
  SALE: 'Satılık',
  RENT: 'Kiralık',
}

export const PROPERTY_TYPE_LABELS = {
  APARTMENT: 'Daire',
  HOUSE: 'Müstakil Ev / Villa',
  LAND: 'Arsa',
  COMMERCIAL: 'İşyeri',
}

// Oda sayısı filtresi seçenekleri (servis birebir eşleşme yapar)
export const ROOM_COUNT_OPTIONS = ['1+0', '1+1', '2+1', '3+1', '4+1', '5+1', '5+2']

export const SORT_OPTIONS = [
  { value: 'newest', label: 'En yeni' },
  { value: 'oldest', label: 'En eski' },
  { value: 'price_asc', label: 'Fiyat: düşükten yükseğe' },
  { value: 'price_desc', label: 'Fiyat: yüksekten düşüğe' },
]

const priceFormatter = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 })

// 7250000 -> "7.250.000 TL"; kiralıkta "28.000 TL / ay"
export function formatPrice(price, listingType) {
  if (!Number.isFinite(price)) return 'Fiyat belirtilmemiş'
  const text = `${priceFormatter.format(price)} TL`
  return listingType === 'RENT' ? `${text} / ay` : text
}

const dateFormatter = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })

// "2026-11-20T10:00:00.000Z" -> "20 Kasım 2026"
export function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '-' : dateFormatter.format(date)
}

export function formatLocation(listing) {
  return [listing.district, listing.city].filter(Boolean).join(', ')
}

// Bilinmeyen bir değer gelirse ham değeri göster (sessizce boş bırakma)
export function labelOf(labels, value) {
  return labels[value] ?? value ?? '-'
}
