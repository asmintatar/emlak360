# Yağız Demirci — İlan Yönetimi DİR/DREAD Risk Analizi

**Tarih:** 29 Kasım 2026
**Sorumlu:** Yağız Demirci
**Kapsam:** İlan oluşturma, düzenleme, silme, görsel yönetimi ve kullanıcının kendi ilanlarını görüntülemesi.

## Puanlama

DREAD kriterleri her risk için 1-10 aralığında puanlanmıştır. Ortalama risk skoru beş kriterin aritmetik ortalaması alınarak hesaplanmıştır.

| Risk | Damage | Reproducibility | Exploitability | Affected Users | Discoverability | Ortalama | Seviye |
|---|---:|---:|---:|---:|---:|---:|---|
| Başka kullanıcıya ait ilanın yetkisiz değiştirilmesi veya silinmesi | 9 | 8 | 8 | 8 | 8 | 8.2 | Yüksek |
| Sahte, yanıltıcı veya geçersiz ilan bilgilerinin kaydedilmesi | 8 | 9 | 8 | 8 | 9 | 8.4 | Yüksek |
| Zararlı veya geçersiz görsel dosyalarının yüklenmesi | 9 | 7 | 7 | 8 | 7 | 7.6 | Yüksek |
| Kullanıcıya ait olmayan ilanların yönetim ekranında gösterilmesi | 8 | 7 | 6 | 8 | 7 | 7.2 | Yüksek |
| İlan silindikten sonra ilişkili görsel dosyalarının sistemde kalması | 5 | 7 | 4 | 6 | 6 | 5.6 | Orta |

## Kontrol ve azaltma

### 1. Yetkisiz ilan değiştirme ve silme

- İlan yönetimi endpoint'lerinde mevcut requireAuth middleware'i kullanılmıştır.
- Kullanıcı kimliği istemciden değil, doğrulanmış oturumdan alınmaktadır.
- Düzenleme ve silme işlemlerinden önce ilan sahipliği kontrol edilmektedir.
- Yetkisiz işlemler HTTP 403 durum koduyla reddedilmektedir.
- Geçersiz ilan ID'leri kontrol edilmektedir.

### 2. Sahte veya geçersiz ilan bilgileri

- İlan verileri Zod şeması ile doğrulanmaktadır.
- Zorunlu alanlar ve metin uzunlukları kontrol edilmektedir.
- Fiyat ve metrekare değerlerinin pozitif olması gerekmektedir.
- Yeni oluşturulan ve güncellenen ilanlar PENDING durumuna alınmaktadır.
- Yanıltıcı ilanların içerik açısından değerlendirilmesi yönetici onay süreciyle desteklenmelidir.

### 3. Güvensiz görsel yükleme

- Görsel yükleme işlemlerinde Multer kullanılmaktadır.
- JPEG, PNG ve WebP formatları kabul edilmektedir.
- Dosya türünün yanında dosya imzası da kontrol edilmektedir.
- İlan başına en fazla 10 görsel yüklenebilmektedir.
- Görsel başına maksimum dosya boyutu 5 MB olarak belirlenmiştir.
- Dosya isimleri UUID kullanılarak oluşturulmaktadır.
- Görsel ekleme ve silme işlemlerinde ilan sahipliği kontrol edilmektedir.

### 4. Kullanıcıya ait olmayan ilanların gösterilmesi

- Kullanıcının ilanları doğrulanmış oturumdaki kullanıcı kimliği üzerinden sorgulanmaktadır.
- GET /api/users/me/listings endpoint'i yalnızca ilgili kullanıcıya ait ilanları döndürmektedir.
- İlan yönetimi ekranları oturum kontrolü ile korunmaktadır.

### 5. İlişkili görsel dosyalarının sistemde kalması

- Listing ve ListingImage modelleri arasında ilişkisel yapı kurulmuştur.
- İlan silindiğinde ilişkili görsel kayıtları Cascade ile silinmektedir.
- Fiziksel görsel dosyaları backend üzerinden temizlenmektedir.
- Dosya temizleme hataları sunucu kayıtlarına yazılmaktadır.
- Yüklenen dosyaların GitHub deposuna eklenmemesi için uploads klasörü .gitignore kapsamına alınmıştır.

## Gerçekleştirilen manuel testler

- [x] Oturum açmadan ilan oluşturma isteğinin reddedilmesi
- [x] Geçerli bilgilerle ilan oluşturma
- [x] Geçersiz ilan bilgilerinin reddedilmesi
- [x] Kendi ilanını düzenleme
- [x] Başka kullanıcıya ait ilanı düzenleme isteğinin reddedilmesi
- [x] Kendi ilanını silme
- [x] Başka kullanıcıya ait ilanı silme isteğinin reddedilmesi
- [x] Kullanıcının yalnızca kendi ilanlarını görüntülemesi
- [x] Geçersiz ilan ID'sinin reddedilmesi
- [x] Görsel yükleme ve görüntüleme
- [x] Mevcut görseli silme
- [ ] Geçersiz görsel türü ve boyutu testleri
- [ ] Çoklu görsel yükleme sınırı testi
- [ ] Yetkisiz görsel ekleme ve silme testleri
- [ ] İlan silindiğinde fiziksel görsellerin temizlenmesinin doğrulanması

## Kalan riskler ve teknik notlar

- Görseller geliştirme ortamında yerel uploads klasöründe saklanmaktadır. Üretim ortamındaki depolama yöntemi ekip ile kesinleştirilmelidir.
- Görsellerin erişim politikası yönetici onay süreciyle birlikte değerlendirilmelidir.
- Dosya imzası kontrolü tek başına kapsamlı zararlı dosya taraması sağlamamaktadır.
- Dosya temizleme hataları nedeniyle fiziksel dosyaların sistemde kalma ihtimali bulunmaktadır.
- npm audit sonucunda Prisma bağımlılıklarıyla ilişkili dört yüksek seviyeli güvenlik açığı raporlanmıştır. Ana sürüm değişikliği gerektirdiği için güncelleme ekip koordinasyonuna bırakılmıştır.

## Sonuç

İlan yönetimi modülünde kullanıcı yetkilendirmesi, veri doğrulama, görsel yükleme kontrolleri ve ilişkisel veri yönetimi uygulanmıştır. Temel ilan yönetimi işlemleri manuel olarak doğrulanmıştır. Kalan güvenlik testleri ve ekip entegrasyon kontrolleri teslim öncesinde tamamlanmalıdır.
## Son Test Sonuçları – 29.11.2026

- Çoklu fotoğraf yükleme: Başarılı.
- Aşamalı fotoğraf ekleme (8+2): Başarılı.
- Arayüzde 10 fotoğraf sınırı: Başarılı.
- Kaydetmeden önce fotoğraf kaldırma: Başarılı.
- Mevcut ilana yeni fotoğraf ekleme: Başarılı.
- İlan silindiğinde fiziksel dosyaların temizlenmesi: Başarılı.
- Prisma şema doğrulaması: Başarılı.
- Frontend lint: 0 hata, 0 uyarı.
- Production build: Başarılı.
- Mevcut otomatik frontend testleri: 13/13 başarılı.

Disk alanı yetersizliği nedeniyle oluşan ENOSPC hatası,
diskte yer açıldıktan sonra giderilmiştir.

Backend görsel türü, boyutu, sayı sınırı ve görsel
işlemlerindeki yetkilendirme için ek güvenlik testleri
henüz tamamlanmamıştır.