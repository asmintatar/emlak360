
import { useEffect, useState } from 'react'
import {
  Link,
  Navigate,
  useNavigate,
  useParams,
  useLocation,
} from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ClipboardList,
  CloudUpload,
  Eye,
  Home,
  ImagePlus,
  MapPin,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react'

import { useAuth } from '../useAuth'
import { TURKIYE_ILLERI, getDistricts } from '../data/turkiye'
import './ListingManagement.css'

const API_ORIGIN = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/api\/?$/, '').replace(/\/$/, '')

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

const statusLabels = {
  PENDING: 'Onay bekliyor',
  APPROVED: 'Onaylandı',
  REJECTED: 'Reddedildi',
}

const propertyLabels = {
  APARTMENT: 'Daire',
  VILLA: 'Villa',
  LAND: 'Arsa',
  OFFICE: 'İş yeri',
}

const steps = [
  { title: 'İlan Bilgileri', icon: Building2 },
  { title: 'Konum ve Özellikler', icon: MapPin },
  { title: 'Fotoğraflar', icon: ImagePlus },
  { title: 'Önizleme', icon: Eye },
]

const MAX_IMAGES = 10
const MAX_FILE_SIZE = 5 * 1024 * 1024
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
]

function formatPrice(value) {
  const number = Number(value)

  if (!Number.isFinite(number)) return '—'

  return `${number.toLocaleString('tr-TR')} TL`
}

function getImageURL(path) {
  if (!path) return ''

  if (/^https?:\/\//i.test(path)) return path

  return `${API_ORIGIN}${path}`
}

function ListingAuth({ children }) {
  const {
    user,
    loading,
    sessionError,
    refreshSession,
  } = useAuth()

  if (loading) {
    return (
      <main className="container">
        <p>Oturum kontrol ediliyor...</p>
      </main>
    )
  }

  if (sessionError) {
    return (
      <main className="container">
        <p role="alert">{sessionError}</p>
        <button
          type="button"
          onClick={() => refreshSession()}
        >
          Tekrar dene
        </button>
      </main>
    )
  }

  if (!user) {
    return <Navigate to="/giris" replace />
  }

  return children
}

function ListingForm({ editing = false }) {
  const { id } = useParams()
  const { request } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState(initialForm)
  const [step, setStep] = useState(0)

  const [loading, setLoading] = useState(editing)
  const [loadFailed, setLoadFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [selectedImages, setSelectedImages] = useState([])
  const [imagePreviews, setImagePreviews] = useState([])
  const [existingImages, setExistingImages] = useState([])
  const [dragging, setDragging] = useState(false)

  const districts = getDistricts(form.city)
  const totalImages =
    existingImages.length + selectedImages.length

  useEffect(() => {
    if (!editing) return

    const controller = new AbortController()

    async function loadListing() {
      try {
        const data = await request('/users/me/listings', {
          signal: controller.signal,
        })

        if (controller.signal.aborted) return

        const listing = data.listings.find(
          (item) => String(item.id) === String(id)
        )

        if (!listing) {
          throw new Error(
            'İlan bulunamadı veya erişim yetkiniz yok.'
          )
        }

        setForm({
          title: listing.title || '',
          description: listing.description || '',
          price: String(listing.price ?? ''),
          listingType: listing.listingType || 'SALE',
          propertyType: listing.propertyType || 'APARTMENT',
          city: listing.city || '',
          district: listing.district || '',
          address: listing.address || '',
          area: String(listing.area ?? ''),
          roomCount: listing.roomCount || '',
        })

        setExistingImages(listing.images || [])
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message)
          setLoadFailed(true)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadListing()

    return () => controller.abort()
  }, [editing, id, request])

  useEffect(() => {
    const urls = selectedImages.map((file) =>
      URL.createObjectURL(file)
    )

    setImagePreviews(urls)

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [selectedImages])

  function updateField(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === 'city' ? { district: '' } : {}),
      ...(name === 'propertyType' && value === 'LAND'
        ? { roomCount: '' }
        : {}),
    }))

    setError('')
  }

  function handleChange(event) {
    updateField(event.target.name, event.target.value)
  }

  function validateStep(currentStep) {
    if (currentStep === 0) {
      if (form.title.trim().length < 5) {
        return 'İlan başlığı en az 5 karakter olmalıdır.'
      }

      if (form.title.trim().length > 150) {
        return 'İlan başlığı en fazla 150 karakter olabilir.'
      }

      if (form.description.trim().length < 10) {
        return 'Açıklama en az 10 karakter olmalıdır.'
      }

      if (form.description.trim().length > 5000) {
        return 'Açıklama en fazla 5000 karakter olabilir.'
      }

      if (
        !Number.isFinite(Number(form.price)) ||
        Number(form.price) <= 0 ||
        Number(form.price) > 9999999999999.99
      ) {
        return 'Geçerli bir fiyat giriniz.'
      }
    }

    if (currentStep === 1) {
      if (!form.city || !form.district) {
        return 'İl ve ilçe seçimi zorunludur.'
      }

      if (!Number.isFinite(Number(form.area)) ||
          Number(form.area) <= 0) {
        return 'Geçerli bir metrekare bilgisi giriniz.'
      }
    }

    if (currentStep === 2) {
      if (totalImages > MAX_IMAGES) {
        return 'En fazla 10 fotoğraf ekleyebilirsiniz.'
      }
    }

    return ''
  }

  function nextStep() {
    const validationError = validateStep(step)

    if (validationError) {
      setError(validationError)
      return
    }

    setError('')
    setStep((previous) => Math.min(previous + 1, 3))

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function previousStep() {
    setError('')
    setStep((previous) => Math.max(previous - 1, 0))

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function addImages(files) {
    const incomingFiles = Array.from(files || [])

    if (incomingFiles.length === 0) return

    const newFiles = [...selectedImages, ...incomingFiles]

    if (
      existingImages.length + newFiles.length >
      MAX_IMAGES
    ) {
      setError(
        'Bir ilana en fazla 10 fotoğraf ekleyebilirsiniz.'
      )
      return
    }

    const invalidFile = newFiles.some(
      (file) =>
        !ALLOWED_TYPES.includes(file.type) ||
        file.size > MAX_FILE_SIZE
    )

    if (invalidFile) {
      setError(
        'Fotoğraflar JPEG, PNG veya WebP olmalı ve 5 MB sınırını aşmamalıdır.'
      )
      return
    }

    setSelectedImages(newFiles)
    setError('')
  }

  function removeSelectedImage(index) {
    setSelectedImages((previous) =>
      previous.filter((_, i) => i !== index)
    )
  }

  async function removeExistingImage(imageId) {
    if (
      !window.confirm(
        'Bu fotoğrafı kalıcı olarak silmek istiyor musunuz?'
      )
    ) {
      return
    }

    try {
      await request(
        `/listings/${id}/images/${imageId}`,
        { method: 'DELETE' }
      )

      setExistingImages((previous) =>
        previous.filter((image) => image.id !== imageId)
      )

      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (step !== 3 || saving) return

    for (let index = 0; index <= 2; index++) {
      const validationError = validateStep(index)

      if (validationError) {
        setStep(index)
        setError(validationError)
        return
      }
    }

    setSaving(true)
    setError('')

    let listingId = editing ? id : null

    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        listingType: form.listingType,
        propertyType: form.propertyType,
        city: form.city,
        district: form.district,
        address: form.address.trim(),
        area: Number(form.area),
        roomCount:
          form.propertyType === 'LAND'
            ? ''
            : form.roomCount.trim(),
      }

      const result = await request(
        editing ? `/listings/${id}` : '/listings',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        }
      )

      listingId = editing ? id : result.listing.id

      if (selectedImages.length > 0) {
        const imageData = new FormData()

        selectedImages.forEach((file) =>
          imageData.append('images', file)
        )

        try {
          await request(
            `/listings/${listingId}/images`,
            {
              method: 'POST',
              body: imageData,
            }
          )
        } catch (uploadError) {
          navigate(`/ilan-duzenle/${listingId}`, {
            replace: true,
            state: {
              message:
                'İlan kaydedildi ancak fotoğraflar yüklenemedi.',
            },
          })
          return
        }
      }

      navigate('/ilanlarim', {
        state: {
          message:
            result.message || 'İlan başarıyla kaydedildi.',
        },
      })
    } catch (err) {
      setError(err.message || 'İlan kaydedilemedi.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <main className="container">
        <p>İlan yükleniyor...</p>
      </main>
    )
  }

  if (loadFailed) {
    return (
      <main className="container">
        <p className="alert error" role="alert">
          {error}
        </p>
        <Link to="/ilanlarim">İlanlarıma dön</Link>
      </main>
    )
  }

  return (
    <main className="container listing-wizard-page">
      <div className="listing-wizard-heading">
        <div>
          <span className="listing-wizard-eyebrow">
            EMLAK360
          </span>

          <h1>
            {editing
              ? 'İlanını Düzenle'
              : 'Yeni İlan Oluştur'}
          </h1>

          <p>
            {editing
              ? 'İlan bilgilerini ve fotoğraflarını güncelle.'
              : 'Gayrimenkulünü birkaç kolay adımda tanıt.'}
          </p>
        </div>

        <Link
          to="/ilanlarim"
          className="listing-wizard-back"
        >
          <ArrowLeft size={17} />
          İlanlarıma dön
        </Link>
      </div>

      <div className="listing-wizard-layout">
        <section className="listing-wizard-card">
          <div className="listing-wizard-steps">
            {steps.map((item, index) => {
              const Icon = item.icon

              return (
                <div
                  key={item.title}
                  className={
                    'listing-wizard-step ' +
                    (index === step ? 'active ' : '') +
                    (index < step ? 'completed' : '')
                  }
                >
                  <span className="listing-wizard-step-icon">
                    {index < step
                      ? <Check size={17} />
                      : <Icon size={18} />}
                  </span>

                  <span className="listing-wizard-step-label">
                    {item.title}
                  </span>
                </div>
              )
            })}
          </div>

          <div className="listing-wizard-progress">
            <div
              style={{
                width: `${((step + 1) / 4) * 100}%`,
              }}
            />
          </div>

          {error && (
            <div
              className="listing-wizard-error"
              role="alert"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {step === 0 && (
              <div className="listing-wizard-content">
                <div className="listing-wizard-section-title">
                  <span>01 / 04</span>
                  <h2>İlan bilgileri</h2>
                  <p>
                    Önce gayrimenkulünü tanımlayalım.
                  </p>
                </div>

                <h3>İlan türü</h3>

                <div className="listing-wizard-choice-grid two">
                  {[
                    ['SALE', 'Satılık', 'Gayrimenkul satışı'],
                    ['RENT', 'Kiralık', 'Kiralama ilanı'],
                  ].map(([value, label, sub]) => (
                    <button
                      key={value}
                      type="button"
                      className={
                        'listing-wizard-choice ' +
                        (form.listingType === value
                          ? 'selected'
                          : '')
                      }
                      onClick={() =>
                        updateField('listingType', value)
                      }
                    >
                      <strong>{label}</strong>
                      <small>{sub}</small>
                      {form.listingType === value && (
                        <CheckCircle2 size={19} />
                      )}
                    </button>
                  ))}
                </div>

                <h3>Gayrimenkul türü</h3>

                <div className="listing-wizard-choice-grid four">
                  {[
                    ['APARTMENT', 'Daire', '🏢'],
                    ['VILLA', 'Villa', '🏡'],
                    ['LAND', 'Arsa', '🌳'],
                    ['OFFICE', 'İş yeri', '🏬'],
                  ].map(([value, label, emoji]) => (
                    <button
                      key={value}
                      type="button"
                      className={
                        'listing-wizard-choice property ' +
                        (form.propertyType === value
                          ? 'selected'
                          : '')
                      }
                      onClick={() =>
                        updateField('propertyType', value)
                      }
                    >
                      <span className="listing-wizard-emoji">
                        {emoji}
                      </span>

                      <strong>{label}</strong>

                      {form.propertyType === value && (
                        <CheckCircle2 size={18} />
                      )}
                    </button>
                  ))}
                </div>

                <div className="listing-wizard-field">
                  <label htmlFor="listing-title">
                    İlan başlığı *
                  </label>

                  <input
                    id="listing-title"
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    maxLength={150}
                    placeholder="Örn. Merkezi konumda ferah 3+1 daire"
                  />
                </div>

                <div className="listing-wizard-field">
                  <label htmlFor="listing-description">
                    Açıklama *
                  </label>

                  <textarea
                    id="listing-description"
                    name="description"
                    rows={6}
                    maxLength={5000}
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Gayrimenkulün özelliklerini, avantajlarını ve çevresini anlat..."
                  />

                  <small>
                    {form.description.length} / 5000 karakter
                  </small>
                </div>

                <div className="listing-wizard-field">
                  <label htmlFor="listing-price">
                    {form.listingType === 'RENT'
                      ? 'Aylık kira bedeli (TL) *'
                      : 'Satış fiyatı (TL) *'}
                  </label>

                  <input
                    id="listing-price"
                    name="price"
                    type="number"
                    min="0.01"
                    max="9999999999999.99"
                    step="0.01"
                    value={form.price}
                    onChange={handleChange}
                    placeholder="Örn. 4500000"
                  />

                  {Number(form.price) > 0 && (
                    <small>
                      {formatPrice(form.price)}
                    </small>
                  )}
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="listing-wizard-content">
                <div className="listing-wizard-section-title">
                  <span>02 / 04</span>
                  <h2>Konum ve özellikler</h2>
                  <p>
                    Gayrimenkulün bulunduğu yeri ve
                    fiziksel özelliklerini belirt.
                  </p>
                </div>

                <div className="listing-wizard-fields-grid">
                  <div className="listing-wizard-field">
                    <label htmlFor="listing-city">
                      İl *
                    </label>

                    <select
                      id="listing-city"
                      name="city"
                      value={form.city}
                      onChange={handleChange}
                    >
                      <option value="">İl seçiniz</option>

                      {TURKIYE_ILLERI.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="listing-wizard-field">
                    <label htmlFor="listing-district">
                      İlçe *
                    </label>

                    <select
                      id="listing-district"
                      name="district"
                      value={form.district}
                      onChange={handleChange}
                      disabled={!form.city}
                    >
                      <option value="">
                        {form.city
                          ? 'İlçe seçiniz'
                          : 'Önce il seçiniz'}
                      </option>

                      {districts.map((district) => (
                        <option
                          key={district}
                          value={district}
                        >
                          {district}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="listing-wizard-field">
                  <label htmlFor="listing-address">
                    Açık adres
                  </label>

                  <input
                    id="listing-address"
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Mahalle, cadde, sokak..."
                  />
                </div>

                <div className="listing-wizard-fields-grid">
                  <div className="listing-wizard-field">
                    <label htmlFor="listing-area">
                      Metrekare (m²) *
                    </label>

                    <input
                      id="listing-area"
                      name="area"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={form.area}
                      onChange={handleChange}
                      placeholder="Örn. 135"
                    />
                  </div>

                  {form.propertyType !== 'LAND' && (
                    <div className="listing-wizard-field">
                      <label htmlFor="listing-rooms">
                        Oda sayısı
                      </label>

                      <select
                        id="listing-rooms"
                        name="roomCount"
                        value={form.roomCount}
                        onChange={handleChange}
                      >
                        <option value="">Seçiniz</option>

                        {[
                          '1+0',
                          '1+1',
                          '2+1',
                          '3+1',
                          '4+1',
                          '4+2',
                          '5+1',
                          '5+2',
                          '6+1',
                          '6+2',
                          '7+1',
                        ].map((room) => (
                          <option
                            key={room}
                            value={room}
                          >
                            {room}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="listing-wizard-tip">
                  <MapPin size={20} />

                  <div>
                    <strong>Doğru konum önemli</strong>
                    <p>
                      İl ve ilçe bilgileri, alıcıların
                      ilanını filtrelerle bulmasını sağlar.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="listing-wizard-content">
                <div className="listing-wizard-section-title">
                  <span>03 / 04</span>
                  <h2>İlan fotoğrafları</h2>
                  <p>
                    Gayrimenkulünü en iyi yansıtan
                    fotoğrafları ekle.
                  </p>
                </div>

                <div
                  className={
                    'listing-wizard-upload ' +
                    (dragging ? 'dragging' : '')
                  }
                  onDragOver={(event) => {
                    event.preventDefault()
                    setDragging(true)
                  }}
                  onDragLeave={(event) => {
                    event.preventDefault()
                    setDragging(false)
                  }}
                  onDrop={(event) => {
                    event.preventDefault()
                    setDragging(false)
                    addImages(event.dataTransfer.files)
                  }}
                >
                  <div className="listing-wizard-upload-icon">
                    <CloudUpload size={34} />
                  </div>

                  <h3>Fotoğraflarını buraya sürükle</h3>

                  <p>Veya bilgisayarından fotoğraf seç</p>

                  <label
                    className="listing-wizard-upload-button"
                    htmlFor="listing-upload-input"
                  >
                    <Upload size={17} />
                    Fotoğraf Seç
                  </label>

                  <input
                    id="listing-upload-input"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={saving}
                    onChange={(event) => {
                      addImages(event.target.files)
                      event.target.value = ''
                    }}
                  />

                  <small>
                    JPEG, PNG, WebP · Maksimum 10 fotoğraf ·
                    Fotoğraf başına 5 MB
                  </small>
                </div>

                <div className="listing-wizard-images-heading">
                  <h3>Seçilen Fotoğraflar</h3>
                  <span>
                    {totalImages} / {MAX_IMAGES}
                  </span>
                </div>

                {totalImages === 0 ? (
                  <div className="listing-wizard-empty">
                    <ImagePlus size={28} />
                    <p>Henüz fotoğraf eklenmedi.</p>
                  </div>
                ) : (
                  <div className="listing-wizard-gallery">
                    {existingImages.map((image, index) => (
                      <div
                        className="listing-wizard-photo"
                        key={`existing-${image.id}`}
                      >
                        <img
                          src={getImageURL(image.url)}
                          alt={`Mevcut fotoğraf ${index + 1}`}
                        />

                        {index === 0 && (
                          <span className="listing-wizard-cover">
                            İlk fotoğraf
                          </span>
                        )}

                        <button
                          type="button"
                          title="Fotoğrafı sil"
                          disabled={saving}
                          onClick={() =>
                            removeExistingImage(image.id)
                          }
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}

                    {imagePreviews.map((preview, index) => (
                      <div
                        className="listing-wizard-photo"
                        key={preview}
                      >
                        <img
                          src={preview}
                          alt={`Yeni fotoğraf ${index + 1}`}
                        />

                        {existingImages.length === 0 &&
                          index === 0 && (
                            <span className="listing-wizard-cover">
                              İlk fotoğraf
                            </span>
                          )}

                        <button
                          type="button"
                          title="Fotoğrafı kaldır"
                          disabled={saving}
                          onClick={() =>
                            removeSelectedImage(index)
                          }
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="listing-wizard-tip">
                  <ImagePlus size={20} />

                  <div>
                    <strong>Fotoğraf önerisi</strong>
                    <p>
                      İlk fotoğrafı en etkileyici açıdan
                      seç. Salon, mutfak, odalar ve dış
                      cepheyi göstermen ilanı güçlendirir.
                      Fotoğraf eklemek isteğe bağlıdır.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="listing-wizard-content">
                <div className="listing-wizard-section-title">
                  <span>04 / 04</span>
                  <h2>İlan önizlemesi</h2>
                  <p>
                    Kaydetmeden önce bilgilerini son kez
                    kontrol et.
                  </p>
                </div>

                <div className="listing-wizard-preview">
                  {totalImages > 0 ? (
                    <img
                      className="listing-wizard-preview-image"
                      src={
                        existingImages.length > 0
                          ? getImageURL(existingImages[0].url)
                          : imagePreviews[0]
                      }
                      alt="İlan kapak önizlemesi"
                    />
                  ) : (
                    <div className="listing-wizard-preview-empty">
                      <Home size={48} />
                      <span>Fotoğraf eklenmedi</span>
                    </div>
                  )}

                  <div className="listing-wizard-preview-body">
                    <div className="listing-wizard-preview-tags">
                      <span>
                        {form.listingType === 'SALE'
                          ? 'Satılık'
                          : 'Kiralık'}
                      </span>

                      <span>
                        {propertyLabels[form.propertyType]}
                      </span>
                    </div>

                    <h3>{form.title || 'İlan başlığı'}</h3>

                    <p className="listing-wizard-preview-location">
                      <MapPin size={16} />

                      {form.city || 'İl'}
                      {' / '}
                      {form.district || 'İlçe'}
                    </p>

                    <strong className="listing-wizard-preview-price">
                      {formatPrice(form.price)}
                    </strong>

                    <div className="listing-wizard-preview-specs">
                      <span>{form.area} m²</span>

                      {form.roomCount && (
                        <span>{form.roomCount}</span>
                      )}

                      <span>{totalImages} fotoğraf</span>
                    </div>
                  </div>
                </div>

                <div className="listing-wizard-description-preview">
                  <h3>İlan açıklaması</h3>
                  <p>{form.description}</p>
                </div>

                <div className="listing-wizard-tip success">
                  <CheckCircle2 size={21} />

                  <div>
                    <strong>Kaydetmeye hazırsın!</strong>
                    <p>
                      İlan kaydedildikten sonra yönetici
                      onayına gönderilir.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="listing-wizard-actions">
              {step > 0 ? (
                <button
                  type="button"
                  className="listing-wizard-secondary"
                  onClick={previousStep}
                  disabled={saving}
                >
                  <ArrowLeft size={17} />
                  Geri
                </button>
              ) : (
                <Link
                  to="/ilanlarim"
                  className="listing-wizard-secondary"
                >
                  Vazgeç
                </Link>
              )}

              {step < 3 ? (
                <button
                  type="button"
                  className="listing-wizard-primary"
                  onClick={nextStep}
                >
                  Devam Et
                  <ArrowRight size={17} />
                </button>
              ) : (
                <button
                  type="submit"
                  className="listing-wizard-primary"
                  disabled={saving}
                >
                  <Save size={17} />

                  {saving
                    ? 'Kaydediliyor...'
                    : editing
                      ? 'Değişiklikleri Kaydet'
                      : 'İlanı Oluştur'}
                </button>
              )}
            </div>
          </form>
        </section>

        <aside className="listing-wizard-sidebar">
          <div className="listing-wizard-side-card">
            <div className="listing-wizard-side-icon">
              <ClipboardList size={22} />
            </div>

            <h3>İlan özeti</h3>

            <div className="listing-wizard-summary-row">
              <span>İşlem</span>
              <strong>
                {form.listingType === 'SALE'
                  ? 'Satılık'
                  : 'Kiralık'}
              </strong>
            </div>

            <div className="listing-wizard-summary-row">
              <span>Emlak türü</span>
              <strong>
                {propertyLabels[form.propertyType]}
              </strong>
            </div>

            <div className="listing-wizard-summary-row">
              <span>Konum</span>
              <strong>
                {form.city
                  ? `${form.city}${form.district ? ` / ${form.district}` : ''}`
                  : 'Belirtilmedi'}
              </strong>
            </div>

            <div className="listing-wizard-summary-row">
              <span>Fotoğraf</span>
              <strong>{totalImages} / 10</strong>
            </div>

            <div className="listing-wizard-summary-price">
              <span>İlan fiyatı</span>
              <strong>
                {Number(form.price) > 0
                  ? formatPrice(form.price)
                  : 'Henüz girilmedi'}
              </strong>
            </div>
          </div>

          <div className="listing-wizard-side-note">
            <CheckCircle2 size={21} />

            <p>
              İlanın kaydedildikten sonra yönetici
              tarafından değerlendirilecektir.
            </p>
          </div>
        </aside>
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
  const [message, setMessage] = useState(
    location.state?.message || ''
  )
  const [deleting, setDeleting] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    request('/users/me/listings', {
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) {
          setListings(data.listings || [])
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => controller.abort()
  }, [request])

  async function deleteListing(id) {
    if (
      !window.confirm(
        'Bu ilanı silmek istediğinize emin misiniz?'
      )
    ) {
      return
    }

    setDeleting(id)
    setError('')
    setMessage('')

    try {
      const result = await request(`/listings/${id}`, {
        method: 'DELETE',
      })

      setListings((previous) =>
        previous.filter((listing) => listing.id !== id)
      )

      setMessage(result.message || 'İlan silindi.')
    } catch (err) {
      setError(err.message)
    } finally {
      setDeleting(null)
    }
  }

  return (
    <main className="container listing-wizard-page">
      <div className="listing-wizard-heading">
        <div>
          <span className="listing-wizard-eyebrow">
            EMLAK360
          </span>

          <h1>İlanlarım</h1>
          <p>
            İlanlarını görüntüle, düzenle ve yönet.
          </p>
        </div>

        <Link
          className="listing-wizard-primary"
          to="/ilan-ver"
        >
          <ImagePlus size={18} />
          Yeni İlan Ekle
        </Link>
      </div>

      {message && (
        <p className="listing-wizard-message" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="listing-wizard-error" role="alert">
          {error}
        </p>
      )}

      {loading && <p>İlanlar yükleniyor...</p>}

      {!loading && !error && listings.length === 0 && (
        <div className="listing-wizard-card listing-wizard-empty-state">
          <Building2 size={40} />

          <h2>Henüz bir ilan oluşturmadın</h2>
          <p>İlk ilanını hemen ekleyebilirsin.</p>

          <Link
            to="/ilan-ver"
            className="listing-wizard-primary"
          >
            Yeni İlan Oluştur
          </Link>
        </div>
      )}

      <div className="listing-wizard-my-grid">
        {listings.map((listing) => (
          <article
            className="listing-wizard-my-card"
            key={listing.id}
          >
            {listing.images?.length > 0 ? (
              <img
                className="listing-wizard-my-cover"
                src={getImageURL(listing.images[0].url)}
                alt={listing.title}
                loading="lazy"
              />
            ) : (
              <div className="listing-wizard-my-no-image">
                <Building2 size={38} />
                <span>Fotoğraf yok</span>
              </div>
            )}

            <div className="listing-wizard-my-body">
              <span
                className={
                  'listing-wizard-status ' +
                  String(listing.status).toLowerCase()
                }
              >
                {statusLabels[listing.status] ||
                  listing.status}
              </span>

              <h2>{listing.title}</h2>

              <p className="listing-wizard-my-location">
                <MapPin size={15} />
                {listing.city} / {listing.district}
              </p>

              <strong className="listing-wizard-my-price">
                {formatPrice(listing.price)}
              </strong>

              <p>
                {listing.area} m²
                {listing.roomCount
                  ? ` · ${listing.roomCount}`
                  : ''}
              </p>

              <div className="listing-wizard-my-actions">
                <Link
                  to={`/ilan-duzenle/${listing.id}`}
                  className="listing-wizard-secondary"
                >
                  Düzenle
                </Link>

                <button
                  type="button"
                  className="listing-wizard-delete"
                  disabled={deleting !== null}
                  onClick={() =>
                    deleteListing(listing.id)
                  }
                >
                  <Trash2 size={16} />

                  {deleting === listing.id
                    ? 'Siliniyor...'
                    : 'Sil'}
                </button>
              </div>
            </div>
          </article>
        ))}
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
