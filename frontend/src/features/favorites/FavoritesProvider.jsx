// FAVORİ DURUMU SAĞLAYICISI (Leyla)
// Giriş yapan kullanıcının favori ilan numaralarını bir kez yükler (GET /api/favorites/ids)
// ve tüm sayfalardaki kalp butonlarına paylaştırır. Böylece:
//   - her kart için ayrı istek atılmaz,
//   - bir sayfada favoriye eklenen ilan diğer sayfalarda da kırmızı görünür,
//   - oturum kapanınca favori bilgisi temizlenir.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { requestApi } from '../../api'
import { useAuth } from '../../useAuth'
import { FavoritesContext } from './useFavorites'

const EMPTY = new Set()

export function FavoritesProvider({ children }) {
  const { user, request } = useAuth()
  const userId = user?.id
  // Liste, ait olduğu kullanıcıyla birlikte saklanır; oturum değişince eski kullanıcının favorileri kullanılmaz.
  const [state, setState] = useState(null)
  const current = userId && state?.userId === userId ? state : null
  const favoriteIds = current?.ids ?? EMPTY

  useEffect(() => {
    if (!userId) return
    const controller = new AbortController()
    // Arka plan yüklemesi olduğu için requestApi kullanılır: bu istek başarısız olursa
    // kullanıcı oturumdan atılmaz, sadece kalpler boş görünür. Ekleme/çıkarma gibi
    // kullanıcının kendi başlattığı işlemler ise useAuth().request ile yapılır.
    requestApi('/favorites/ids', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setState({ userId, ids: new Set(data.listingIds) })
      })
      .catch(() => {
        // Favori durumu yüklenemezse kalpler boş görünür; tıklama yine çalışır.
        if (!controller.signal.aborted) setState({ userId, ids: new Set() })
      })
    return () => controller.abort()
  }, [userId])

  const updateIds = useCallback((listingId, shouldContain) => {
    setState((prev) => {
      if (!prev || prev.userId !== userId) return prev
      const ids = new Set(prev.ids)
      if (shouldContain) ids.add(listingId)
      else ids.delete(listingId)
      return { ...prev, ids }
    })
  }, [userId])

  const addFavorite = useCallback(async (listingId) => {
    updateIds(listingId, true)
    try {
      await request('/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId }),
      })
    } catch (error) {
      // 409: zaten favorilerde, yani istenen durum zaten sağlanmış.
      if (error.status !== 409) {
        updateIds(listingId, false)
        throw error
      }
    }
  }, [request, updateIds])

  const removeFavorite = useCallback(async (listingId) => {
    updateIds(listingId, false)
    try {
      await request(`/favorites/${listingId}`, { method: 'DELETE' })
    } catch (error) {
      // 404: zaten favorilerde değil, yani istenen durum zaten sağlanmış.
      if (error.status !== 404) {
        updateIds(listingId, true)
        throw error
      }
    }
  }, [request, updateIds])

  const value = useMemo(() => ({
    isFavorite: (listingId) => favoriteIds.has(listingId),
    addFavorite,
    removeFavorite,
  }), [favoriteIds, addFavorite, removeFavorite])

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
}
