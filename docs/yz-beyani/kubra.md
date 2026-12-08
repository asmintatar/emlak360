# DIR (Discover–Interact–Review) Yapay Zekâ Beyanı — Kübra


---

## Form

**Ad Soyad:** Kübra Özatak  **Tarih:** 8 Aralık 2026 (kullanım dönemi: 23 Kasım – 8 Aralık 2026)

**Kullanılan YZ aracı ve sürümü:**
Claude Code (Anthropic) VS Code eklentisi, model Claude Opus 5.5. Bu, proje klasöründe dosya okuyup yazabilen ve terminal komutu çalıştırabilen bir kodlama asistanıdır. Ekibi etkileyebilecek her işlem kullanıcı onayına bağlı tutuldu: commit, başkasına ait dosyada değişiklik, GitHub'a gönderme.

**Faz / görev / amaç:**
Faz 3. Görev 4: İlan Listeleme, Arama ve Detay (Issue #12).
- **23–24 Kasım:** Yağız'ın `Listing` modeli henüz hazır değildi. Bu nedenle diğer ekip üyelerine bağlı olmayan her şey önceden hazırlandı: sayfalar, backend kodu, testler, test senaryoları, DREAD analizi ve Yağız için model önerisi.
- **8 Aralık:** Ekibin çalışmaları birleştirildi. Modül Yağız'ın modeline uyarlandı ve gerçek veritabanıyla test edildi. Siteye bağlandı, tarayıcıda ve mobilde test edildi. GitHub'a gönderilip PR #17 açıldı.

**Verilen veri türü ve gizlilik kontrolü:**
- **Asistana verilenler:** Proje kaynak kodu, ekip rehberi ve görev dosyaları, Faz 2 belgesi, hocanın duyurusu, örnek (uydurma) ilan verisi, test sırasında alınan ekran görüntüleri.
- **Verilmeyenler:** Gerçek şifreler, `.env` içeriği, oturum çerezleri, gerçek kişisel veri. Bilgisayarda `backend/.env` dosyası bulunmuyordu. Test için yalnızca geçici bir veritabanı ve uydurma test hesapları kullanıldı.
- GitHub'a göndermeden önce dosyalar gizli bilgi açısından tarandı. `.env`, şifre, anahtar ya da `package-lock` değişikliği bulunmadı.
- Örnek ilanlardaki kişi adları uydurmadır.

**İstem veya görüşme özeti / çıktı referansı:**
- **Başlangıç istemi (YZ'ye başvurmadan önce kendim yazdım):**
  - Görev tanımı ve ekip rehberine uyma zorunluluğu.
  - Çalışma şekli: "her adımda önce ne yapacağını ve nedenini açıkla", "küçük adımlarla ilerle", "başkalarının dosyalarına dokunma", "commit'ten önce sor, push yapma".
  - Mevcut durum, engeller ve sıradaki adımlar.
- **Sonraki istemler:**
  - Adım onayları.
  - Kavram açıklama istekleri: "projeyi bilmiyorum, bana anlat", "git'i etkileyecek bir şey yaptık mı?", "o ilanlar nereden geldi?", "neden sitede direkt görünmedi?".
  - Faz 3 hazırlığı, tarayıcı testlerinin adım adım yönetimi, PR açma.
- **Çıktı referansları:**
  - `feature/listing-search` branch'indeki 15 commit (b4a979f, 23 Kasım … 221268e, 8 Aralık) ve **PR #17** (github.com/zemzemertkn/emlak360/pull/17).
  - Kod: `frontend/src/features/listings/`, `backend/src/listings/`.
  - Belgeler: `docs/architecture/LISTINGS_API_TASLAK.md`, `docs/quality/LISTELEME_TEST_SENARYOLARI.md`, `docs/dir/DREAD_LISTELEME_DETAY.md`, `docs/tasks/kubra.md` (Bölüm 7–8), `docs/AI_REHBER.md` (Kübra kaydı).
- İlk commit `b4a979f` (örnek veri ve ilk servis) dahil, branch'teki tüm commit'ler YZ yardımıyla hazırlandı.

**YZ çıktısında yapılan insan değişiklikleri:**
Kod ve belge satırlarını doğrudan ben düzenlemedim. Katkım, asistanın çıktısını **yönlendirmek, sınırlamak, onaylamak, reddetmek ve test etmek** oldu:
- **Ekip sınırı:** Ekip arkadaşlarımın dosyalarına dokunulmaması kuralını koydum. Asistan 8 Aralık'ta `App.jsx` ve `app.js` dosyalarına bağlantı satırlarını eklemeyi önerdiğinde önce **reddettim**. Daha sonra eklenecek 6 satırı ve etkisini (testler, mevcut rotalar) gördükten sonra **kendi kararımla** izin verdim. Bunu PR açıklamasında ve ekip arkadaşlarıma açıkça belirttim.
- **Commit ve push kararları:** Her commit'i tek tek onayladım. GitHub'a gönderme önerisini iki kez **reddettim**, çünkü o aşamada görünür bir faydası yoktu. Testler bittikten sonra gönderme kararını ben verdim.
- **PR:** PR'ı tarayıcıdan kendim açtım. Başlığı ve açıklamayı düzelttim, inceleyicileri seçtim. PR'ı onaysız birleştirmemeye, ekip kuralına göre incelemeyi beklemeye karar verdim.
- **Tarayıcı testleri:** 25 arayüz testini ve mobil görünümü (yatay ve 768 px) kendim yaptım.
- **Gereksiz değişikliğin reddi:** Testte iki adım beklenmedik sonuç verdi. Asistan bunlardan birini (UI-24) bir kod zayıflığına bağlayıp kodu değiştirdi. Ben adımda "Filtrele"ye basmadığımı fark edip söyledim. Asistanın sunduğu iki seçenekten **değişikliği tamamen geri almayı** seçtim. Kod, testleri geçen hâline döndü.
- **Uydurma veri sorgusu:** Sitede gördüğüm ilanların nereden geldiğini sorguladım. Uydurma test verisi olduklarını ve gerçek ilanların kullanıcıların formla eklediği ilanlar olacağını netleştirdim. Mevcut sistemin değiştirilmemesini istedim.
- **DREAD puanları:** Gerekçeleriyle açıklandı ve onayladım.

**Doğrulama yöntemi ve bulguları:**

| Yöntem | Bulgu |
|---|---|
| Lint (oxlint) | YZ'nin yazdığı React kodunda bir uyarı vardı (effect içinde senkron state güncellemesi), düzeltildi. Son durumda modülde uyarı yok. |
| Otomatik testler | Ön yüz 50/50 (Nurşen'in 13 testi dahil), backend 50/50 |
| Mutasyon denemesi | Kodun kopyasında güvenlik koşulu bilerek silindi; testler hatayı yakaladı. Bu, testlerin işe yaradığını gösteriyor. |
| Model uyumluluğu | Sorgudaki alan adları Yağız'ın modeliyle (`Prisma.dmmf`) karşılaştırıldı; hepsi uyumlu çıktı |
| Uçtan uca test | Ekibin migration'ları uygulanmış PostgreSQL uyumlu veritabanında (PGlite) API testleri 22/22 geçti |
| Parite testi | Aynı 22 sorgu uydurma veriye ve gerçek API'ye gönderildi; sonuçlar birebir aynı çıktı |
| Tarayıcıda manuel test (benim yaptığım) | 1. tur (24 Kasım): 5 geçti, 1 kısmen. 2. tur (8 Aralık): arayüz 25/25. Beklenmedik sonuç veren 2 adımın test adımından kaynaklandığı anlaşıldı; adımlar tekrarlanınca geçti. |
| Mobil test | Yatay ve 768 px'te 2 sütunu ben kontrol ettim. 375 px testlerini asistan Chrome'un telefon taklidiyle ölçtü: taşma yok, filtre paneli ve sayfalama düzgün. Toplam 6/6. |
| Belge–kod tutarlılık kontrolü | API taslağındaki bir kural kodla farklıydı; belge düzeltildi |
| Gizlilik taraması | GitHub'a gidecek 20 dosyada `.env`, şifre ya da anahtar bulunmadı |

**YZ'nin yakalanan hataları:**
- CSS'te tekrar eden bir kural.
- Test belgesinde yanlış yere eklenen bir bölüm.
- Hatalı çalışan bir kontrol komutu (asistan sonuca güvenmeyip tekrar çalıştırdı).
- Yanlış Prisma sürümünün indirilmesi (projeye etkisi olmadı).
- Testte bir adımın beklenmedik sonuç vermesinde **yanlış teşhis:** Asistan nedeni önce tarayıcı geçmişine bağladı, asıl neden atlanmış bir test adımıydı. Değişiklik geri alındı.
- Görünmez tarayıcıda alınan bir ekran görüntüsünde yanlış "taşma" görüntüsü: asistan buna güvenmedi, telefon taklidiyle yeniden ölçtü.

**Nihai sorumlu / onay / imza:**
Kübra Özatak. Kodun ve belgelerin büyük kısmı yapay zekâ tarafından üretilmiştir. İçeriğin doğruluğundan, ekip kurallarına uygunluğundan ve sunumundan ben sorumluyum.
Ad Soyad / İmza: Kübra Özatak  Tarih: 8 Aralık 2026

---

## Discover – Interact – Review kanıtları

| Aşama | Ne yapıldı | Kanıt |
|---|---|---|
| **Discover** (YZ'ye başvurmadan önce) | Görev, sınırlar, beklenen çıktı ve sıradaki adımlar yazıya döküldü: görev tanımı, "başkalarının dosyalarına dokunma", "commit'ten önce sor, push yapma", Yağız'a önerilen alan adları, adım listesi | Başlangıç istemi (Kübra'nın kendisi yazdı); `docs/tasks/kubra.md` kabul kriterleri |
| **Interact** | Claude Code / Claude Opus 5.5, 23 Kasım – 8 Aralık 2026. Asistan her adımda önce plan ve gerekçe sundu, sonra uyguladı. Kararlar tartışıldı ve kullanıcı tarafından verildi: push'un ertelenmesi ve sonra yapılması, ekip dosyalarına ekleme izni, gereksiz kod değişikliğinin geri alınması, PR'ın onaysız birleştirilmemesi. | Commit geçmişi; PR #17; test belgesi; görev dosyası Bölüm 7–8 |
| **Review** | Lint; 100 otomatik test; mutasyon denemesi; model uyumluluğu; uçtan uca ve parite testleri; benim yaptığım tarayıcı ve mobil testleri; gizlilik taraması. Bulunan YZ hataları düzeltildi ya da geri alındı. Son sorumlu: Kübra | Yukarıdaki doğrulama tablosu; `docs/quality/LISTELEME_TEST_SENARYOLARI.md` |

### İş paketleri ve D / I / R puanları (1–5)

> Puanları Kübra belirledi (8 Aralık 2026). DIR skoru = floor(0,8 × D × I × R). Skorlar taslaktır; geri bildirime göre güncellenebilir.

| Faz | İş paketi | YZ kullanıldı mı | D | I | R | DIR |
|---|---|---|---|---|---|---|
| 1 | Proje planlama ve görev tanımı (ekip çalışması) | Bireysel kayıt yok | – | – | – | – |
| 2 | Kalite kapıları, test planı ve risk kaydı (ekip belgesi) | Bireysel kayıt yok | – | – | – | – |
| 3 | İlan listeleme, arama ve detay: geliştirme | Evet | 5 | 5 | 3 | **60** |
| 4 | Entegrasyon, uçtan uca test, tarayıcı/mobil testleri ve PR | Evet | 5 | 5 | 4 | **80** |

**Faz 1–2 notu:** Bu fazlarda ekipçe planlama yapıldı ve görevler hocaya sunuldu; bireysel bir çıktı üretilmedi. YZ kullanımına ilişkin bireysel kayıt bulunmadığı için puan verilmedi. Ekip belgelerine ait YZ kullanımı ekip beyanında değerlendirilecektir.

#### Faz 3: Geliştirme (23–24 Kasım 2026), DIR 60

| Aşama | Puan | Gerekçe |
|---|---|---|
| D — Discover | **5** | YZ'ye başvurmadan önce başlangıç metnini kendim yazdım. Görevi, ekip rehberine uyma zorunluluğunu, sınırları ("başkalarının dosyalarına dokunma", "commit'ten önce sor, push yapma"), çalışma şeklini ve adımları belirledim. |
| I — Interact | **5** | Her adımı ve commit'i tek tek onayladım. Push önerisini görünür bir fayda olmadığı için reddettim. Sayfaların `App.jsx`'e kalıcı bağlanmasını ekip arkadaşımı etkilememek için erteledim; test için yapılan geçici bağlantıyı geri aldırdım. Anlamadığım kavramları sorarak ilerledim. |
| R — Review | **3** | Listeleme sayfasını tarayıcıda kendim test ettim (6 test: 5 geçti, 1 kısmen). Otomatik testleri, lint ve mutasyon denemesini YZ yaptı, ben sonuçlarını değerlendirdim. Kodu satır satır okumadım. |

#### Faz 4: Entegrasyon ve testler (8 Aralık 2026), DIR 80

| Aşama | Puan | Gerekçe |
|---|---|---|
| D — Discover | **5** | Hedefi ve sınırları ben koydum: işlerin o gün tamamlanması, ekip arkadaşlarımın dosyalarının değiştirilmemesi ("sorun varsa bildir, ben konuşurum"), commit ve push için onayımın alınması. |
| I — Interact | **5** | Ekip dosyalarına ekleme önerisini önce reddettim; eklenecek 6 satırı ve etkisini gördükten sonra kendi kararımla izin verdim. Push kararını testler bittikten sonra ben verdim. YZ'nin yanlış teşhisle yaptığı kod değişikliğini fark edip geri aldırdım. Uydurma test ilanlarının kaynağını sorguladım ve sistemin değiştirilmemesini istedim. PR'ı kendim açtım, başlığını ve açıklamasını düzelttim, inceleyicileri seçtim ve onaysız birleştirmemeye karar verdim. |
| R — Review | **4** | Arayüz testlerinin tamamını (25/25) ve mobil görünümü kendim yaptım. Beklenmedik sonuç veren bir testin nedeninin kodda değil benim test adımımda olduğunu kendim fark ettim. PR'ın içeriğini (hedef branch, çakışma durumu, açıklama) kontrol ettim. Uçtan uca testlerin, parite testinin ve ölçümlerin sonuçlarını değerlendirdim. Kodu satır satır okumadım. |
