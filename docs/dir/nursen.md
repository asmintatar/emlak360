# DİR / DREAD Risk Analizi — Kullanıcı Arayüzü ve Temel Sayfalar

| | |
|---|---|
| **Modül** | Kullanıcı Arayüzü ve Temel Sayfalar (Görev 2): ana sayfa, kayıt, giriş, oturum durumu, profil, şifre değiştirme, ortak sayfa düzeni |
| **Sorumlu** | Nurşen Akay |
| **İlgili PR** | #18 (`docs/nursen-frontend-dir` → `develop`, birleştirildi); bu güncelleme ayrı PR ile gönderilmiştir |
| **Değerlendirme tarihi** | İlk değerlendirme 21 Kasım 2026; bu belge 9 Aralık 2026'da yeniden düzenlendi |
| **Değerlendirilen sürüm** | `develop`, commit `be3a994` (#19 birleştirilmiş hâli) — `frontend/src/App.jsx`, `auth.jsx`, `api.js`, `App.css`, `App.test.jsx` |
| **Yöntem** | `docs/AI_REHBER.md` Bölüm 9 (DREAD, 0–10 puan, ortalama = DİR skoru; 0–3,9 Düşük, 4–6,9 Orta, 7–10 Yüksek) |

Bu belge, Kübra'nın `DREAD_LISTELEME_DETAY.md` belgesindeki yapıyı izler. Frontend riskleri `docs/AI_REHBER.md` Bölüm 9.4'teki başlangıç listesinde ayrıca yer almadığı için **Ek Risk N1–N5** olarak numaralandırılmıştır. İlgili başlangıç riskleriyle bağlantıları her riskin altında belirtilmiştir.

## Özet

| No | Risk | D | R | E | A | D | DİR skoru | Seviye | Kalan risk (9 Ara) | Durum |
|---|---|---:|---:|---:|---:|---:|---:|---|---|---|
| N1 | Kayıt ve giriş formlarında hatalı veya eksik doğrulama | 5 | 7 | 6 | 7 | 7 | **6,4** | Orta | **4,0 — Orta** (sınırda) | Azaltıldı — asıl doğrulama backend'de (Zod); yeni şifre için tekrar alanı yok |
| N2 | Arayüzde oturum durumunun yanlış gösterilmesi | 8 | 6 | 5 | 8 | 6 | **6,6** | Orta | **3,6 — Düşük** | Azaltıldı — otomatik testlerle korunuyor |
| N3 | Profil ve şifre bilgilerinin hatalı iletilmesi | 8 | 5 | 5 | 6 | 5 | **5,8** | Orta | **3,8 — Düşük** | Azaltıldı — gerçek backend ile uçtan uca doğrulama bekliyor |
| N4 | Mobil ekranda temel işlemlerin kullanılamaması | 6 | 7 | 3 | 8 | 8 | **6,4** | Orta | **4,8 — Orta** | Azaltıldı — belgelenmiş mobil tarayıcı turu eksik |
| N5 | API hatalarının kullanıcıya anlaşılmaz gösterilmesi | 5 | 7 | 3 | 7 | 8 | **6,0** | Orta | **3,8 — Düşük** | Azaltıldı — merkezi hata yönetimi (`api.js`) |

**Puanlama yaklaşımı:** Puanlar riskin **önlem alınmamış hâli** (doğal risk) için verilmiştir. Alınan önlemlerin etkisi her riskin sonunda "Kalan risk" olarak ayrıca puanlanmıştır.

**Düzeltme notu:** 21 Kasım tarihli ilk sürümde N2 (6,6) "Yüksek" olarak işaretlenmişti. Rehberdeki ölçeğe göre 4–6,9 aralığı **Orta** olduğu için seviye düzeltilmiştir. İlk sürümdeki puanlar korunmuş, yalnızca gerekçeleri eklenmiştir.

**Test kimlikleri:** Aşağıdaki tablolarda geçen FE kodları `frontend/src/App.test.jsx` içindeki testlere karşılık gelir:

| Kod | Test |
|---|---|
| FE-01 | ana sayfa temel ilan ve arama alanlarını gösterir |
| FE-02 | oturumu olmayan kullanıcı profil adresinde giriş ekranına yönlenir |
| FE-03 | kayıt ekranında eşleşmeyen şifreleri engeller |
| FE-04, FE-05 | başarılı USER / ADMIN girişi Header ve rol menüsünü günceller |
| FE-06 | şifre değiştiğinde ortak oturum ve admin menüsü temizlenir |
| FE-07 | yanlış mevcut şifre için dönen 401 geçerli oturumu kapatmaz |
| FE-08, FE-09 | çıkış HTTP / ağ hatasında kullanıcıyı oturumlu tutar |
| FE-10 | başarılı çıkış Header oturumunu temizler |
| FE-11 | profil isteği 401 dönerse ortak oturum temizlenir |
| FE-12 | profil güncellemesi Header adını sayfa yenilenmeden değiştirir |
| FE-13 | oturum sorgusundaki ağ hatası profili girişe yönlendirmez |

Testler `cd frontend && npm test` ile çalıştırılır. Çalıştırma sonucu "Takip" bölümüne tarihle birlikte işlenecektir.

---

## Ek Risk N1 — Kayıt ve giriş formlarında hatalı veya eksik doğrulama

İlgili başlangıç riski: **Risk 1** (Yetkisiz kullanıcı erişimi).

### Açıklama

Kayıt ve giriş formlarının hatalı doğrulanması sonucu:

- Kullanıcının yanlış yazdığı şifreyle hesap oluşturup hesabına girememesi,
- Boş, çok kısa veya geçersiz e-posta biçimindeki verilerin sunucuya gönderilmesi,
- Formun tekrar tekrar gönderilerek aynı isteğin birden fazla kez işlenmesi,
- Sunucunun reddettiği verinin kullanıcıya neden reddedildiği açıklanmadan sessizce kaybolması.

### Puanlar ve gerekçeleri

| Kriter | Puan | Gerekçe |
|---|---:|---|
| **D** — Damage Potential | 5 | Veri kaybı veya yetkisiz erişim doğrudan oluşmaz; sunucu tarafında Zod doğrulaması bulunur. Zarar, kullanıcının hesabına erişememesi ve kötü kullanıcı deneyimiyle sınırlıdır. |
| **R** — Reproducibility | 7 | Doğrulama hatası deterministiktir: aynı girdi her seferinde aynı sonucu verir. Yalnızca belirli girdi kombinasyonlarında ortaya çıktığı için 10 verilmemiştir. |
| **E** — Exploitability | 6 | Tarayıcı geliştirici araçlarıyla HTML doğrulaması kolayca atlanabilir; özel bilgi gerekmez. Ancak bu yalnızca sunucu doğrulamasına ulaşmayı sağlar. |
| **A** — Affected Users | 7 | Kayıt ve giriş, sisteme giren her kullanıcının geçtiği ilk adımdır. |
| **D** — Discoverability | 7 | Form hataları ilk denemede fark edilir; doğrulama kuralları HTML kaynağında açıkça görünür. |
| **DİR skoru** | **6,4** | (5 + 7 + 6 + 7 + 7) / 5 = 32 / 5 = **6,4 → Orta** |

### Alınan önlemler

| Önlem | Nerede | Doğrulayan test |
|---|---|---|
| Zorunlu alanlar (`required`), ad için en az 2, şifre için en az 8 karakter (`minLength`), e-posta için `type="email"` | `App.jsx` (`RegisterPage`, `LoginPage`) | Kod incelemesi |
| Şifre ve şifre tekrarının eşleşmesi kontrol edilir; eşleşmezse istek **gönderilmez** | `App.jsx` (`RegisterPage.submit`) | FE-03 |
| İstek sürerken gönder butonu devre dışı kalır ("Kaydediliyor…", "Giriş yapılıyor…"); çift gönderim engellenir | `App.jsx` | Kod incelemesi |
| Sunucunun döndürdüğü hata mesajı (ör. "Bu e-posta zaten kayıtlı.") form üzerinde gösterilir | `App.jsx`, `api.js` | Kod incelemesi |
| Asıl doğrulama sunucudadır: ad 2–100, geçerli e-posta, şifre 8–128 karakter (Zod `registerSchema`) | `backend/src/app.js` | Backend kapsamı (Zemzem) |

İstemci tarafındaki kontroller **güvenlik sınırı değildir**; yalnızca hızlı geri bildirim sağlar. Güvenlik sınırı backend'deki Zod doğrulamasıdır.

### Önerilen önlemler

| Önlem | Neden |
|---|---|
| Ad alanına sunucuyla aynı üst sınırın (`maxLength={100}`) ve şifreye `maxLength={128}` eklenmesi | Sunucunun reddedeceği veri gönderilmeden kullanıcı uyarılır. |
| Başarılı kayıttan sonra giriş sayfasında "Kayıt başarılı, giriş yapabilirsiniz" mesajı gösterilmesi | Şu an kayıt sonrası doğrudan giriş sayfasına geçiliyor; kullanıcı işlemin başarılı olduğunu anlamayabilir. |
| Kayıt sayfasındaki "Tekrar hoş geldiniz" başlığının "Hesap oluştur" olarak düzeltilmesi | Başlık giriş sayfasıyla karışıyor (metin hatası). |

### Kalan risk

| Kriter | Önce | Sonra | Gerekçe |
|---|---:|---:|---|
| D — Damage | 5 | 3 | Şifre eşleşme kontrolü yanlış şifreyle hesap açılmasını engelliyor; sunucu doğrulaması mevcut. |
| R — Reproducibility | 7 | 4 | Kurallar hem istemcide hem sunucuda tanımlı; tutarsız sonuç yalnızca üst sınır gibi uç durumlarda kalıyor. |
| E — Exploitability | 6 | 3 | HTML doğrulaması hâlâ atlanabilir, ancak atlamak sunucu doğrulamasını aşmayı sağlamaz. |
| A — Affected Users | 7 | 5 | Etkilenen kitle değişmez; ancak hata artık açık mesajla gösterildiği için etkisi azalır. |
| D — Discoverability | 7 | 5 | Kurallar kaynakta görünmeye devam eder. |
| **Skor** | **6,4** | **4,0** | (3 + 4 + 3 + 5 + 5) / 5 = 20 / 5 = **4,0 → Orta** (sınırda) |

Önerilen önlemler uygulandığında **Düşük** seviyeye inmesi beklenir.

---

## Ek Risk N2 — Arayüzde oturum durumunun yanlış gösterilmesi

İlgili başlangıç riskleri: **Risk 2** (Şifre veya oturum bilgilerinin ele geçirilmesi), **Risk 9** (Yönetici paneline yetkisiz erişim).

### Açıklama

Arayüzün gösterdiği oturum durumu ile sunucudaki gerçek oturumun birbirinden farklı olması sonucu:

- Çıkış yapmış veya şifresini değiştirmiş kullanıcının Header'da hâlâ oturumlu görünmesi,
- ADMIN rolü kalkmış bir oturumda "Yönetici Paneli" bağlantısının görünmeye devam etmesi,
- Geçici bir ağ hatasında kullanıcının yanlışlıkla oturumdan atılması veya giriş sayfasına yönlendirilmesi,
- Eşzamanlı isteklerde eski bir yanıtın yeni oturum bilgisinin üzerine yazılması,
- Paylaşılan bir bilgisayarda, çıkış yapıldığını sanan kullanıcının oturumunun açık kalması.

### Puanlar ve gerekçeleri

| Kriter | Puan | Gerekçe |
|---|---:|---|
| **D** — Damage Potential | 8 | Paylaşılan bilgisayarda açık kalan oturum, başka birinin profil ve ilan işlemleri yapmasına yol açabilir. Yanlış gösterilen yönetici menüsü kullanıcıyı yanıltır. Bu nedenle yüksek puanlanmıştır. |
| **R** — Reproducibility | 6 | Hatalar çoğunlukla belirli zamanlamalarda (eşzamanlı istek, ağ kesintisi, şifre değişikliği anı) ortaya çıkar; her zaman tekrarlanmaz. |
| **E** — Exploitability | 5 | Kötüye kullanmak için fiziksel erişim veya belirli bir zamanlama gerekir; ancak teknik bilgi gerektirmez. |
| **A** — Affected Users | 8 | Header ve oturum bağlamı bütün sayfalarda ortaktır; hata tüm giriş yapmış kullanıcıları etkiler. |
| **D** — Discoverability | 6 | Kullanıcı genellikle bir işlem başarısız olunca fark eder; sessiz kalabilir. |
| **DİR skoru** | **6,6** | (8 + 6 + 5 + 8 + 6) / 5 = 33 / 5 = **6,6 → Orta** |

### Alınan önlemler

| Önlem | Nerede | Doğrulayan test |
|---|---|---|
| Oturum bilgisi tarayıcıda saklanmaz (localStorage kullanılmaz); her açılışta `GET /api/auth/me` ile sunucudan alınır | `auth.jsx` (`refreshSession`) | FE-02, FE-13 |
| Bütün sayfalar tek bir ortak oturum bağlamını (`AuthProvider`) kullanır; Header ve profil aynı kaynağı okur | `auth.jsx`, `useAuth.js` | FE-04, FE-05, FE-12 |
| Herhangi bir korumalı istek 401 dönerse ortak oturum temizlenir | `auth.jsx` (`request`) | FE-11 |
| Şifre değiştirme sonrası oturum temizlenir, admin menüsü kaldırılır, tekrar giriş istenir | `App.jsx` (`changePassword`) | FE-06 |
| Yanlış mevcut şifre için dönen 401, oturumu kapatmadan önce `/auth/me` ile doğrulanır | `auth.jsx` (`verifyUnauthorized`) | FE-07 |
| Çıkış isteği başarısız olursa kullanıcı "çıkış yaptı" sanılmaz; oturumlu kalır ve hata gösterilir | `App.jsx` (`Header.logout`) | FE-08, FE-09, FE-10 |
| Ağ hatası (401 dışı) oturumu silmez; "Tekrar dene" seçeneği sunulur | `auth.jsx`, `App.jsx` (`ProfilePage`) | FE-13 |
| Sürüm sayacı (`revision`) ve `AbortController` ile eski yanıtların yeni oturum bilgisinin üzerine yazılması engellenir | `auth.jsx`, `App.jsx` (`ProfilePage`) | Kod incelemesi |
| "Yönetici Paneli" bağlantısı yalnızca `role === 'ADMIN'` iken gösterilir | `App.jsx` (`Header`) | FE-04, FE-05 |

Bağlantının gizlenmesi yalnızca arayüz düzenidir. Yönetici uç noktaları backend'de `requireAdmin` ile korunur (Risk 9, Zemzem ve Asmin kapsamı).

### Kalan risk

| Kriter | Önce | Sonra | Gerekçe |
|---|---:|---:|---|
| D — Damage | 8 | 5 | Çıkış ve şifre değişikliği arayüzü güvenilir biçimde temizliyor; paylaşılan bilgisayarda kullanıcının çıkış yapmayı unutması riski devam ediyor. |
| R — Reproducibility | 6 | 3 | Bilinen zamanlama durumları (401, ağ hatası, eski yanıt) kod ve testlerle ele alındı. |
| E — Exploitability | 5 | 2 | Oturum bilgisi istemcide saklanmadığı için istemci tarafında değiştirilecek bir durum yok. |
| A — Affected Users | 8 | 4 | Kalan durumlar tek tek kullanıcıları etkiler. |
| D — Discoverability | 6 | 4 | Hatalar artık açık mesajla gösteriliyor. |
| **Skor** | **6,6** | **3,6** | (5 + 3 + 2 + 4 + 4) / 5 = 18 / 5 = **3,6 → Düşük** |

---

## Ek Risk N3 — Profil ve şifre bilgilerinin hatalı iletilmesi

İlgili başlangıç riski: **Risk 2** (Şifre veya oturum bilgilerinin ele geçirilmesi).

### Açıklama

Profil güncelleme ve şifre değiştirme isteklerinin yanlış hazırlanması veya sonuçlarının yanlış işlenmesi sonucu:

- Başka bir kullanıcının profilinin güncellenmesi veya yanlış kullanıcının bilgilerinin gösterilmesi,
- Şifre değiştiği hâlde eski oturumla işlem yapılmaya devam edilmesi,
- Çerezsiz gönderilen isteklerin sessizce başarısız olması,
- Kullanıcının yeni şifreyi yanlış yazıp hesabına girememesi.

### Puanlar ve gerekçeleri

| Kriter | Puan | Gerekçe |
|---|---:|---|
| **D** — Damage Potential | 8 | Şifre ve profil hesap güvenliğinin merkezindedir; hatalı işlem hesabın kaybedilmesine yol açabilir. |
| **R** — Reproducibility | 5 | Hataların çoğu belirli koşullara (oturum süresinin dolması, iki sekmede eşzamanlı işlem) bağlıdır. |
| **E** — Exploitability | 5 | Kötüye kullanım için oturuma erişim gerekir. |
| **A** — Affected Users | 6 | Profil ve şifre işlemlerini yalnızca giriş yapmış kullanıcılar, seyrek olarak kullanır. |
| **D** — Discoverability | 5 | Yanlış iletilen veri her zaman arayüzde görünmez; sessiz kalabilir. |
| **DİR skoru** | **5,8** | (8 + 5 + 5 + 6 + 5) / 5 = 29 / 5 = **5,8 → Orta** |

### Alınan önlemler

| Önlem | Nerede | Doğrulayan test |
|---|---|---|
| Bütün istekler çerezle gönderilir (`credentials: 'include'`) | `api.js` | Kod incelemesi |
| İstekte kullanıcı kimliği gönderilmez; sunucu kullanıcıyı oturumdan belirler | `App.jsx` (`updateProfile`, `changePassword`) | Kod incelemesi |
| E-posta alanı salt okunurdur; yalnızca ad güncellenir | `App.jsx` (`ProfilePage`) | Kod incelemesi |
| Profil güncellendikten sonra sunucunun döndürdüğü kullanıcı bilgisi tüm arayüze yansıtılır | `App.jsx` | FE-12 |
| Şifre değiştiğinde arayüz oturumu kapatır ve kullanıcıyı başarı mesajıyla giriş sayfasına yönlendirir; sunucu da eski oturumları iptal eder | `App.jsx`, `backend/src/app.js` | FE-06 |
| Oturumu olmayan kullanıcı profil sayfasından giriş sayfasına yönlendirilir | `App.jsx` (`ProfilePage`) | FE-02 |
| Şifreler arayüzde hiçbir yerde saklanmaz veya loglanmaz | `App.jsx` | Kod incelemesi |

### Önerilen önlemler

| Önlem | Neden |
|---|---|
| Şifre değiştirme formuna "Yeni şifre tekrar" alanı eklenmesi | Yeni şifre yanlış yazılırsa kullanıcı hesabına giremez. Kayıt formunda bu kontrol var, şifre değiştirmede yok. |
| Yeni şifrenin mevcut şifreyle aynı olmasının istemcide uyarılması | Gereksiz istek ve oturum kapatma engellenir. |
| Profil ve şifre akışlarının gerçek backend ile uçtan uca test edilmesi | Mevcut testler sahte (mock) API yanıtlarıyla çalışıyor. |

### Kalan risk

| Kriter | Önce | Sonra | Gerekçe |
|---|---:|---:|---|
| D — Damage | 8 | 5 | Kimlik sunucudan alınıyor, eski oturumlar iptal ediliyor; şifre tekrar alanı olmadığı için yanlış yazılmış şifre riski devam ediyor. |
| R — Reproducibility | 5 | 3 | Eşzamanlı istekler `AbortController` ve sürüm sayacıyla ele alındı. |
| E — Exploitability | 5 | 3 | İstemci başka bir kullanıcının kimliğini gönderemiyor. |
| A — Affected Users | 6 | 4 | Kalan risk, şifre değiştiren az sayıda kullanıcıyı etkiler. |
| D — Discoverability | 5 | 4 | İşlem sonuçları artık açık mesajla gösteriliyor. |
| **Skor** | **5,8** | **3,8** | (5 + 3 + 3 + 4 + 4) / 5 = 19 / 5 = **3,8 → Düşük** |

---

## Ek Risk N4 — Mobil ekranda temel işlemlerin kullanılamaması

İlgili başlangıç riski: **Risk 10** (API ve modüller arası entegrasyon hataları; ortak düzen bütün modülleri taşır).

### Açıklama

Ortak sayfa düzeninin küçük ekranlarda bozulması sonucu:

- Navigasyon menüsünün ekrana sığmaması ve giriş, çıkış, ilan ver gibi bağlantılara ulaşılamaması,
- Form alanlarının ve butonların ekran dışına taşması,
- Arama panelinin ve ilan kartlarının okunamaz hâle gelmesi,
- Ekip üyelerinin bu düzen içine yerleştirdiği sayfaların (ilanlar, favoriler, yönetici paneli) da etkilenmesi.

### Puanlar ve gerekçeleri

| Kriter | Puan | Gerekçe |
|---|---:|---|
| **D** — Damage Potential | 6 | Güvenlik açığı oluşturmaz; ancak mobil kullanıcı temel işlemleri hiç yapamayabilir. |
| **R** — Reproducibility | 7 | Belirli ekran genişliğinde her seferinde aynı biçimde tekrarlanır. |
| **E** — Exploitability | 3 | Kötü niyetli bir kullanım senaryosu yoktur; puan düşük tutulmuştur. |
| **A** — Affected Users | 8 | Emlak aramalarının önemli bir kısmı mobil cihazlardan yapılır; ortak düzen bütün sayfaları etkiler. |
| **D** — Discoverability | 8 | Mobil cihazda siteyi açan herkes hemen fark eder. |
| **DİR skoru** | **6,4** | (6 + 7 + 3 + 8 + 8) / 5 = 32 / 5 = **6,4 → Orta** |

### Alınan önlemler

| Önlem | Nerede | Doğrulayan test |
|---|---|---|
| Tablet (900 px) ve mobil (640 px) kırılma noktalarında duyarlı düzen | `App.css` (`@media`) | Manuel inceleme |
| Küçük ekranlarda açılır/kapanır hamburger menü | `App.jsx` (`Header`), `App.css` | Manuel inceleme |
| Ortak `container`, ızgara ve kart sınıfları; diğer modüller aynı düzeni kullanır | `App.css` | Manuel inceleme |
| Menü butonu ve logo için erişilebilir etiketler (`aria-label`) | `App.jsx` | Kod incelemesi |

### Önerilen önlemler

| Önlem | Neden |
|---|---|
| Bir bağlantıya tıklandığında mobil menünün otomatik kapanması | Şu an menü sayfa değişince açık kalıyor. |
| Menü butonunun etiketinin duruma göre "Menüyü aç / kapat" olarak değişmesi (`aria-expanded`) | Ekran okuyucu kullanıcıları menünün durumunu bilemiyor. |
| 375 px, 768 px ve 1280 px genişliklerinde belgelenmiş tarayıcı turu (`docs/quality/` altında) | Mobil uyumluluk şu an yalnızca manuel gözleme dayanıyor; kanıt kaydı yok. |

### Kalan risk

| Kriter | Önce | Sonra | Gerekçe |
|---|---:|---:|---|
| D — Damage | 6 | 4 | Temel düzen küçük ekranlarda çalışıyor; menü kapanmaması gibi kullanılabilirlik sorunları kaldı. |
| R — Reproducibility | 7 | 5 | Kırılma noktaları tanımlı; ara genişlikler belgelenmiş testle doğrulanmadı. |
| E — Exploitability | 3 | 3 | Değişmedi. |
| A — Affected Users | 8 | 6 | Mobil kullanıcıların tamamı hâlâ kalan sorunlardan etkilenebilir. |
| D — Discoverability | 8 | 6 | Kalan sorunlar kullanım sırasında fark edilir. |
| **Skor** | **6,4** | **4,8** | (4 + 5 + 3 + 6 + 6) / 5 = 24 / 5 = **4,8 → Orta** |

Belgelenmiş mobil tarayıcı turu yapılıp menü düzeltmeleri uygulandıktan sonra yeniden puanlanacaktır.

---

## Ek Risk N5 — API hatalarının kullanıcıya anlaşılmaz gösterilmesi

İlgili başlangıç riski: **Risk 10** (API ve modüller arası entegrasyon hataları).

### Açıklama

Sunucudan gelen hataların arayüzde yanlış işlenmesi sonucu:

- Kullanıcıya teknik veya boş hata mesajı gösterilmesi ("TypeError: Failed to fetch" gibi),
- Sunucu kapalıyken kullanıcının ne olduğunu anlamaması,
- JSON olmayan bir hata yanıtında (ör. sunucu HTML hata sayfası döndürdüğünde) sayfanın tamamen çökmesi,
- Yükleniyor durumu gösterilmediği için kullanıcının butona tekrar tekrar basması.

### Puanlar ve gerekçeleri

| Kriter | Puan | Gerekçe |
|---|---:|---|
| **D** — Damage Potential | 5 | Doğrudan veri kaybı yoktur; ancak kullanıcı işlemin başarılı olup olmadığını bilemez ve yanlış karar verebilir. |
| **R** — Reproducibility | 7 | Sunucu kapalıyken veya ağ yokken her seferinde aynı biçimde tekrarlanır. |
| **E** — Exploitability | 3 | Kötü niyetli kullanım senaryosu sınırlıdır. |
| **A** — Affected Users | 7 | Hata yönetimi bütün API kullanan sayfaları etkiler. |
| **D** — Discoverability | 8 | Hatalar kullanıcının önüne doğrudan çıkar. |
| **DİR skoru** | **6,0** | (5 + 7 + 3 + 7 + 8) / 5 = 30 / 5 = **6,0 → Orta** |

### Alınan önlemler

| Önlem | Nerede | Doğrulayan test |
|---|---|---|
| Bütün istekler tek bir ortak fonksiyondan (`requestApi`) geçer | `api.js` | — |
| Ağ hatası Türkçe ve anlaşılır mesaja çevrilir: "Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin." | `api.js` | FE-09, FE-13 |
| Sunucunun `message` alanı varsa kullanıcıya o gösterilir; yoksa HTTP durum koduyla genel mesaj gösterilir | `api.js` | FE-07, FE-08 |
| JSON olmayan yanıtlar sayfayı çökertmez; durum kodu korunur | `api.js` | Kod incelemesi |
| İptal edilen istekler (`AbortError`) hata olarak gösterilmez | `api.js`, `auth.jsx` | Kod incelemesi |
| Yükleniyor ekranları ("Oturum kontrol ediliyor…", "Profil yükleniyor…") ve işlem sırasında devre dışı butonlar | `App.jsx` | Kod incelemesi |
| Bilinmeyen adresler için 404 sayfası | `App.jsx` (`NotFoundPage`) | Kod incelemesi |

### Kalan risk

| Kriter | Önce | Sonra | Gerekçe |
|---|---:|---:|---|
| D — Damage | 5 | 3 | Kullanıcı artık işlemin başarısız olduğunu ve nedenini görüyor. |
| R — Reproducibility | 7 | 4 | Merkezi hata yönetimi bütün sayfalarda aynı davranışı sağlıyor. |
| E — Exploitability | 3 | 2 | Değişiklik sınırlı. |
| A — Affected Users | 7 | 5 | Mesajların kalitesi backend'in döndürdüğü metne bağlı. |
| D — Discoverability | 8 | 5 | Hatalar hâlâ görünür, ancak artık anlaşılır. |
| **Skor** | **6,0** | **3,8** | (3 + 4 + 2 + 5 + 5) / 5 = 19 / 5 = **3,8 → Düşük** |

---

## Bilinen kısıtlar (ana sayfa)

Aşağıdaki maddeler yeni bir risk olarak puanlanmamıştır. Ancak ana sayfa Nurşen'in kapsamında olduğu için açıkça kayıt altına alınmıştır:

- **Ana sayfadaki "Öne çıkan ilanlar" kartları sabit örnek veridir.** Gerçek ilanlar API'den gelmiyor. Bu kartlardaki favori kalbi yalnızca sayfa içinde renk değiştiriyor ve favorilere kayıt yapmıyor. Leyla'nın `docs/dir/leyla.md` belgesinde de Risk 10 kapsamında açık madde olarak geçmektedir. Kübra'nın `ListingCard` bileşeni ve `GET /api/listings` ile değiştirilmelidir.
- **Ana sayfa arama panelindeki seçimler ilan sayfasına aktarılmıyor.** "İlan Ara" butonu yalnızca `/ilanlar` adresine yönlendiriyor. Konum, tür ve fiyat seçimleri URL parametresi olarak gönderilmelidir.
- **Kullanılmayan `PlaceholderPage` fonksiyonu** Oxlint uyarısı veriyor (`no-unused-vars`). Kaldırılmalıdır.

## Takip

| Ne zaman | Yapılacak |
|---|---|
| Bu PR birleştiğinde | `npm test` sonucunun bu bölüme tarihle işlenmesi |
| Ana sayfa kartları gerçek API'ye bağlandığında | "Bilinen kısıtlar" maddelerinin kapatılması |
| Şifre tekrar alanı ve form üst sınırları eklendiğinde | N1 ve N3'ün yeniden puanlanması (Düşük beklenir) |
| Mobil tarayıcı turu belgelendiğinde | N4'ün yeniden puanlanması |
| Ekip sunucusunda (gerçek PostgreSQL) uçtan uca test yapıldığında | N2, N3 ve N5 önlemlerinin gerçek backend ile doğrulanması |
| Her değerlendirmede | Bu belgedeki tarih, sürüm ve durum sütunlarının güncellenmesi |

## İlgili belgeler

- Frontend DİR beyanı (kısa özet): `frontend/DIR_BEYANI_NURSEN.md`
- Görev tanımı: `docs/tasks/nursen.md`
- Ortak rehber, DREAD yöntemi: `docs/AI_REHBER.md` Bölüm 9
- API sözleşmesi: `docs/architecture/API_CONTRACT.md`
- Diğer DİR belgeleri: `docs/dir/DREAD_LISTELEME_DETAY.md` (Kübra), `docs/dir/leyla.md` (Leyla), `docs/dir/yagiz.md` (Yağız)
