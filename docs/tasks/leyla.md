# LEYLA — İLETİŞİM, FAVORİLER VE ENTEGRASYON

**Sorumlu:** Leyla  
**Görev:** İletişim, Favoriler ve Entegrasyon  
**Önerilen branch:** `feature/favorites-contact`  
**Çalışma alanı:** `backend/` ve `frontend/` içindeki favori, iletişim ve entegrasyonla ilgili dosyalar

## 1. Görevin Tanımı

Emlak360 platformunda kullanıcıların beğendikleri gayrimenkul ilanlarını favorilerine ekleyebilmesini, favori ilanlarını yönetebilmesini ve ilan sahipleriyle platform üzerinden iletişim kurabilmesini sağlayan sistemi geliştirmek.

Ayrıca ekip üyelerinin geliştirdiği modüllerin birbirleriyle doğru şekilde bağlantı kurmasını sağlamak ve entegrasyon çalışmalarını koordine etmek.

Leyla, favori ve iletişim özelliklerinin hem backend hem frontend geliştirmesinden sorumludur. Diğer modüllerin geliştirilmesi ilgili ekip üyelerine aittir.

## 2. Yapılacak İşler

### A. Favoriler veritabanı modeli

- [x] Prisma üzerinde `Favorite` modeli oluşturmak.
- [x] Favori kayıtlarını `User` ve `Listing` modelleriyle ilişkilendirmek.
- [x] Aynı kullanıcının aynı ilanı birden fazla kez favorilerine eklemesini engellemek.
- [x] Favori kayıtlarının oluşturulma tarihini saklamak.
- [x] Kullanıcı veya ilan silindiğinde ilişkili favorilerin nasıl yönetileceğini belirlemek.
- [x] Gerekli Prisma migration işlemlerini gerçekleştirmek.

### B. Favorilere ilan ekleme ve çıkarma

- [x] `POST /api/favorites` endpoint'ini geliştirmek.
- [x] `DELETE /api/favorites/:listingId` endpoint'ini geliştirmek.
- [x] Yalnızca giriş yapmış kullanıcıların favori işlemi yapmasını sağlamak.
- [x] Favorilere eklenen ilanı kullanıcı hesabıyla ilişkilendirmek.
- [x] Favoriden çıkarma işlemini gerçekleştirmek.
- [x] Aynı ilan için tekrarlanan favori kayıtlarını engellemek.
- [x] Başka kullanıcının favorilerini değiştirmeyi engellemek.

### C. Favorilerim sayfası

- [x] `GET /api/favorites` endpoint'ini geliştirmek.
- [x] Kullanıcının favori ilanlarını getirmek.
- [x] Favorilerim sayfasını oluşturmak.
- [x] Favori ilanları kartlar hâlinde göstermek.
- [x] Favori ilanından detay sayfasına yönlendirmek.
- [x] Favoriden çıkarma butonu eklemek.
- [x] Favori ilan bulunmadığında uygun bilgilendirme göstermek.

### D. İlan detayında favori butonu

- [x] Kübra'nın geliştirdiği ilan detay sayfasına favori bileşeni eklemek.
- [x] İlanın favorilerde olup olmadığını göstermek.
- [x] Favoriye ekleme ve çıkarma işlemlerini arayüzden gerçekleştirmek.
- [x] İşlem sonrasında buton durumunu güncellemek.
- [x] Giriş yapmamış kullanıcıya giriş yapması gerektiğini bildirmek.

**Not:** İlan detay sayfasının tamamını yeniden geliştirme. Yalnızca favori özelliğini mevcut sayfaya entegre et.

### E. İlan sahibine iletişim isteği gönderme

- [x] Prisma üzerinde `ContactRequest` modeli oluşturmak.
- [x] İletişim isteğini gönderen kullanıcıyı belirlemek.
- [x] İsteğin gönderildiği ilanı ilişkilendirmek.
- [x] İlan sahibinin isteği alabilmesini sağlamak.
- [x] İletişim mesajı için gerekli alanları belirlemek.
- [x] `POST /api/contact-requests` endpoint'ini geliştirmek.
- [x] Mesaj içeriğini doğrulamak.
- [x] Boş veya geçersiz mesajları reddetmek.
- [x] Kullanıcıların kendi ilanlarına iletişim isteği göndermesini engellemek.
- [x] Tekrarlanan veya aşırı iletişim isteklerine karşı kontroller uygulamak.

### F. Gelen ve gönderilen iletişim istekleri

- [x] `GET /api/contact-requests/received` endpoint'ini geliştirmek.
- [x] `GET /api/contact-requests/sent` endpoint'ini geliştirmek.
- [x] Gelen iletişim istekleri sayfasını oluşturmak.
- [x] Gönderilen iletişim istekleri sayfasını oluşturmak.
- [x] Mesaj içeriğini, ilgili ilanı ve gerekli kullanıcı bilgilerini göstermek.
- [x] Kullanıcıların yalnızca kendileriyle ilgili iletişim kayıtlarını görüntülemesini sağlamak.
- [x] Boş mesaj listeleri için uygun bilgilendirme göstermek.

### G. İletişim formu

- [x] Kübra'nın ilan detay sayfasına iletişim formu eklemek.
- [x] Mesaj alanı ve gönderme butonu hazırlamak.
- [x] Formu iletişim API'sine bağlamak.
- [x] Başarılı gönderim sonrasında kullanıcıya bildirim göstermek.
- [x] Hatalı veya başarısız işlemleri kullanıcıya açıklamak.
- [x] Mobil uyumlu tasarım sağlamak.

### H. Modüller arası entegrasyon

- [x] Favori ve iletişim özelliklerini mevcut kullanıcı oturum sistemine bağlamak.
- [x] Yağız'ın ilan modeliyle ilişkileri doğrulamak.
- [x] Kübra'nın listeleme ve detay sayfalarına gerekli bileşenleri eklemek.
- [x] Nurşen'in ortak frontend tasarımını kullanmak.
- [x] Gerekli sayfa yönlendirmelerini ekip ile koordine etmek.
- [x] Backend API adresleri ve veri formatlarının uyumunu kontrol etmek.
- [x] Modüller birleştirildiğinde temel kullanıcı akışlarını test etmek.
- [x] Entegrasyon sırasında tespit edilen sorunları ilgili ekip üyelerine bildirmek.

## 3. Görev Nasıl Yapılacak?

### Adım 1 — Mevcut projeyi incele

Öncelikle `docs/AI_REHBER.md` dosyasını ve kendi görev dosyanı oku.

Zemzem'in kullanıcı ve oturum sistemini incele.

Yağız'ın ilan modelini ve Kübra'nın ilan detay sayfasını kontrol et.

**Yeni bir kullanıcı sistemi veya ikinci bir ilan modeli oluşturma.**

### Adım 2 — Veritabanı ilişkilerini oluştur

Prisma üzerinde `Favorite` ve `ContactRequest` modellerini tasarla.

Favori kaydı bir kullanıcı ve bir ilanla ilişkilendirilmelidir.

İletişim isteği ise gönderen kullanıcı, ilgili ilan ve ilan sahibiyle ilişkilendirilebilmelidir.

Mevcut `User` ve `Listing` modellerini koru. Gerekli ilişkileri Zemzem ve Yağız ile koordine ederek ekle.

### Adım 3 — Favori API'lerini geliştir

Önerilen endpoint'ler:

| Metot | Endpoint | İşlev |
|---|---|---|
| GET | `/api/favorites` | Kullanıcının favorilerini listeleme |
| POST | `/api/favorites` | İlanı favorilere ekleme |
| DELETE | `/api/favorites/:listingId` | İlanı favorilerden çıkarma |

API işlemlerinde kullanıcı kimliğini giriş yapılan oturumdan al.

İstemciden gönderilen kullanıcı kimliğine güvenme.

### Adım 4 — Favori arayüzünü oluştur

Nurşen'in ortak tasarımını kullanarak Favorilerim sayfasını geliştir.

Kübra'nın ilan kartı ve detay bileşenleriyle uyumlu çalış.

Favori butonunu ilan detay sayfasına entegre et.

Kübra ile anlaşılırsa listeleme kartlarında da aynı favori bileşeni kullanılabilir.

### Adım 5 — İletişim API'lerini geliştir

Önerilen endpoint'ler:

| Metot | Endpoint | İşlev |
|---|---|---|
| POST | `/api/contact-requests` | İletişim isteği gönderme |
| GET | `/api/contact-requests/received` | Gelen iletişim istekleri |
| GET | `/api/contact-requests/sent` | Gönderilen iletişim istekleri |

Bu endpoint'ler geliştirme öncesinde ilgili ekip üyeleriyle kesinleştirilmelidir.

İletişim isteği gönderilirken ilanın gerçekten mevcut olduğu ve mesajın doğru ilan sahibine yönlendirildiği kontrol edilmelidir.

### Adım 6 — İletişim arayüzünü geliştir

Kübra'nın ilan detay sayfasına iletişim formunu ekle.

Kullanıcıların kendi gelen ve gönderilen iletişim isteklerini görebileceği ekranları oluştur.

İlan sahibinin telefon numarası veya e-posta adresi gibi özel bilgilerini, gerekli izin ve açık tasarım kararı olmadan herkese açık gösterme.

### Adım 7 — Entegrasyonu koordine et

Ekip üyelerinin geliştirdiği modülleri kontrol et.

Özellikle şu bağlantıları doğrula:

- Kullanıcı oturumu → Favori işlemleri
- Kullanıcı oturumu → İletişim işlemleri
- İlan modeli → Favoriler
- İlan modeli → İletişim istekleri
- İlan detay sayfası → Favori butonu
- İlan detay sayfası → İletişim formu
- Ortak navigasyon → Favoriler ve iletişim sayfaları

Entegrasyon sırasında başka bir ekip üyesinin kodunda değişiklik gerekiyorsa önce ilgili kişiyle koordinasyon kur.

### Adım 8 — Testleri gerçekleştir

Aşağıdaki senaryoları kontrol et:

**Favoriler:**

- Giriş yapmadan favori ekleme denemesi
- İlanı favorilere ekleme
- Aynı ilanı tekrar favorilere ekleme
- Favoriler listesini görüntüleme
- Favoriden çıkarma
- Başka kullanıcının favorilerine erişme denemesi
- Silinmiş veya bulunamayan ilan için favori işlemi

**İletişim:**

- Giriş yapmadan iletişim isteği gönderme
- Geçerli mesaj gönderme
- Boş mesaj gönderme
- Kendi ilanına mesaj gönderme denemesi
- Gelen iletişim isteklerini görüntüleme
- Gönderilen iletişim isteklerini görüntüleme
- Başka kullanıcının mesajlarına erişme denemesi
- Aşırı veya tekrarlanan mesaj gönderme

**Entegrasyon:**

- Giriş yapan kullanıcının ilanı favorilemesi
- Favori ilanın detayına geçiş
- İlan sahibine mesaj gönderilmesi
- İlan sahibinin gelen isteği görüntülemesi
- Oturum kapatıldıktan sonra korumalı işlemlerin engellenmesi

### Adım 9 — DİR risk analizini yap

Favori ve iletişim modülleri için DREAD risk değerlendirmesi hazırla.

Öncelikli riskler:

**Risk 1 — Başka kullanıcıların favori kayıtlarına yetkisiz erişim**

Bir kullanıcının başka bir kullanıcının favorilerini görüntülemesi veya değiştirmesi.

**Risk 2 — İletişim sisteminin spam veya kötüye kullanım amacıyla kullanılması**

Aşırı iletişim isteği gönderilmesi veya mesaj sisteminin kötüye kullanılması.

Her risk için beş DREAD kriterini puanla, ortalama DİR skorunu hesapla ve önlemleri `docs/dir/` altında belgele.

### Adım 10 — GitHub'a teslim et

Geliştirmeleri kendi feature branch'inde gerçekleştir.

API ve frontend testlerini tamamla.

Entegrasyon sırasında tespit edilen hataları ilgili kişilere bildir.

Pull Request oluştur ve kod incelemesinden sonra birleştirme sürecini tamamla.

## 4. Diğer Ekip Üyeleriyle İş Birliği

| Kişi | Birlikte yapılacak çalışma |
|---|---|
| **Zemzem** | Oturum yönetimi, kullanıcı kimliği, Prisma ilişkileri ve yetkilendirme |
| **Nurşen** | Favoriler ve iletişim ekranlarının ortak tasarıma uyumu |
| **Yağız** | İlan modeli, ilan sahibi bilgileri ve ilan silindiğinde ilişkili kayıtların yönetimi |
| **Kübra** | İlan detay sayfasına favori ve iletişim bileşenlerinin eklenmesi |
| **Asmin** | Favori, iletişim, güvenlik ve entegrasyon testleri |

### Görev sınırları

Leyla'nın sorumluluğu favoriler, iletişim ve entegrasyon koordinasyonudur.

- **Zemzem:** Kullanıcı yönetimi ve oturum altyapısı
- **Nurşen:** Genel arayüz ve temel sayfalar
- **Yağız:** İlan oluşturma, düzenleme ve silme
- **Kübra:** İlan listeleme, arama, filtreleme ve detay
- **Asmin:** Yönetici paneli ve kalite testleri

**Leyla diğer modülleri baştan geliştirmez. Modüllerin birlikte çalışmasını sağlar ve gerekli değişiklikleri sorumlu ekip üyeleriyle koordine eder.**

## 5. Görevin Kabul Kriterleri

- [x] Favorite modeli ve ilişkileri oluşturuldu.
- [x] Kullanıcı ilanları favorilerine ekleyebiliyor.
- [x] Kullanıcı ilanları favorilerinden çıkarabiliyor.
- [x] Aynı ilan tekrar tekrar favorilere eklenemiyor.
- [x] Favorilerim sayfası çalışıyor.
- [x] Kullanıcı yalnızca kendi favorilerine erişebiliyor.
- [x] İlan detayında favori butonu çalışıyor.
- [x] ContactRequest modeli ve ilişkileri oluşturuldu.
- [x] Kullanıcı ilan sahibine iletişim isteği gönderebiliyor.
- [x] Gelen iletişim istekleri görüntülenebiliyor.
- [x] Gönderilen iletişim istekleri görüntülenebiliyor.
- [x] Başka kullanıcıların iletişim kayıtlarına erişilemiyor.
- [x] Spam ve kötüye kullanım kontrolleri uygulandı.
- [x] Favori ve iletişim ekranları mobil uyumlu. *(iPhone 17 simülatöründe 6/6 kontrol geçti.)*
- [x] Mevcut kullanıcı ve ilan modelleriyle entegrasyon tamamlandı.
- [x] Temel entegrasyon senaryoları test edildi.
- [x] İlgili DİR risk analizleri hazırlandı.
- [ ] GitHub Pull Request incelemesi tamamlandı. *(PR #19 açıldı, inceleme bekliyor.)*

## 6. Görev Tamamlandığında

Leyla, kendi yapay zekâ asistanıyla birlikte:

1. Favori ve iletişim özelliklerinin testlerini tamamlar.
2. Geliştirdiği Prisma modellerini ve API endpoint'lerini belgeler.
3. Entegrasyon sırasında yapılan değişiklikleri ilgili ekip üyeleriyle paylaşır.
4. Başarılı ve başarısız entegrasyon senaryolarını kaydeder.
5. DİR risk değerlendirmelerini tamamlar.
6. GitHub Issue ve Pull Request bağlantılarını ekler.
7. `docs/AI_REHBER.md` içindeki **Yapılan Çalışmalar** bölümüne kendi geliştirme kaydını ekler.
8. Önceki ekip üyelerinin kayıtlarını silmez.
9. Kendi görev dosyasına tamamlanan işleri, test sonuçlarını ve bilinen eksikleri ekler.
10. Entegrasyonda çözülmemiş sorunları ilgili ekip üyelerine bildirir.

**Teslim koşulu:** Kullanıcılar ilanları favorilerine ekleyebilmeli, favorilerini yönetebilmeli ve ilan sahiplerine iletişim isteği gönderebilmelidir. Favori ve iletişim modülleri mevcut kullanıcı, ilan ve frontend altyapısıyla uyumlu çalışmalıdır.

## 7. İlerleme ve Teslim Durumu (9 Aralık 2026)

**Branch:** `feature/favorites-contact` · **PR:** #19 (`develop`'a, inceleme bekliyor)

### Tamamlanan işler
- API sözleşmesi ve Prisma model taslağı (26 Kasım), Yağız'ın `Listing` modeli gelince kesinleştirildi.
- `Favorite` ve `ContactRequest` modelleri ve migration (`add_favorites_contact`).
- Favori API'si (`/api/favorites`) ve iletişim API'si (`/api/contact-requests`), ayrı router dosyalarında.
- Favorilerim sayfası (gerçek veri), Mesajlar sayfası (Gelen/Gönderilen), `FavoriteButton`, `ContactForm`.
- Kübra'nın ilan kartlarına ve detay sayfasına favori butonu ve iletişim formu yerleştirildi.
- DREAD risk analizi: `docs/dir/leyla.md`.

### Test sonuçları
- Backend: favoriler 20/20, iletişim 24/24 (`node --test`).
- Ön yüz: 73/73 (Nurşen'in ve Kübra'nın testleri dahil).
- Mutasyon denemesi: bilerek bozulan 8 güvenlik kontrolünün 8'i testlerce yakalandı.
- Uçtan uca tarayıcı testi (iki hesap, gerçek veritabanı): 10/10 adım geçti. Ayrıntı: `docs/dir/leyla.md`.
- Mobil görünüm (iPhone 17 simülatörü): 6/6 ekran geçti.

### Bilinen eksikler
- Ana sayfadaki "Öne çıkan ilanlar" kartları sahte veri ve görsel bir kalp kullanıyor; favoriye kaydetmiyor. Nurşen ile konuşulacak.
- Giriş formunda iPhone yakınlaştırması görüldü (bu görevin kapsamı dışında, ekip rehberinde not edildi).
- Spam sınırları hesap başına; çoklu hesapla aşılabilir (e-posta doğrulaması/CAPTCHA önerildi).
- Otomatik test altyapısı (CI) yok; testler birleştirmeden önce elle çalıştırılmalı.

### Ekibe bildirilenler
- PR birleştikten sonra herkes `backend` klasöründe `npx prisma migrate dev` çalıştırmalı.
- Gönderenin e-postasının ilan sahibine gösterilmesi ekipte onaylandı (Zemzem).
