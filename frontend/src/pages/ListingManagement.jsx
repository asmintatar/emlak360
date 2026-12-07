import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useLocation } from 'react-router-dom'
import { useAuth } from '../useAuth'
import './ListingManagement.css'

const statusLabels = {
  PENDING: 'Onay bekliyor',
  APPROVED: 'Onaylandı',
  REJECTED: 'Reddedildi',
}

const initialForm = {
  title: '',
  description: '',
  price: '',
  listingType: 'SALE',
  propertyType: 'APARTMENT',
  city: '',
  district: '',
  address: '',
  area: '',
  roomCount: '',
}

function ListingAuth({ children }) {
  const { user, loading, sessionError, refreshSession } = useAuth()

  if (loading) {
    return <main className="loading-page">Oturum kontrol ediliyor...</main>
  }

  if (sessionError) {
    return (
      <main className="container">
        <p role="alert">{sessionError}</p>
        <button onClick={() => refreshSession()}>Tekrar dene</button>
      </main>
    )
  }

  if (!user) return <Navigate to="/giris" replace />

  return children
}

function ListingForm({ editing = false }) {
  const { id } = useParams()
  const { request } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState(initialForm)
  const [loading, setLoading] = useState(editing)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [loadFailed, setLoadFailed] = useState(false)
  const [selectedImages, setSelectedImages] = useState([])
const [existingImages, setExistingImages] = useState([])
const [imagePreviews, setImagePreviews] = useState([])

  useEffect(() => {
    if (!editing) return

    const controller = new AbortController()

    request('/users/me/listings', {
      signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return

        const listing = data.listings.find(
          (item) => String(item.id) === id
        )

        if (!listing) {
          throw new Error('İlan bulunamadı veya erişim yetkiniz yok.')
        }
        setExistingImages(listing.images || [])

        setForm({
          title: listing.title,
          description: listing.description,
          price: listing.price,
          listingType: listing.listingType,
          propertyType: listing.propertyType,
          city: listing.city,
          district: listing.district,
          address: listing.address || '',
          area: listing.area,
          roomCount: listing.roomCount || '',
        })
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.message)
          setLoadFailed(true)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [editing, id, request])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }
useEffect(() => {
  return () => {
    imagePreviews.forEach((url) => URL.revokeObjectURL(url))
  }
}, [imagePreviews])

function handleImageSelection(event) {
  const files = [
  ...selectedImages,
  ...Array.from(event.target.files || []),
]
  setError('')

  if (existingImages.length + files.length > 10) {
    setError('Bir ilana en fazla 10 fotoğraf eklenebilir.')
    event.target.value = ''
    return
  }

  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
  ]

  const invalidFile = files.some(
    (file) =>
      !allowedTypes.includes(file.type) ||
      file.size > 5 * 1024 * 1024
  )

  if (invalidFile) {
    setError('Fotoğraflar JPEG, PNG veya WebP formatında ve en fazla 5 MB olmalıdır.')
    event.target.value = ''
    return
  }

  setSelectedImages(files)
setImagePreviews(files.map((file) => URL.createObjectURL(file)))
event.target.value = ''
}
function removeSelectedImage(index) {
  const files = selectedImages.filter(
    (_, fileIndex) => fileIndex !== index
  )

  setSelectedImages(files)
  setImagePreviews(files.map((file) => URL.createObjectURL(file)))
  setError('')
}
async function removeExistingImage(imageId) {
  if (!window.confirm('Bu fotoğrafı silmek istiyor musunuz?')) {
    return
  }

  try {
    await request(`/listings/${id}/images/${imageId}`, {
      method: 'DELETE',
    })

    setExistingImages((previous) =>
      previous.filter((image) => image.id !== imageId)
    )
  } catch (error) {
    setError(error.message)
  }
}
  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)

    try {
      const payload = {
        ...form,
        price: Number(form.price),
        area: Number(form.area),
      }

      const data = await request(
        editing ? `/listings/${id}` : '/listings',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )
  if (selectedImages.length > 0) {
  const listingId = editing ? id : data.listing.id
  const imageData = new FormData()

  selectedImages.forEach((file) => {
    imageData.append('images', file)
  })

  try {
    await request(`/listings/${listingId}/images`, {
      method: 'POST',
      body: imageData,
    })
  } catch (uploadError) {
    navigate(`/ilan-duzenle/${listingId}`, {
      replace: true,
      state: {
        message: 'İlan kaydedildi ancak fotoğraflar yüklenemedi.',
      },
    })
    setError(uploadError.message)
    return
  }
}

      navigate('/ilanlarim', {
        state: { message: data.message },
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <main className="loading-page">İlan yükleniyor...</main>
  }

  if (loadFailed) {
    return (
      <main className="container">
        <p className="alert error" role="alert">{error}</p>
        <Link to="/ilanlarim">İlanlarıma dön</Link>
      </main>
    )
  }

  return (
    <main className="container profile-page listing-management">
      <div className="profile-content">
        <section className="profile-card">
          <h1>{editing ? 'İlanı Düzenle' : 'Yeni İlan Oluştur'}</h1>

          {error && (
            <div className="alert error" role="alert">{error}</div>
          )}

          <form onSubmit={handleSubmit}>
            <label>
              İlan başlığı
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                minLength={5}
                maxLength={150}
                required
              />
            </label>

            <label>
              Açıklama
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                minLength={10}
                maxLength={5000}
                rows={5}
                required
              />
            </label>

            <label>
              Fiyat (TL)
              <input
                name="price"
                type="number"
                min="0.01"
                max="9999999999999.99"
                step="0.01"
                value={form.price}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              İlan türü
              <select
                name="listingType"
                value={form.listingType}
                onChange={handleChange}
              >
                <option value="SALE">Satılık</option>
                <option value="RENT">Kiralık</option>
              </select>
            </label>

            <label>
              Emlak türü
              <select
                name="propertyType"
                value={form.propertyType}
                onChange={handleChange}
              >
                <option value="APARTMENT">Daire</option>
                <option value="VILLA">Villa</option>
                <option value="LAND">Arsa</option>
                <option value="OFFICE">İş yeri</option>
              </select>
            </label>

            <label>
              İl
              <input
                name="city"
                value={form.city}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              İlçe
              <input
                name="district"
                value={form.district}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Adres
              <input
                name="address"
                value={form.address}
                onChange={handleChange}
              />
            </label>

            <label>
              Metrekare
              <input
                name="area"
                type="number"
                min="0.01"
                step="0.01"
                value={form.area}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Oda sayısı
              <input
                name="roomCount"
                value={form.roomCount}
                onChange={handleChange}
                placeholder="Örn. 3+1"
              />
            </label>
            <div style={{ gridColumn: '1 / -1' }}>
  <label>
    İlan Fotoğrafları

    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      multiple
      onChange={handleImageSelection}
      disabled={saving}
    />
  </label>

  <p>
    En fazla 10 fotoğraf. Fotoğraf başına maksimum 5 MB.
  </p>

  <div className="listing-image-grid">
    {existingImages.map((image) => (
      <div key={image.id}>
        <img
          src={`${(import.meta.env.VITE_API_URL || '/api').replace(/\/api\/?$/, '')}${image.url}`}
          alt="İlan fotoğrafı"
        />

        <button
          type="button"
          disabled={saving}
          onClick={() => removeExistingImage(image.id)}
        >
          Fotoğrafı Sil
        </button>
      </div>
    ))}

    {imagePreviews.map((preview, index) => (
      <div key={preview}>
        <img
          src={preview}
          alt={`Yeni fotoğraf ${index + 1}`}
        />

        <button
          type="button"
          disabled={saving}
        onClick={() => removeSelectedImage(index)}
        >
          Kaldır
        </button>
      </div>
    ))}
  </div>
</div>

            <button
              className="small-primary"
              type="submit"
              disabled={saving}
            >
              {saving
                ? 'Kaydediliyor...'
                : editing
                  ? 'Değişiklikleri Kaydet'
                  : 'İlanı Oluştur'}
            </button>

            <Link to="/ilanlarim">İlanlarıma dön</Link>
          </form>
        </section>
      </div>
    </main>
  )
}

function MyListings() {
  const { request } = useAuth()
  const location = useLocation()

  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState(location.state?.message || '')
  const [deleting, setDeleting] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    request('/users/me/listings', {
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) {
          setListings(data.listings)
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [request])

  async function deleteListing(id) {
    if (!window.confirm('Bu ilanı silmek istediğinize emin misiniz?')) {
      return
    }

    setDeleting(id)
    setError('')
    setMessage('')

    try {
      const data = await request(`/listings/${id}`, {
        method: 'DELETE',
      })

      setListings((previous) =>
        previous.filter((listing) => listing.id !== id)
      )

      setMessage(data.message)
    } catch (err) {
      setError(err.message)
    } finally {
      setDeleting(null)
    }
  }

  return (
    <main className="container profile-page listing-management">
      <div className="profile-content">
        <section className="profile-card">
          <h1>İlanlarım</h1>

          <Link className="button button-primary" to="/ilan-ver">
            Yeni İlan Ekle
          </Link>

          {message && (
            <div className="alert success" role="status">{message}</div>
          )}

          {error && (
            <div className="alert error" role="alert">{error}</div>
          )}

          {loading && <p>İlanlar yükleniyor...</p>}

          {!loading && !error && listings.length === 0 && (
            <p>Henüz oluşturduğunuz bir ilan bulunmuyor.</p>
          )}

          {listings.map((listing) => (
            <section className="profile-card" key={listing.id}>
                {listing.images?.length > 0 && (
  <div className="listing-image-grid">
    {listing.images.map((image) => (
      <div key={image.id}>
        <img
          src={`${(import.meta.env.VITE_API_URL || '/api').replace(/\/api\/?$/, '')}${image.url}`}
          alt={listing.title}
        />
      </div>
    ))}
  </div>
)}
              <h2>{listing.title}</h2>

              <p>{listing.description}</p>

              <p>
                {Number(listing.price).toLocaleString('tr-TR')} TL
              </p>

              <p>{listing.city} / {listing.district}</p>

              <p>
                {listing.area} m²
                {listing.roomCount && ` - ${listing.roomCount}`}
              </p>

              <p>
                Durum: {statusLabels[listing.status] || listing.status}
              </p>

              <Link
                className="button button-primary"
                to={`/ilan-duzenle/${listing.id}`}
              >
                Düzenle
              </Link>

              {' '}

              <button
                type="button"
                disabled={deleting !== null}
                onClick={() => deleteListing(listing.id)}
              >
                {deleting === listing.id ? 'Siliniyor...' : 'Sil'}
              </button>
            </section>
          ))}
        </section>
      </div>
    </main>
  )
}

export function CreateListingPage() {
  return (
    <ListingAuth>
      <ListingForm />
    </ListingAuth>
  )
}

export function EditListingPage() {
  const { id } = useParams()

  return (
    <ListingAuth>
      <ListingForm key={id} editing />
    </ListingAuth>
  )
}

export function MyListingsPage() {
  return (
    <ListingAuth>
      <MyListings />
    </ListingAuth>
  )
}