# ADR-003 — Delil bütünlüğü: içerik özeti + imzalı manifest, değiştirilemez orijinaller

* **Durum:** Kabul edildi · 2026-11-29 (`pelorus-evidence`, ajan ve şemada uygulandı)
* 🇬🇧 [English](../../en/adr/ADR-003-evidence-integrity.md)

## Bağlam
Bulgular mahkemede veya düzenleyiciler önünde sorgulanabilir. *Neyin*, *nereden*, *ne zaman*, *hangi araçla*
toplandığını ve o andan beri hiçbir şeyin değişmediğini kanıtlamamız gerekir.

## Karar
* Baytların tam hâli üzerinde **SHA-256** (akış hâlinde, 1 MiB parçalar, sabit bellek).
* **İmzalı manifest (Ed25519):** delil/tenant/vaka/uç nokta kimlikleri, artefakt, orijinal ad, algoritma,
  özet, boyut, toplanma zamanı, edinim yöntemi, toplayıcı + sürüm. İmza ≠ özet: imza üst veriyi ve kaynağını
  doğrular; özet içeriği doğrular.
* Doğrulama = imza kontrolü **ve** boyut + özet kontrolü (sabit zamanlı karşılaştırma).
* Baytlar S3 uyumlu depoda (üretimde object lock) tutulur; PostgreSQL yalnızca üst veriyi saklar.
* Delil satırları silinemez (tetikleyici); gözetim zinciri kaydı yalnızca eklenebilir; silme ancak onaylı
  ve denetlenen bir saklama (retention) iş akışıyla yapılır.
* Ajanlar delil dosyalarını `create_new` ile yazar — asla üzerine yazmaz.
* Türetilmiş/normalize veriler ayrı saklanır ve orijinal Delil Kimliğine başvurur.

## Sonuçlar
+ Baytların, boyutun veya üst verinin (ör. delili başka vakaya taşımak) kurcalanması tespit edilir — testlerle kapsanır.
− Manifest imzalama anahtarlarının saklanması ajan başına (kayıt) ve sunucu başına tanımlanmalıdır.
