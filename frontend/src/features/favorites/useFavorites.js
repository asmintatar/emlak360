// Favori durumunu uygulama genelinde paylaşan context.
// Yapı Zemzem'in useAuth.js / auth.jsx ayrımıyla aynıdır.
import { createContext, useContext } from 'react'

export const FavoritesContext = createContext(null)

export function useFavorites() {
  return useContext(FavoritesContext)
}
