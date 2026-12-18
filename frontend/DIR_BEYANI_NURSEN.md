# Emlak360 Frontend DİR/DREAD Beyanı

**Sorumlu:** Nurşen Akay
**Kapsam:** Ana sayfa, kayıt ve giriş formları, oturum durumu, profil ve şifre değiştirme arayüzleri
**Yöntem:** DREAD kriterleri `docs/AI_REHBER.md` Bölüm 9'a göre 0–10 arasında puanlanmıştır (0–3,9 Düşük, 4–6,9 Orta, 7–10 Yüksek).

## Risk değerlendirmesi

| Risk | Damage | Reproducibility | Exploitability | Affected users | Discoverability | Ortalama | Seviye |
|---|---:|---:|---:|---:|---:|---:|---|
| Form doğrulamasının hatalı veya eksik olması | 5 | 7 | 6 | 7 | 7 | 6,4 | Orta |
| Arayüzde oturum durumunun yanlış gösterilmesi | 8 | 6 | 5 | 8 | 6 | 6,6 | Orta |
| Profil/şifre bilgilerinin hatalı iletilmesi veya hata yönetimi | 8 | 5 | 5 | 6 | 5 | 5,8 | Orta |
| Mobil ekranda temel işlemlerin kullanılamaması | 6 | 7 | 3 | 8 | 8 | 6,4 | Orta |
| API hatasının kullanıcıya anlaşılmaz gösterilmesi | 5 | 7 | 3 | 7 | 8 | 6,0 | Orta |

## Mevcut azaltıcı kontroller

- Kayıt ve şifre formlarında zorunlu alan, minimum uzunluk ve şifre eşleşmesi kontrolleri uygulanır.
- Oturum bilgisi backend API'sinden alınır; korumalı isteklerde çerez gönderimi kullanılır.
- Oturumu olmayan kullanıcı profil sayfasından giriş ekranına yönlendirilir.
- Şifre değiştirme başarılı olduğunda arayüz oturumu temizler ve tekrar giriş ister.
- İstek hataları kullanıcıya anlaşılır mesajlarla gösterilir.
- Duyarlı CSS düzenleriyle mobil, tablet ve masaüstü kullanımı desteklenir.

İstemci tarafındaki kontroller güvenlik sınırı değildir; yetkilendirme ve veri doğrulaması backend tarafından da uygulanmalıdır.

## Açık doğrulamalar

- Kayıt/giriş ile profil güncelleme ve şifre değiştirme akışları gerçek backend ile uçtan uca doğrulanmalıdır.
- Kübra'nın ilan kartı ve listeleme entegrasyonu, ilgili pull request birleştirildikten sonra ortak arayüzle birlikte doğrulanmalıdır.

Ayrıntılı DREAD puanlaması ve azaltma notları için [Nurşen'in DİR/DREAD analizine](../docs/dir/nursen.md) bakınız.
