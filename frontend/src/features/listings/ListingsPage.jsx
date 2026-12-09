// İLAN LİSTELEME SAYFASI (/ilanlar)
// Kalite kararı: Filtrelerin tek doğruluk kaynağı URL'dir (useSearchParams).
// - Sayfa yenilenince filtreler kaybolmaz, link paylaşılabilir, geri tuşu çalışır.
// - Sayfa URL'yi okur -> servisi çağırır -> sonucu gösterir. Başka kopya durum yoktur.
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, LoaderCircle, Search, SearchX, SlidersHorizontal, X } from 'lucide-react'
import { ListingError, fetchListings } from './listingsService.js'
import ListingCard from './ListingCard.jsx'
import { TURKIYE_ILLERI, getDistricts } from '../../data/turkiye.js'
import {
  LISTING_TYPE_LABELS,
  PROPERTY_TYPE_LABELS,
  ROOM_COUNT_OPTIONS,
  SORT_OPTIONS,
} from './listingFormat.js'
import './listings.css'

// Filtre panelindeki alanlar (arama kutusu ve sıralama hariç)
const FILTER_KEYS = [
  'city', 'district', 'listingType', 'propertyType',
  'minPrice', 'maxPrice', 'minArea', 'maxArea', 'roomCount',
]

function readFilters(searchParams) {
  return Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? '']))
}

export default function ListingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const queryString = searchParams.toString()
  // Sonuç, hangi sorgu (URL) için geldiğiyle birlikte saklanır
  const [result, setResult] = useState({ query: null, data: null, error: '' })
  const [filtersOpen, setFiltersOpen] = useState(false)
  const resultsRef = useRef(null)

  const search = searchParams.get('search') ?? ''
  const sort = searchParams.get('sort') ?? 'newest'
  const filters = readFilters(searchParams)
  const activeFilterCount = FILTER_KEYS.filter((key) => filters[key]).length
  const hasAnyFilter = activeFilterCount > 0 || search !== ''

  // URL her değiştiğinde ilanları yeniden getir
  useEffect(() => {
    // Yarış durumu koruması: kullanıcı hızlıca filtre değiştirirse,
    // geç dönen eski cevap yeni sonucun üzerine yazılmasın.
    let ignore = false

    fetchListings(Object.fromEntries(new URLSearchParams(queryString)))
      .then((data) => {
        if (!ignore) setResult({ query: queryString, data, error: '' })
      })
      .catch((error) => {
        if (ignore) return
        const message = error instanceof ListingError
          ? error.message
          : 'İlanlar yüklenirken beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.'
        setResult({ query: queryString, data: null, error: message })
      })

    return () => { ignore = true }
  }, [queryString])

  // URL'yi günceller. Filtre/arama/sıralama değişince sayfa 1'e döner;
  // aksi hâlde "3. sayfadayken filtre daralınca boş sayfa" hatası oluşur.
  function updateParams(changes, { resetPage = true } = {}) {
    const next = new URLSearchParams(searchParams)
    Object.entries(changes).forEach(([key, value]) => {
      const text = String(value ?? '').trim()
      if (text) next.set(key, text)
      else next.delete(key)
    })
    if (resetPage) next.delete('page')
    setSearchParams(next)
  }

  function clearFilters() {
    const next = new URLSearchParams()
    if (sort !== 'newest') next.set('sort', sort)
    setSearchParams(next)
  }

  function goToPage(page) {
    updateParams({ page: page > 1 ? page : '' }, { resetPage: false })
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // Türetilmiş durum: eldeki sonuç şu anki URL'ye ait değilse yenisi bekleniyordur.
  // "loading" ayrı bir state olarak tutulmaz; böylece veriyle çelişemez.
  const { data, error } = result
  const status = result.query !== queryString ? 'loading' : error ? 'error' : 'success'
  const listings = data?.listings ?? []
  const pagination = data?.pagination

  return (
    <main className="listings-page container">
      <div className="listings-header">
        <div>
          <span className="eyebrow">Tüm ilanlar</span>
          <h1>Sana uygun evi bul</h1>
        </div>
        {/* key: URL'deki arama değişince (ör. Temizle) kutu da sıfırlanır */}
        <SearchBar key={search} initialValue={search} onSearch={(value) => updateParams({ search: value })} />
      </div>

      <div className="listings-layout">
        <button
          className="listings-filter-toggle"
          type="button"
          onClick={() => setFiltersOpen(!filtersOpen)}
          aria-expanded={filtersOpen}
          aria-controls="listings-filters"
        >
          <SlidersHorizontal size={17} />
          Filtreler{activeFilterCount > 0 && <span className="listings-count-pill">{activeFilterCount}</span>}
        </button>

        <FilterPanel
          /* key: yalnızca filtreler URL'de değişince (Temizle, geri tuşu) form sıfırlanır */
          key={FILTER_KEYS.map((key) => filters[key]).join('|')}
          open={filtersOpen}
          initialFilters={filters}
          canClear={hasAnyFilter}
          onApply={(values) => { updateParams(values); setFiltersOpen(false) }}
          onClear={clearFilters}
        />

        <section className="listings-results" ref={resultsRef} aria-busy={status === 'loading'}>
          <div className="listings-toolbar">
            <p aria-live="polite">
              {status === 'success' && <><strong>{pagination.total}</strong> ilan bulundu</>}
              {status === 'loading' && <span className="listings-loading-text"><LoaderCircle size={16} className="listings-spin" /> Yükleniyor...</span>}
            </p>
            <label className="listings-sort">
              <span>Sırala</span>
              <select value={sort} onChange={(event) => updateParams({ sort: event.target.value === 'newest' ? '' : event.target.value })}>
                {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
          </div>

          {status === 'error' && (
            <div className="listings-state">
              <div className="alert error">{error}</div>
              <button className="button button-ghost" type="button" onClick={clearFilters}>Filtreleri temizle</button>
            </div>
          )}

          {status === 'loading' && !data && (
            <div className="listings-state"><LoaderCircle size={32} className="listings-spin" /><p>İlanlar yükleniyor...</p></div>
          )}

          {status !== 'error' && data && listings.length === 0 && (
            <div className="listings-state">
              <SearchX size={40} />
              <h2>Aramana uygun ilan bulunamadı</h2>
              <p>Filtreleri genişletmeyi veya farklı bir kelimeyle aramayı deneyebilirsin.</p>
              {hasAnyFilter && <button className="button button-primary" type="button" onClick={clearFilters}>Filtreleri temizle</button>}
            </div>
          )}

          {status !== 'error' && listings.length > 0 && (
            <>
              <div className={status === 'loading' ? 'listings-grid is-loading' : 'listings-grid'}>
                {listings.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
              </div>
              <Pagination pagination={pagination} disabled={status === 'loading'} onChange={goToPage} />
            </>
          )}
        </section>
      </div>
    </main>
  )
}

function SearchBar({ initialValue, onSearch }) {
  const [value, setValue] = useState(initialValue)

  return (
    <form
      className="listings-search"
      role="search"
      onSubmit={(event) => { event.preventDefault(); onSearch(value) }}
    >
      <Search size={18} />
      <input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Başlık veya açıklamada ara (ör. deniz manzaralı)"
        maxLength={100}
        aria-label="İlanlarda ara"
      />
      <button className="button button-primary" type="submit">Ara</button>
    </form>
  )
}

// Kalite kararı: Alanlar önce yerel "taslak"ta tutulur, "Filtrele"ye basınca URL'ye
// yazılır. Böylece her tuş vuruşunda yeni istek atılmaz (gereksiz API isteği azaltılır).
function FilterPanel({ open, initialFilters, canClear, onApply, onClear }) {
  const [draft, setDraft] = useState(initialFilters)
  const [formError, setFormError] = useState('')

  
const change = (event) => {
  const { name, value } = event.target

  setDraft((previous) => ({
    ...previous,
    [name]: value,
    ...(name === 'city' ? { district: '' } : {}),
  }))
}


  function submit(event) {
    event.preventDefault()
    // Arayüz doğrulaması kullanıcıya hızlı geri bildirim içindir;
    // servis de aynı kontrolü yapar (URL elle değiştirilirse diye: savunma katmanı).
    const tooHigh = (min, max) => min !== '' && max !== '' && Number(min) > Number(max)
    if (tooHigh(draft.minPrice, draft.maxPrice)) {
      setFormError('Minimum fiyat, maksimum fiyattan büyük olamaz.')
      return
    }
    if (tooHigh(draft.minArea, draft.maxArea)) {
      setFormError('Minimum metrekare, maksimum metrekareden büyük olamaz.')
      return
    }
    setFormError('')
    onApply(draft)
  }

  return (
    <aside id="listings-filters" className={open ? 'listings-filters open' : 'listings-filters'}>
      <form onSubmit={submit} noValidate>
        <div className="listings-filters-head">
          <h2>Filtreler</h2>
          {canClear && (
            <button className="listings-clear" type="button" onClick={onClear}><X size={14} /> Temizle</button>
          )}
        </div>

        {formError && <div className="alert error">{formError}</div>}

        
<label>
  İl
  <select name="city" value={draft.city} onChange={change}>
    <option value="">Tüm iller</option>
    {TURKIYE_ILLERI.map((city) => (
      <option key={city} value={city}>
        {city}
      </option>
    ))}
  </select>
</label>

        
<label>
  İlçe
  <select
    name="district"
    value={draft.district}
    onChange={change}
    disabled={!draft.city}
  >
    <option value="">Tüm ilçeler</option>
    {getDistricts(draft.city).map((district) => (
      <option key={district} value={district}>
        {district}
      </option>
    ))}
  </select>
</label>


        <fieldset className="listings-segment">
          <legend>İlan tipi</legend>
          {[['', 'Tümü'], ...Object.entries(LISTING_TYPE_LABELS)].map(([value, label]) => (
            <label key={value || 'all'} className={draft.listingType === value ? 'active' : ''}>
              <input type="radio" name="listingType" value={value} checked={draft.listingType === value} onChange={change} />
              {label}
            </label>
          ))}
        </fieldset>

        <label>Gayrimenkul türü
          <select name="propertyType" value={draft.propertyType} onChange={change}>
            <option value="">Tümü</option>
            {Object.entries(PROPERTY_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>

        <label>Oda sayısı
          <select name="roomCount" value={draft.roomCount} onChange={change}>
            <option value="">Tümü</option>
            {ROOM_COUNT_OPTIONS.map((room) => <option key={room} value={room}>{room}</option>)}
          </select>
        </label>

        <div className="listings-range">
          <span>Fiyat (TL)</span>
          <div>
            <input name="minPrice" type="number" min="0" inputMode="numeric" value={draft.minPrice} onChange={change} placeholder="En az" aria-label="Minimum fiyat" />
            <input name="maxPrice" type="number" min="0" inputMode="numeric" value={draft.maxPrice} onChange={change} placeholder="En çok" aria-label="Maksimum fiyat" />
          </div>
        </div>

        <div className="listings-range">
          <span>Metrekare (m²)</span>
          <div>
            <input name="minArea" type="number" min="0" inputMode="numeric" value={draft.minArea} onChange={change} placeholder="En az" aria-label="Minimum metrekare" />
            <input name="maxArea" type="number" min="0" inputMode="numeric" value={draft.maxArea} onChange={change} placeholder="En çok" aria-label="Maksimum metrekare" />
          </div>
        </div>

        <button className="button button-primary listings-apply" type="submit">Filtrele</button>
      </form>
    </aside>
  )
}

function Pagination({ pagination, disabled, onChange }) {
  const { page, totalPages } = pagination
  if (totalPages <= 1) return null
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1)

  return (
    <nav className="listings-pagination" aria-label="Sayfalama">
      <button type="button" onClick={() => onChange(page - 1)} disabled={disabled || page <= 1}>
        <ChevronLeft size={16} /> Önceki
      </button>
      {pages.map((number) => (
        <button
          key={number}
          type="button"
          className={number === page ? 'active' : ''}
          aria-current={number === page ? 'page' : undefined}
          onClick={() => onChange(number)}
          disabled={disabled}
        >
          {number}
        </button>
      ))}
      <button type="button" onClick={() => onChange(page + 1)} disabled={disabled || page >= totalPages}>
        Sonraki <ChevronRight size={16} />
      </button>
    </nav>
  )
}
