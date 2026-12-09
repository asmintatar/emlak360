
import turkiyeData from './turkiye.json'

// İl ve ilçe isimlerini Türkçe olarak alır.
const cities = turkiyeData.data.map((city) => ({
  name: city.name.local,
  districts: city.district.map((district) => district.name.local),
}))

// Türkçe alfabetik sıralama
const collator = new Intl.Collator('tr-TR')

export const TURKIYE_ILLERI = cities
  .map((city) => city.name)
  .sort(collator.compare)

// Seçilen ile ait ilçeleri döndürür.
export function getDistricts(cityName) {
  const city = cities.find((item) => item.name === cityName)

  return city
    ? [...city.districts].sort(collator.compare)
    : []
}
