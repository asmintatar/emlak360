// FAVORİ (KALP) BUTONU (Leyla)
// Kübra'nın ilan kartlarına ve detay sayfasına eklenmek üzere hazırlanmıştır:
//   <FavoriteButton listingId={listing.id} />
// Davranış:
//   - Giriş yapılmamışsa kalp kırmızı olmaz; kullanıcı mesajla giriş sayfasına yönlendirilir.
//   - Giriş yapılmışsa ilan favorilere eklenir/çıkarılır ve bu kalıcı olarak kaydedilir.
//   - İşlem başarısız olursa kalp eski hâline döner ve hata kullanıcıya gösterilir.
// Stil: Nurşen'in App.css içindeki .favorite-button sınıfları kullanılır.
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { useAuth } from '../../useAuth'
import { useFavorites } from './useFavorites'
import './favorites.css'

export default function FavoriteButton({ listingId, className = '' }) {
  const { user } = useAuth()
  const { isFavorite, addFavorite, removeFavorite } = useFavorites()
  const navigate = useNavigate()
  const location = useLocation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const active = Boolean(user) && isFavorite(listingId)

  const toggle = async (event) => {
    // Kart bir bağlantının içindeyse tıklama detay sayfasına gitmesin.
    event.preventDefault()
    event.stopPropagation()

    if (!user) {
      navigate('/giris', {
        state: { message: 'Favorilere eklemek için giriş yapmalısın.', from: location.pathname },
      })
      return
    }

    setBusy(true)
    setError('')
    try {
      if (active) await removeFavorite(listingId)
      else await addFavorite(listingId)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  const label = active ? 'Favorilerden çıkar' : 'Favorilere ekle'

  return (
    <>
      <button
        className={`favorite-button${active ? ' active' : ''}${className ? ` ${className}` : ''}`}
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={active}
        aria-label={label}
        title={error || label}
      >
        <Heart size={18} fill={active ? 'currentColor' : 'none'} />
      </button>
      {error && <span className="favorite-error" role="alert">{error}</span>}
    </>
  )
}
