# DİR / DREAD Risk Analizi — Favoriler, İletişim ve Entegrasyon

| | |
|---|---|
| **Modül** | Favoriler, İletişim İstekleri ve Modüller Arası Entegrasyon (Görev 6) |
| **Sorumlu** | Leyla Erdemir |
| **İlgili PR** | #19 (`feature/favorites-contact` → `develop`) |
| **Değerlendirme tarihi** | 9 Aralık 2026 |
| **Değerlendirilen sürüm** | `feature/favorites-contact`, commit `1ccf1cc` (develop `7956c14` birleştirilmiş hâli); uçtan uca test 9 Aralık 2026 |
| **Yöntem** | `docs/AI_REHBER.md` Bölüm 9 (DREAD, 0–10 puan, ortalama = DİR skoru; 0–3,9 Düşük, 4–6,9 Orta, 7–10 Yüksek) |

Bu belge `docs/AI_REHBER.md` Bölüm 9.4'teki **Risk 7**, **Risk 8** ve **Risk 10**'u değerlendirir. Geliştirme sırasında ortaya çıkan bir gizlilik riski de **Ek Risk L1** olarak eklenmiştir. (`docs/tasks/leyla.md` içinde Risk 7 ve Risk 8, "Risk 1" ve "Risk 2" olarak geçer.)

## Özet

| No | Risk | D | R | E | A | D | DİR skoru | Seviye | Kalan risk | Durum |
|---|---|---:|---:|---:|---:|---:|---:|---|---|---|
| 7 | Başka kullanıcıların favori kayıtlarına yetkisiz erişim | 5 | 9 | 7 | 7 | 6 | **6,8** | Orta | **3,8 — Düşük** | Azaltıldı — otomatik testlerle doğrulandı |
| 8 | İletişim isteklerinin spam veya kötüye kullanım amacıyla kullanılması | 6 | 9 | 8 | 7 | 8 | **7,6** | Yüksek | **5,2 — Orta** | Azaltıldı — hesap başına sınırlar var; çoklu hesapla aşma riski açık |
| 10 | API ve modüller arası entegrasyon hataları | 7 | 8 | 4 | 9 | 7 | **7,0** | Yüksek | **4,6 — Orta** | Azaltıldı — ana sayfadaki sahte kartlar ve otomatik test altyapısı (CI) eksikliği açık |
| L1 | İletişim isteklerinde gönderenin e-posta adresinin ifşası | 6 | 9 | 3 | 5 | 6 | **5,8** | Orta | **4,4 — Orta** | Kabul edildi — ekip kararı (Zemzem, 9 Ara); onay kutusu önerildi |

**Puanlama yaklaşımı:** Kübra'nın `DREAD_LISTELEME_DETAY.md` belgesindeki yaklaşım izlenmiştir. Puanlar riskin **önlem alınmamış hâli** (doğal risk) için verilmiştir; alınan önlemlerin etkisi her riskin sonunda "Kalan risk" olarak ayrıca puanlanmıştır.

**Testlerin güvenilirliği (mutasyon denemesi, 9 Aralık):** Kodun geçici bir kopyasında güvenlik kontrolleri tek tek bilerek bozuldu ve testlerin bunu yakalayıp yakalamadığı ölçüldü. **8 denemenin 8'i de testler tarafından yakalandı.** Orijinal kodda tüm testler geçmektedir.

| # | Bilerek bozulan kontrol | Yakalandı mı |
|---|---|---|
| M1 | Favori silmede `userId` koşulu kaldırıldı (başkasının favorisi silinebilir hâle geldi) | Evet (1 test kaldı) |
| M2 | Favori eklemede kullanıcı kimliği istek gövdesinden alındı | Evet (1 test kaldı) |
| M3 | Favoride "yalnızca onaylı ilan" kontrolü kaldırıldı | Evet (8 test kaldı)* |
| M4 | İletişimde "aynı ilana 24 saatte 1 istek" kontrolü kaldırıldı | Evet (1 test kaldı) |
| M5 | İletişimde "saatte en fazla 10 istek" kontrolü kaldırıldı | Evet (1 test kaldı) |
| M6 | "Kendi ilanına mesaj gönderemez" kontrolü kaldırıldı | Evet (1 test kaldı) |
| M7 | Gelen kutusu filtresi kaldırıldı (herkes her mesajı görür hâle geldi) | Evet (1 test kaldı) |
| M8 | Mesaj uzunluğu (10–1000) kontrolü kaldırıldı | Evet (5 test kaldı) |

\* M3'te sahte veritabanı da değişen sorguya uyum sağlamadığı için birden fazla test kaldı; asıl yakalayan test "onay bekleyen ilan favorilenemez (404)" testidir.

---

## Risk 7 — Başka kullanıcıların favori kayıtlarına yetkisiz erişim

### Açıklama

Bir kullanıcının, başka bir kullanıcının favori listesini görmesi, başkası adına favori eklemesi veya başkasının favorisini silmesi. Tipik saldırı yolu, istekte kullanıcı numarasını (ör. `userId`) değiştirmektir (IDOR — doğrudan nesne referansı zafiyeti). İlgili modül: Favoriler. Sorumlu: Leyla.

### Puanlar ve gerekçeleri

| Kriter | Puan | Gerekçe |
|---|---:|---|
| **D** — Damage Potential | 5 | Para veya hesap kaybı oluşturmaz. Ancak favori listesi kullanıcının ilgi alanlarını, bütçesini ve taşınmayı düşündüğü bölgeyi ele verir; bu bir gizlilik ihlalidir. Başkasının listesinin değiştirilmesi güveni zedeler. |
| **R** — Reproducibility | 9 | Bu tür bir yetki hatası, var olduğunda her istekte aynı şekilde çalışır. |
| **E** — Exploitability | 7 | Tarayıcının geliştirici araçlarıyla istekteki bir sayıyı değiştirmek yeterlidir; özel bilgi gerekmez. Yalnızca giriş yapmış olmak gerekir. |
| **A** — Affected Users | 7 | Favori özelliğini kullanan tüm kayıtlı kullanıcılar etkilenir; ziyaretçiler etkilenmez. |
| **D** — Discoverability | 6 | İlan numaraları adres çubuğunda görünür, API istekleri tarayıcıda izlenebilir; denemek kolaydır. Ancak hatanın var olduğunu fark etmek için bilinçli deneme yapmak gerekir. |
| **DİR skoru** | **6,8** | (5 + 9 + 7 + 7 + 6) / 5 = 34 / 5 = **6,8 → Orta** (Yükseğe yakın) |

### Alınan önlemler

| Önlem | Nerede | Doğrulayan test |
|---|---|---|
| Tüm favori rotaları `requireAuth` ile korunur; oturum yoksa 401 | `favoritesRouter.js` (`router.use(requireAuth)`) | "giriş yapmadan favori eklenemez", "giriş yapmadan favoriler listelenemez" |
| Kullanıcı kimliği yalnızca oturumdan (`req.user.id`) alınır; istek gövdesindeki `userId` yok sayılır | `favoritesRouter.js` | "istek gövdesindeki userId yok sayılır" (M2) |
| API'de başka bir kullanıcının numarasını alan hiçbir parametre yoktur | API tasarımı (`API_CONTRACT.md`) | — (tasarım gereği) |
| Listeleme yalnızca `userId = oturumdaki kullanıcı` koşuluyla yapılır | `favoritesRouter.js` (GET `/`, GET `/ids`) | "kullanıcı yalnızca kendi favorilerini görür" |
| Silme `deleteMany({ userId, listingId })` ile yapılır; başkasının kaydı eşleşmez, 404 döner ve kayıt yerinde kalır | `favoritesRouter.js` (DELETE) | "başka kullanıcının favorisi silinemez" (M1) |
| Aynı ilanın ikinci kez eklenmesi veritabanında engellenir (`@@unique([userId, listingId])`), 409 | `schema.prisma`, migration `add_favorites_contact` | "aynı ilan ikinci kez eklenemez (409)" |
| Yalnızca onaylı ilanlar favorilenebilir | `favoritesRouter.js` | "onay bekleyen ilan favorilenemez (404)" (M3) |
| Ön yüzde favori durumu oturum değişince temizlenir; eski kullanıcının listesi gösterilmez | `FavoritesProvider.jsx`, `FavoritesPage.jsx` | Ön yüz testleri |
| Veritabanı hatalarında iç ayrıntı döndürülmez (500, "Sunucu hatası.") | `favoritesRouter.js` | "veritabanı hatasında iç ayrıntı sızdırılmaz" |

### Kalan risk

| Kriter | Puan | Gerekçe |
|---|---:|---|
| D | 5 | Zarar türü değişmez. |
| R | 2 | Bilinen bir açık yok; yeni bir açık ancak ileride yapılacak bir kod değişikliğiyle oluşabilir. |
| E | 2 | İstekte değiştirilebilecek bir kullanıcı numarası yoktur. |
| A | 7 | Kapsam değişmez. |
| D | 3 | Denenecek açık bir parametre bulunmadığı için keşif zordur. |
| **Kalan skor** | **3,8** | (5 + 2 + 2 + 7 + 3) / 5 = 19 / 5 = **3,8 → Düşük** |

Kalan riskin büyük kısmı ileride yapılacak değişikliklerden kaynaklanır; mutasyon denemesi, böyle bir değişikliğin mevcut testlerce yakalanacağını göstermiştir.

---

## Risk 8 — İletişim isteklerinin spam veya kötüye kullanım amacıyla kullanılması

### Açıklama

İletişim formunun; ilan sahiplerine çok sayıda mesaj göndermek, aynı ilana tekrar tekrar yazmak, anlamsız/boş mesajlar göndermek, kendi ilanına mesaj atarak sistemi şişirmek veya dolandırıcılık bağlantıları içeren mesajlar yaymak için kullanılması. İlgili modül: İletişim. Sorumlu: Leyla.

### Puanlar ve gerekçeleri

| Kriter | Puan | Gerekçe |
|---|---:|---|
| **D** — Damage Potential | 6 | İlan sahiplerini rahatsız eder, gerçek mesajları spam arasında kaybettirir, veritabanını büyütür ve platforma güveni azaltır. Dolandırıcılık bağlantıları içeren mesajlar kullanıcıları maddi zarara uğratabilir. Sistem bütünlüğünü doğrudan bozmadığı için 6. |
| **R** — Reproducibility | 9 | Form herkese açıktır; aynı istek istenildiği kadar tekrarlanabilir. |
| **E** — Exploitability | 8 | Giriş yapmış bir kullanıcının basit bir döngüyle yüzlerce istek göndermesi önlem yoksa çok kolaydır. Hesap açmak ücretsiz ve hızlıdır. |
| **A** — Affected Users | 7 | Mesaj alan tüm ilan sahipleri etkilenir. |
| **D** — Discoverability | 8 | Form her ilan detayında görünür; sınır olup olmadığı birkaç denemeyle anlaşılır. |
| **DİR skoru** | **7,6** | (6 + 9 + 8 + 7 + 8) / 5 = 38 / 5 = **7,6 → Yüksek** |

### Alınan önlemler

| Önlem | Nerede | Doğrulayan test |
|---|---|---|
| Yalnızca giriş yapmış kullanıcılar mesaj gönderebilir (401) | `contactRequestsRouter.js` | "giriş yapmadan istek gönderilemez" |
| Aynı kullanıcı aynı ilana **24 saatte en fazla 1** istek gönderebilir (429) | `contactRequestsRouter.js` | "aynı ilana 24 saat içinde ikinci istek gönderilemez", "24 saat geçtikten sonra tekrar gönderilebilir" (M4) |
| Bir kullanıcı **saatte en fazla 10** istek gönderebilir (429) | `contactRequestsRouter.js` | "bir saatte 10'dan fazla istek gönderilemez", "bir saatten eski istekler sayılmaz" (M5) |
| Mesaj 10–1000 karakter olmalı; boşluklar temizlenir, boş veya yalnızca boşluk mesaj reddedilir (400) | `contactRequestsRouter.js` (zod), `ContactForm.jsx` | 5 doğrulama testi (M8), ön yüz "10 karakterden kısa mesaj gönderilmez" |
| Kullanıcı kendi ilanına mesaj gönderemez (403); ön yüzde form gösterilmez | `contactRequestsRouter.js`, `ContactForm.jsx` | "kendi ilanına istek gönderilemez" (M6), ön yüz "ilan sahibine form gösterilmez" |
| Yalnızca onaylı ilanlara mesaj gönderilebilir (404) | `contactRequestsRouter.js` | "onay bekleyen ilana istek gönderilemez" |
| Alıcı istemciden alınmaz; sunucu ilan sahibini veritabanından bulur — mesaj başka birine yönlendirilemez | `contactRequestsRouter.js` | "gönderen istek gövdesinden değil oturumdan alınır" |
| Mesaj içeriği React tarafından metin olarak gösterilir (HTML çalıştırılmaz) | `ContactRequestsPage.jsx` | — (React varsayılan davranışı) |
| Spam sınırına takılan kullanıcıya anlaşılır mesaj gösterilir, yazdığı metin silinmez | `ContactForm.jsx` | ön yüz "spam sınırına takılınca..." |

### Kalan risk

| Kriter | Puan | Gerekçe |
|---|---:|---|
| D | 5 | Hacim sınırlandığı için zarar azalır; dolandırıcılık bağlantısı riski sürer. |
| R | 5 | Sınırlar hesap başınadır. |
| E | 5 | Birden fazla hesap açarak sınırlar aşılabilir: kayıtta e-posta doğrulaması, CAPTCHA veya IP tabanlı sınır yoktur. |
| A | 5 | Etki birkaç hesapla sınırlıdır. |
| D | 6 | Sınırlar hata mesajlarından anlaşılabilir. |
| **Kalan skor** | **5,2** | (5 + 5 + 5 + 5 + 6) / 5 = 26 / 5 = **5,2 → Orta** |

**Bilinen sınırlar ve öneriler:**
- **Çoklu hesap:** Kayıtta e-posta doğrulaması (Zemzem'in modülü) veya CAPTCHA eklenmesi önerilir.
- **Eş zamanlı istekler (yarış durumu):** Sayaç kontrolü ile kayıt arasında aynı anda gelen iki istek ikisi de geçebilir. Ders projesi kapsamında kabul edilmiştir; gerekirse veritabanı düzeyinde kısıt veya kilitleme eklenebilir.
- **İçerik filtresi yok:** Bağlantı veya küfür filtresi yoktur. İlan sahibinin mesajı "şikâyet et" seçeneği ileride eklenebilir.

---

## Risk 10 — API ve modüller arası entegrasyon hataları

### Açıklama

Altı ekip üyesinin ayrı branch'lerde geliştirdiği modüllerin birleştirilmesi sırasında oluşan hatalar: alan adı uyuşmazlıkları, bir modülün diğerinin beklediği veriyi farklı biçimde döndürmesi, birleştirme çakışmalarında bir ekip üyesinin kodunun kaybolması, arayüzde çalışıyor gibi görünen ama arka planda bağlı olmayan özellikler. İlgili modül: Entegrasyon. Sorumlu: Leyla (koordinasyon), ilgili modül sahipleri.

### Puanlar ve gerekçeleri

| Kriter | Puan | Gerekçe |
|---|---:|---|
| **D** — Damage Potential | 7 | Temel kullanıcı akışları sessizce bozulabilir; kullanıcı işlemin yapıldığını sanar ama veri kaydedilmez. Çakışma çözümünde bir ekip üyesinin kodu kaybolabilir. |
| **R** — Reproducibility | 8 | Entegrasyon hataları genelde her kullanımda aynı şekilde ortaya çıkar. |
| **E** — Exploitability | 4 | Bu risk çoğunlukla saldırgan kaynaklı değildir; normal kullanımda kendiliğinden tetiklenir. Kötüye kullanım için uygun bir yol sunmaz. |
| **A** — Affected Users | 9 | Entegrasyon hatası, ilgili akışı kullanan tüm kullanıcıları etkiler. |
| **D** — Discoverability | 7 | Arayüzdeki hatalar kullanıcılar ve kalite testleri tarafından fark edilir; ancak "kaydediliyor gibi görünüp kaydedilmeyen" hatalar sayfa yenilenene kadar fark edilmez. |
| **DİR skoru** | **7,0** | (7 + 8 + 4 + 9 + 7) / 5 = 35 / 5 = **7,0 → Yüksek** |

### Geliştirme sırasında yaşanan gerçek entegrasyon sorunları

| Sorun | Nasıl fark edildi | Çözüm |
|---|---|---|
| Ana sayfadaki kalp butonu kırmızı oluyor ama favorilere kaydetmiyordu | Kalite testi (ekip arkadaşı bildirdi) | Gerçek `FavoriteButton` yazıldı ve Kübra'nın ilan kartlarına/detay sayfasına eklendi. Ana sayfa kartları hâlâ sahte (aşağıda). |
| Favori taslağı `type` ve `imageUrl` alanlarını bekliyordu; Yağız'ın modelinde `listingType`, `propertyType` ve `images[]` var | Yağız'ın branch'i incelenirken | Favorilerim sayfası gerçek alan adlarına uyarlandı |
| Prisma `Decimal` fiyat alanı API'den metin (`"7250000.00"`) olarak dönüyor | Yağız'ın API sözleşmesi notu | Backend yanıtında ve ön yüzde sayıya çevriliyor; testle doğrulanıyor |
| Arka planda yüklenen favori durumu 401 alınca kullanıcıyı oturumdan atıyordu; Nurşen'in bir testi bu yüzden bozuldu | Tüm test takımı çalıştırılırken | Arka plan yüklemesi oturumu kapatmayan istekle yapıldı; Nurşen'in testi değiştirilmeden geçti |
| `App.jsx` ve `app.js`'te Yağız, Kübra ve Leyla'nın satırları çakıştı (2 kez) | Develop birleştirmeleri | Tüm tarafların satırları korunarak çözüldü; ekip üyelerinin satırlarına dokunulmadı |
| Kübra'nın ilan kartı tamamen bir bağlantı (`<Link>`) içinde; içine konan buton tıklamayı detay sayfasına götürürdü | Kod incelemesi | Buton bağlantının dışına, kartın köşesine yerleştirildi; testle doğrulandı |

### Alınan önlemler

| Önlem | Doğrulama |
|---|---|
| Kod yazmadan önce API sözleşmesi ve model taslağı yazıldı; alan adları Yağız ile netleştirildi | `API_CONTRACT.md`, `FAVORITES_CONTACT_MODEL.md` |
| Router'lar Kübra'nın kurduğu yapıyla ayrı dosyalarda; `app.js`'e yalnızca bağlantı satırı eklendi (döngüsel import önlendi) | `favoritesRouter.js`, `contactRequestsRouter.js` |
| Develop her birleştirmeden sonra branch'e alındı ve tüm test takımı (diğer ekip üyelerinin testleri dahil) çalıştırıldı | Ön yüz 73/73 test |
| Uçtan uca entegrasyon testleri: ilan kartında kalbe basınca kayıt isteği gider ve detay sayfasına gidilmez; giriş yoksa yönlendirme; detay sayfasında form çalışır; ilan sahibi form görmez | `listingIntegration.test.jsx` (5 test) |
| PR öncesi develop'un tamamının branch'te olduğu doğrulandı | `git merge-base --is-ancestor origin/develop HEAD` |

### Kalan risk

| Kriter | Puan | Gerekçe |
|---|---:|---|
| D | 5 | Bilinen kritik akışlar test altında. |
| R | 4 | Bilinen açık sorunlar az ve belgeli. |
| E | 3 | Değişmez (saldırgan kaynaklı değil). |
| A | 6 | Açık kalan sorun ana sayfayı ziyaret eden herkesi etkiler. |
| D | 5 | Ana sayfa sorunu görünür ama kaydetme hatası yenilemeden fark edilmez. |
| **Kalan skor** | **4,6** | (5 + 4 + 3 + 6 + 5) / 5 = 23 / 5 = **4,6 → Orta** |

**Açık kalanlar:**
- **Ana sayfa "Öne çıkan ilanlar":** Kartlar sahte veri ve görsel bir kalp kullanıyor; kaydetmiyor. Gerçek ilanlarla değiştirilmesi Nurşen ile konuşulacak.
- **Otomatik test altyapısı (CI) yok:** Testler her PR'da otomatik çalışmıyor; birleştirmeden önce elle çalıştırılmaları gerekiyor. GitHub Actions ile otomatik test önerilir.
- **Migration:** PR birleştikten sonra her ekip üyesinin `npx prisma migrate dev` çalıştırması gerekir; çalıştırılmazsa favori ve iletişim sayfaları hata verir.
- ~~**Gerçek veritabanıyla uçtan uca manuel test**~~ — **Tamamlandı (9 Aralık 2026):** iki hesapla tarayıcıda yapıldı, tüm adımlar geçti (aşağıdaki test özetine bakınız).

---

## Ek Risk L1 — İletişim isteklerinde gönderenin e-posta adresinin ifşası

### Açıklama

Sitede cevap yazma özelliği olmadığından, ilan sahibinin geri dönebilmesi için mesaj gönderenin adı ve e-postası ilan sahibine gösterilir. Bu kişisel verinin istenmeyen kişilere ulaşması veya kötü niyetli birinin sahte ilan açarak e-posta toplaması riski. İlgili modül: İletişim. Sorumlu: Leyla. Karar: ekip (Zemzem onayı, 9 Aralık 2026).

### Puanlar ve gerekçeleri

| Kriter | Puan | Gerekçe |
|---|---:|---|
| **D** — Damage Potential | 6 | E-posta kişisel veridir (KVKK kapsamı); spam ve oltalama (phishing) hedefi hâline gelebilir. Şifre veya finansal veri içermez. |
| **R** — Reproducibility | 9 | Her mesajda aynı şekilde gösterilir. |
| **E** — Exploitability | 3 | E-posta toplamak için saldırganın ilan açması, ilanın **yönetici onayından geçmesi** ve kullanıcıların o ilana kendiliğinden mesaj atması gerekir. |
| **A** — Affected Users | 5 | Yalnızca mesaj gönderen kullanıcılar etkilenir. |
| **D** — Discoverability | 6 | İlan sahibi bu bilgiyi doğrudan görür; davranış belgelidir. |
| **DİR skoru** | **5,8** | (6 + 9 + 3 + 5 + 6) / 5 = 29 / 5 = **5,8 → Orta** |

### Alınan önlemler

| Önlem | Doğrulayan test |
|---|---|
| E-posta yalnızca ilan sahibine (gelen istekler) gösterilir | "ilan sahibi gelen istekleri gönderen bilgisiyle görür" |
| Gönderilen istekler listesinde ilan sahibinin hiçbir iletişim bilgisi dönmez | "ilan sahibinin bilgisi dönmez" |
| Başka bir kullanıcı ne gelen ne gönderilen kayıtları görebilir | "başka bir kullanıcı bu istekleri göremez" (M7) |
| İlan detay sayfasında ilan sahibinin yalnızca adı gösterilir (Kübra'nın kararı) | Kübra'nın detay testleri |
| Formda "Sana e-posta adresin üzerinden dönüş yapabilir" uyarısı vardır | Ön yüz |

### Kalan risk

| Kriter | Puan | Gerekçe |
|---|---:|---|
| D | 5 | Kullanıcı bilgilendirildiği için beklenmedik ifşa azalır. |
| R | 6 | Paylaşım bilinçli hâle gelir. |
| E | 3 | Değişmez. |
| A | 4 | Yalnızca mesaj gönderenler. |
| D | 4 | Davranış belgeli. |
| **Kalan skor** | **4,4** | (5 + 6 + 3 + 4 + 4) / 5 = 22 / 5 = **4,4 → Orta** |

**Öneri:** Formda açık bir onay kutusu ("E-posta adresimin ilan sahibiyle paylaşılmasını kabul ediyorum") eklenmesi veya ileride site içi cevap özelliğiyle e-posta paylaşımının tamamen kaldırılması.

---

## Test özeti (9 Aralık 2026)

| Test | Sonuç |
|---|---|
| Backend — favori API'si (`node --test`) | 20/20 |
| Backend — iletişim API'si (`node --test`) | 24/24 |
| Ön yüz — tüm takım (Nurşen ve Kübra'nın testleri dahil) | 73/73 |
| Ön yüz — entegrasyon testleri | 5/5 (tüm takıma dahil) |
| Mutasyon denemesi (bilerek bozulan güvenlik kontrolleri) | 8/8 yakalandı |
| Lint (oxlint) | Yeni dosyalarda uyarı yok |
| Production build | Başarılı |
| Gerçek veritabanıyla tarayıcıda uçtan uca test (iki hesap) | 10/10 adım geçti (aşağıda) |

## Uçtan uca test (9 Aralık 2026)

Leyla Erdemir tarafından kendi bilgisayarında, yerel PostgreSQL veritabanı ve iki hesapla tarayıcıda yapıldı. Ekip arkadaşlarının modülleri (ilan formu, yönetici onayı, listeleme/detay) kullanıcı olarak kullanıldı; kodlarında değişiklik yapılmadı. Hesap A yerel veritabanında Prisma Studio ile ADMIN yapıldı (yalnızca yerel ortam).

| # | Adım | Beklenen | Sonuç |
|---|---|---|---|
| E2E-01 | Hesap A ile ilan oluşturma (Yağız'ın formu, görselli) | İlan "Onay bekliyor" | Geçti |
| E2E-02 | Hesap A yönetici panelinden ilanı onaylar (Asmin'in paneli) | İlan İlanlar sayfasında görünür | Geçti |
| E2E-03 | Hesap B ilan kartında kalbe basar | Kalp dolu, sayfa değişmez | Geçti |
| E2E-04 | Hesap B Favoriler sayfası, sayfa yenileme | İlan listede, yenilemede kalır (**kalite testi bulgusu kapandı**) | Geçti |
| E2E-05 | Hesap B detay sayfasından mesaj gönderir | "İletişim isteğiniz ilan sahibine iletildi" | Geçti |
| E2E-06 | Hesap B aynı ilana ikinci mesaj gönderir | 24 saat sınırı uyarısı (429), yazılan metin korunur | Geçti |
| E2E-07 | Hesap B Mesajlar → Gönderilen | Mesaj görünür; ilan sahibinin e-postası görünmez | Geçti |
| E2E-08 | Detay sayfasında ilan sahibi bilgisi | Yalnızca ad görünür, iletişim bilgisi yok | Geçti |
| E2E-09 | Hesap A Mesajlar → Gelen | Gönderen adı, e-postası ve mesaj görünür | Geçti |
| E2E-10 | Hesap A kendi ilanının detayı | Form yerine "Bu senin ilanın" bilgisi | Geçti |

Bu test Risk 7 (yalnızca kendi kayıtlarına erişim), Risk 8 (24 saat sınırı), Risk 10 (altı modülün birlikte çalışması) ve Ek Risk L1'in (e-postanın yalnızca ilan sahibine gösterilmesi) önlemlerini gerçek veritabanıyla doğrular. Kalan puanlarda değişiklik yapılmadı.

## Mobil görünüm testi (9 Aralık 2026)

Leyla Erdemir tarafından Safari'nin "Simülatör ile Aç" özelliğiyle **iPhone 17 simülatöründe (iOS 26.4)** yapıldı. Her ekranda yatay taşma (sağa kaydırma), metin taşması ve buton kullanılabilirliği kontrol edildi. Kodda değişiklik yapılmadı.

| # | Ekran | Hesap | Sonuç |
|---|---|---|---|
| MOB-01 | Menü (Favoriler, Mesajlar bağlantıları) | Hesap A | Geçti |
| MOB-02 | Favoriler (kart, kalp, özellikler) | Hesap A | Geçti |
| MOB-03 | Mesajlar → Gelen (gönderen adı, e-postası, mesaj) | Hesap A | Geçti |
| MOB-04 | İlan detayı, ilan sahibi görünümü ("Bu senin ilanın") | Hesap A | Geçti |
| MOB-05 | Mesajlar → Gönderilen (ilan sahibi e-postası yok) | Hesap B | Geçti |
| MOB-06 | İlan detayı, iletişim formu (sayaç, tam genişlikte Gönder butonu, mesaj kutusuna dokunma) | Hesap B | Geçti |

**Gözlem (bu görevin kapsamı dışında):** Giriş sayfasındaki şifre kutusuna dokununca ekran yakınlaştı ve geri uzaklaşmadı. iPhone, yazı boyutu 16 pikselden küçük kutularda bunu yapabilir (giriş formundaki kutular 13 piksel). İletişim formundaki mesaj kutusunda bu yakınlaşma görülmedi. Durum ekip rehberinde not edildi.
