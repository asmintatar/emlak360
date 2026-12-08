# DIR (Discover–Interact–Review) Yapay Zekâ Beyanı — Leyla Erdemir

> Word sürümü: `YZ_Beyani_Leyla_Erdemir.docx` (bu dosya onun Markdown karşılığıdır).

# Form

**Ad Soyad:** Leyla Erdemir

**Tarih:** 9 Aralık 2026

**Kullanım dönemi:** 26 Kasım – 9 Aralık 2026

**Kullanılan YZ aracı ve sürümü:**

Claude (Anthropic), claude.ai sohbet arayüzü. Kullanılan model: **Claude Opus 5.5**.

Claude, kendi bulut çalışma alanında GitHub deposunu yalnızca okuma yetkisiyle incelemiştir. Bilgisayarıma ve GitHub hesabıma doğrudan erişimi bulunmamıştır. Kod değişiklikleri dosya veya Git paketi (.bundle) biçiminde iletilmiş; bu dosyaları yerel çalışma ortamıma ben aktarmış bulunmaktayım. Test, commit ve push işlemlerini kendi bilgisayarımda gerçekleştirdim. PR \#19'u GitHub üzerinden kendim oluşturdum.

**Faz / görev / amaç:**

**Faz 3–4. Görev 6: İletişim, Favoriler ve Entegrasyon**

- **26–30 Kasım:** Mevcut kod tabanını, ekip rehberini ve görev kapsamını inceledim. projedeki Listing modeli henüz hazır olmadığından, bu modele doğrudan bağlı olmayan çalışmaları önceliklendirdim. Bu kapsamda API sözleşmesi ve Prisma modeli taslakları ile sahte veri kullanan Favorilerim sayfası üzerinde çalıştım.

- **8–9 Aralık:** Ekip üyelerinin ilgili PR'larının develop branch'ine birleştirilmesinin ardından güncel develop branch'ini kendi branch'ime aldım. Favoriler ve iletişim modüllerinin backend ve frontend geliştirmelerini tamamladım; ilgili ekranların ilgili frontend sayfalarıyla entegrasyonunu gerçekleştirdim. DREAD risk analizini hazırladım ve PR \#19'u açtım.

**Verilen veri türü ve gizlilik kontrolü:**

Yapay zekâ kullanımında proje deposundaki kaynak kodları, ekip rehberi, görev tanımları ve teknik dokümantasyonu temel aldım. Geliştirme sürecinde gerekli gördüğüm noktalarda terminal ve tarayıcı çıktılarımdan yararlandım. Yapay zekâ aracına parola, API anahtarı, erişim token’ı veya .env dosyası gibi gizli erişim bilgilerini paylaşmadım. Paylaştığım proje içeriklerini, görev kapsamındaki kod ve teknik dokümantasyonla sınırlı tuttum.

**İstem veya görüşme özeti / çıktı referansı:**

**Başlangıç isteminin özeti:** İletişim, favoriler ve entegrasyon görevinin kapsamını aktardım; mevcut kod yapısının ve ekip çalışmalarının öncelikle incelenmesini, ardından görev kapsamındaki geliştirmelere geçilmesini istedim.

**Sonraki istemlerin kapsamı:**

- Mevcut mimarinin ve ekip üyelerinin geliştirmelerinin incelenmesi; görev kapsamındaki bağımlılıkların belirlenmesi.

- Listing modeli tamamlanmadan yürütülebilecek işlerin ve geliştirme sırasının değerlendirilmesi.

- Backend ve frontend bileşenlerinin tasarlanması, mevcut proje yapısına uygun dosya ve modül organizasyonunun belirlenmesi.

- API sözleşmesi, veri modeli ve iletişim modülünün işlevsel gereksinimlerinin netleştirilmesi.

- Önerilen kod değişikliklerinin gerekçelerinin açıklanması ve mevcut kodla uyumluluğunun değerlendirilmesi.

- Terminal çıktıları, test sonuçları ve entegrasyon sorunları üzerinden hata tespiti ve çözüm önerilerinin incelenmesi.

- Ekip kararlarının teknik uygulamaya yansıtılması ve entegrasyon adımlarının planlanması.

**Çıktı ve çalışma referansları:**

- feature/favorites-contact branch'indeki commit'ler: 37994ca (26 Kasım) – a126192 (9 Aralık).

- **PR \#19:** github.com/zemzemertkn/emlak360/pull/19

- Kod: backend/src/favorites/, backend/src/contactRequests/, backend/prisma/ (modeller ve migration), frontend/src/features/favorites/, frontend/src/features/contact/, frontend/src/pages/FavoritesPage.\*, frontend/src/pages/ContactRequestsPage.\*.

- Entegrasyon kapsamında bağlantı yapılan dosyalar: App.jsx, app.js, ListingCard.jsx ve ListingDetailPage.jsx.

- Belgeler: docs/architecture/API_CONTRACT.md (Favoriler ve İletişim bölümü), docs/architecture/FAVORITES_CONTACT_MODEL.md, docs/dir/leyla.md.

- Migration commit'i (a67998b) dışındaki kod ve belge commit'leri yapay zekâ desteğiyle hazırlandı. Migration dosyası, kendi bilgisayarımda npx prisma migrate dev komutuyla Prisma tarafından oluşturuldu.

**YZ çıktısında yapılan insan değişiklikleri:**

Yapay zekâyı geliştirme sürecinde kod taslaklarının oluşturulması, teknik açıklamalar, dokümantasyon, test hazırlığı ve risk analizi konularında yardımcı araç olarak kullandım. Üretilen kod ve belgeleri proje gereksinimleri, mevcut mimari ve ekip kararları doğrultusunda inceledim. Kodların işlevlerini ve değişikliklerin projeye etkilerini takip ettim; uygulama adımlarını öğrenerek yürüttüm. Anlamadığım veya mevcut yapıyla uyumluluğundan emin olmadığım noktalar için açıklama ve alternatif çözüm talep ettim.

- **Gereksinimlerin ve ekip kararlarının uygulanması:** İletişim modülünün işlevsel kapsamını ve gönderen bilgilerinin gösterimini ekip içinde netleştirdim. Ekip kararı doğrultusunda mevcut tasarımı korudum.

- **Teknik önerilerin sorgulanması:** Push yetkisiyle ilgili sorun sırasında yapay zekâ tarafından öne sürülen davetin kabul edilmediği yönündeki açıklamanın dayanağını sorguladım. Mevcut bilgileri yeniden değerlendirdiğimde sorunun davetin kabul edilmemesinden değil, yetki seviyesinden kaynaklandığı anlaşıldı ve sorun ekip desteğiyle çözüldü.

- **Branch ve PR sürecinin yürütülmesi:** develop branch'ini kendi branch'ime aldım ve ilgili Git işlemlerini yerel terminalimde gerçekleştirdim. PR \#19'u kendim oluşturdum; hedef branch'i ve açıklamasını kontrol ederek ilgili ekip sorumlusunu inceleyici olarak ekledim. PR'ı ekip incelemesine bıraktım.

- **Kod ve proje akışının incelenmesi:** Önerilen dosya yapısını, modüllerin mevcut mimariyle ilişkisini, veri modeli alanlarını ve sayfalar arası bağlantıları inceledim. Ana sayfadaki favori işlevi ve ilanların görüntülenmesiyle ilgili sorunların nedenlerini araştırdım.

- **Risk analizi:** DREAD risk başlıkları, ekip rehberinin AI_REHBER.md dosyasındaki 9.4 bölümünden (7, 8 ve 10 numaralı başlıklar) alınmıştır. Risklerin proje kapsamındaki karşılığını değerlendirme ve puanlama tarafımdan yapılmıştır. Yapay zekâdan yalnızca analiz metninin düzenlenmesi ve açıklamaların oluşturulması aşamasında destek alınmıştır.

- **Yerel geliştirme ve Git işlemleri:** PostgreSQL, Node ve GitHub CLI'ı yerel bilgisayarıma kurdum; projeyi yerel ortamda çalıştırdım. Commit ve push işlemlerini kendi terminalimde gerçekleştirdim.

**Doğrulama yöntemi ve bulguları:**

| **Yöntem**                           | **Uygulama ve bulgu**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
|--------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Yerel kurulum ve çalıştırma          | PostgreSQL, Node ve GitHub CLI'ı yerel bilgisayarıma kurdum. Backend'i 5000, frontend'i 5173 portlarında çalıştırdım.                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Tarayıcı üzerinden manuel kontroller | Sahte veriyle Favorilerim sayfasındaki kartlar, "Yayında değil" etiketi, favoriden çıkarma, boş liste mesajı ve sayfa yenilendiğinde listenin durumunu kontrol ettim. Gerçek backend bağlantısı sonrasında boş listeyi gördüm. Kayıt ve giriş akışlarını da kontrol ettim. 9 Aralık'ta iki ayrı hesapla ilan oluşturma, yönetici onayı, favoriye ekleme, sayfa yenileme, mesaj gönderme, spam sınırı ve gelen/gönderilen mesajları kapsayan uçtan uca testi kendim yaptım; 10 adımın tamamı geçti. Kalite testinde bulunan favori hatasının kapandığını bu testte doğruladım. |
| Otomatik testler                     | Testleri yerel terminalimde çalıştırdım ve sonuçlarını inceledim. Backend'de favoriler için 20/20, iletişim için 24/24 test başarılı oldu. Ön yüzde 73/73 test başarılı oldu; bu sayıya ekip tarafından geliştirilen ilgili testler de dahildir.                                                                                                                                                                                                                                                                                                                              |
| Mutasyon denemesi                    | Güvenlik kontrolleri yapay zekâ tarafından kodun bir kopyasında bilerek değiştirildi. Yapılan 8 denemenin tamamı testler tarafından yakalandı.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Model ve sözleşme uyumu              | Favori ve iletişim modellerinin projedeki Listing modeliyle alan adları, ID tipi, durum alanı ve silme davranışı bakımından uyumunu inceledim; entegrasyon bu yapıya göre düzenlendi.                                                                                                                                                                                                                                                                                                                                                                                         |
| Branch doğrulaması                   | Yerel terminalimde git merge-base --is-ancestor origin/develop HEAD komutunu çalıştırarak develop branch'indeki değişikliklerin kendi branch'imde bulunduğunu doğruladım. PR karşılaştırmasında 26 dosyada +2.449 / −20 değişiklik gördüm.                                                                                                                                                                                                                                                                                                                                    |

**YZ'nin yakalanan hataları:**

Geliştirme sürecinde yapay zekâ tarafından sunulan bazı öneri ve çıktılar ek kontrol gerektirdi. Tespit edilen başlıca durumlar ve alınan aksiyonlar aşağıda özetlenmiştir:

- **Veri modeliyle uyumsuz alanlar:** İlk Favorilerim sayfası taslağında type ve imageUrl gibi varsayımsal alanlar kullanıldı. Listing modelinin kesinleşmesiyle gerçek alan adları (listingType, propertyType, images) esas alınarak ilgili kod güncellendi.

- **Mevcut testlerle etkileşim:** Favori durumunu arka planda yükleyen bir değişiklik, hata durumunda kullanıcı oturumunun sonlandırılmasına neden olarak mevcut frontend testlerinden birinin başarısız olmasına neden oldu. Test takımı birlikte çalıştırılarak sorun tespit edildi ve ilgili davranış, mevcut test değiştirilmeden düzeltildi.

- **Dosya yolu varsayımı:** Git paketlerinin indirme konumu yanlış varsayıldığı için bir komut zincirindeki cd frontend adımı başarısız oldu. Dosya konumunu kontrol ederek komutları yeniden çalıştırdım ve testlerin gerçekten yürütüldüğünü doğruladım.

- **Node sürümünden kaynaklanan komut uyumsuzluğu:** Önerilen test komutlarından biri kullanılan Node sürümünde çalışmadı. Komut, yerel ortamın dosya yolu ve çalışma biçimine uygun şekilde düzenlendi.

**Nihai sorumlu / onay / imza:**

Yapay zekâdan kod taslaklarının oluşturulması, teknik dokümantasyon, test hazırlığı ve risk analizi süreçlerinde yararlandım. Üretilen çıktıları proje gereksinimleri ve ekip kararları doğrultusunda inceledim; kodların işlevlerini ve uygulama adımlarını takip ederek geliştirme sürecini yürüttüm. Yerel kurulum, migration oluşturma, testlerin çalıştırılması, Git işlemleri ve PR oluşturma tarafımdan gerçekleştirildi. Yapay zekâ tarafından sunulan çıktıları nihai hâle getirmeden önce proje bağlamında değerlendirdim. Teslim edilen çalışmanın doğruluğu, ekip kurallarına uygunluğu ve nihai kontrolüne ilişkin sorumluluk tarafıma aittir.

**Ad Soyad / İmza:** Leyla Erdemir

**Tarih:** 9 Aralık 2026

# Discover – Interact – Review kanıtları

| **Aşama** | **Açıklama**                                                                                                                                                                                                                                                                                                                                                                  | **Kanıt**                               |
|-----------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------|
| Discover  | Görev kapsamını ve ekip içindeki sorumluluk dağılımını belirledim. Geliştirmeye geçmeden önce mevcut kod tabanının, ekip rehberinin ve ilgili modüllerin incelenmesini istedim.                                                                                                                                                                                               | Başlangıç istemi; docs/tasks/leyla.md   |
| Interact  | Claude'u 26 Kasım – 9 Aralık 2026 tarihleri arasında mevcut kodun incelenmesi, teknik çözüm alternatiflerinin değerlendirilmesi, backend ve frontend geliştirmeleri, entegrasyon ve dokümantasyon süreçlerinde kullandım. Önerileri proje gereksinimleri ve ekip kararları doğrultusunda değerlendirdim; kod değişikliklerini ve uygulama adımlarını inceleyerek takip ettim. | Commit geçmişi; PR \#19; ekip kararları |
| Review    | Kod ve dokümantasyon çıktılarını inceledim; otomatik testleri yerel terminalde çalıştırdım, tarayıcı üzerinden manuel kontroller yaptım, branch ve PR durumunu doğruladım. Yapay zekâ çıktılarında tespit edilen uyumsuzluk ve hataları değerlendirerek düzeltilmelerini sağladım.                                                                                            | Doğrulama tablosu; docs/dir/leyla.md    |

## İş paketleri ve D / I / R puanları (1–5)

> *Puanlar 9 Aralık 2026 tarihinde değerlendirilmiştir. DIR skoru = floor(0,8 × D × I × R). Puanlar, aşağıdaki gerekçeler doğrultusunda verilmiştir.*

| **Faz** | **İş paketi**                                            | **YZ kullanıldı mı** | **D** | **I** | **R** | **DIR** |
|---------|----------------------------------------------------------|----------------------|-------|-------|-------|---------|
| 1       | Proje planlama ve görev tanımı (ekip çalışması)          | Bireysel kayıt yok   | –     | –     | –     | –       |
| 2       | Kalite kapıları, test planı ve risk kaydı (ekip belgesi) | Bireysel kayıt yok   | –     | –     | –     | –       |
| 3       | Favoriler ve iletişim: inceleme, taslaklar ve geliştirme | Evet                 | 4     | 4     | 3     | 38      |
| 4       | Entegrasyon, testler, risk analizi ve PR                 | Evet                 | 4     | 5     | 4     | 64      |

**Faz 1–2 notu:** Bu fazlarda ekipçe planlama yapıldı; bireysel bir çıktı üretilmedi. Bireysel YZ kullanımına ilişkin kayıt bulunmadığından bu fazlar için kişisel puanlama yapılmadı. Ekip belgelerine ilişkin YZ kullanımı ekip beyanında değerlendirilecektir.

### Faz 3: Geliştirme (26 Kasım – 9 Aralık 2026), DIR 38

| **Aşama**    | **Puan** | **Gerekçe**                                                                                                                                                                                                                                                                                                                                                                                                                                |
|--------------|----------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| D — Discover | 4        | YZ kullanımından önce görev kapsamını ve ekip içindeki sorumluluk dağılımını aktardım. İlk aşamada mevcut kod tabanının ve ekip çalışmalarının incelenmesini, ardından görev kapsamındaki geliştirmelere geçilmesini planladım. Listing modeli hazır olmadığında bu modele bağlı olmayan işlerin belirlenmesi için alternatifleri değerlendirdim. Ayrıntılı çalışma ölçütlerini başlangıçta bütünüyle tanımlamadığım için 5 puan vermedim. |
| I — Interact | 4        | Geliştirme sürecini aşamalı biçimde yürüttüm. Kod yapısını ve değişiklikleri inceledim; teknik açıklamalar ve çözüm alternatifleri talep ettim. Terminal ve dosya yolu kaynaklı sorunlar ile model uyumsuzluklarını tespit ederek düzeltme sürecine aktardım. Bazı teknik uygulama önerilerinden yararlandığım için 5 puan vermedim.                                                                                                       |
| R — Review   | 3        | Kodu kendim yazmadım ve satır satır okumadım; değişiklikleri kontrol ettim ve nasıl çalıştığını öğrenmeye çalıştım. Favorilerim sayfasını tarayıcıda manuel olarak kontrol ettim ve otomatik testleri yerel terminalde çalıştırarak sonuçlarını değerlendirdim. İki hesapla uçtan uca tarayıcı testini bu fazda değil, Faz 4'te yaptım.                                                                                                    |

### Faz 4: Entegrasyon ve testler (8–9 Aralık 2026), DIR 64

| **Aşama**    | **Puan** | **Gerekçe**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
|--------------|----------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| D — Discover | 4        | Entegrasyon hedeflerini ekipten gelen ihtiyaçlar doğrultusunda belirledim. Kalite testinde tespit edilen favori işlevi sorununu, sahte verinin kaldırılmasını, iletişim modülünün tamamlanmasını ve DIR dokümantasyonunu çalışma kapsamına aldım. Ekip kararlarını teknik uygulama planına aktardım.                                                                                                                                                                                                                                                 |
| I — Interact | 5        | Teknik önerileri ve yönlendirmeleri proje bağlamında değerlendirdim; yetki sorununa ilişkin hatalı çıkarımı sorguladım ve düzeltilmesini sağladım. İletişim modülünün işlevsel kapsamını ekipte netleştirdim. develop branch'inin güncellenmesini ve PR'ın oluşturulmasını ekip sürecine uygun biçimde yürüttüm.                                                                                                                                                                                                                                     |
| R — Review   | 4        | Kodu kendim yazmadım ve satır satır okumadım; değişiklikleri kontrol ettim ve nasıl çalıştığını öğrenmeye çalıştım. Testleri yerel terminalde çalıştırdım ve sonuçlarını değerlendirdim. develop branch'inin kendi branch'imde bulunduğunu ve PR'ın doğru hedef branch'e açıldığını doğruladım. Ana sayfadaki favori işlevi ve ilanların görüntülenmesiyle ilgili sorunları tespit ederek araştırdım. İki hesapla uçtan uca tarayıcı testini (10 adım) kendim yaptım ve tüm adımlar geçti. Mutasyon denemesi yapay zekâ tarafından gerçekleştirildi. |
