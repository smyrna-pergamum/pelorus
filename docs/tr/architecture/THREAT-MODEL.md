# Tehdit Modeli (STRIDE, v0.1 temel)

> 🇬🇧 English: [../../en/architecture/THREAT-MODEL.md](../../en/architecture/THREAT-MODEL.md)

Bir DFIR platformu yüksek değerli bir hedeftir: delil tutar, her uç noktaya erişimi vardır ve bulguları
mahkemede kullanılabilir. Bazı uç noktaları zaten ele geçirmiş olabilecek yetenekli bir saldırgan varsayılır.

## Varlıklar

Delil baytları ve manifestler · gözetim zinciri · görev imzalama anahtarları · lisans imzalama anahtarı
(yalnızca üretici) · ajan sertifikaları · vaka verisi · denetim izi · tenant sınırları · YZ istemleri ve çıktıları.

## Güven sınırları

1. Tarayıcı ↔ API (internet / kurum ağı)
2. Uç nokta ajanı ↔ kontrol düzlemi (ele geçirilmiş olabilecek uç nokta)
3. Kontrol düzlemi ↔ worker'lar ↔ harici araçlar (düşmanca delil içeriği)
4. Tenant ↔ tenant (paylaşılan altyapı)
5. PELORUS ↔ Velociraptor sunucusu (ayrı program, API kimlik bilgileri)

## Tehditler ve önlemler

| # | STRIDE | Tehdit | Önlem | Durum |
|---|---|---|---|---|
| T1 | Kimlik sahteciliği | Sahte sunucu ajanlara görev gönderir | Ed25519 imzalı görevler; güvenilen anahtarlar kayıt sırasında gelir; mTLS | ✅ `task-protocol` testlerinde doğrulandı |
| T2 | Kurcalama | Yakalanmış görevin tekrar oynatılması / değiştirilmesi | Kanonik bayt imzası, yük özeti, son kullanma, azami ömür, nonce + görev kimliği tekrar koruması | ✅ test edildi |
| T3 | Yetki yükseltme | Görevin uzak kabuk olarak kullanılması | Komut yürütme görev türü yok; yetenek izin listesi; derin/müdahale görevleri onay kimliği ister | ✅ test edildi |
| T4 | Kurcalama | Delilin toplandıktan sonra değiştirilmesi | SHA-256 + imzalı manifest, sabit zamanlı karşılaştırma, boyut kontrolü, silmeyi engelleyen tetikleyici, yalnızca eklenebilir gözetim kaydı | ✅ test edildi (ajan + veritabanı) |
| T5 | Bilgi ifşası | A tenant'ının B tenant'ı verisini okuması | Tenant kapsamlı sorgular + sahip olmayan `pelorus_app` rolü için zorunlu RLS `FORCE`; yabancı kimliklerde 404 | ✅ PostgreSQL üzerinde test edildi |
| T6 | İnkâr | Analistin bir işlemi inkâr etmesi | Yalnızca eklenebilir denetim (tetikleyici UPDATE/DELETE/TRUNCATE engeller), değişiklikle aynı işlemde (transaction) yazılır | ✅ test edildi |
| T7 | Yetki yükseltme | Kullanıcının lisanssız / yetkisiz API çağırması | Her uçta sunucu tarafı RBAC + modül yetki kapısı | ✅ test edildi |
| T8 | Kurcalama | Müşterinin lisans sahteciliği veya başka kurulumda yeniden kullanımı | Yalnızca üreticide Ed25519 anahtarı, yapılandırılan kurulum kimliğine bağlama, geçerlilik aralığı, saatlik yeniden kontrol | ✅ test edildi |
| T9 | Enjeksiyon | İstemci/akış kimlikleri üzerinden VQL enjeksiyonu | Sıkı kimlik doğrulaması, sabit VQL, değerler `--env` ile, kabuk yok | ✅ test edildi |
| T10 | DoS / RCE | Kötü amaçlı delilin bir ayrıştırıcıyı istismar etmesi | Rust ayrıştırıcıları; copyleft/yerel araçlar yalıtılmış, kaynak limitli konteynerlerde; worker'lara ağ yok | 🟡 Sprint 4 |
| T11 | Bilgi ifşası | Özel delilin harici TI / YZ servisine gitmesi | Zenginleştirme tenant bazında isteğe bağlı; varsayılan yerel çıkarım | 🟡 v0.2 |
| T12 | Yetki yükseltme | YZ ajanının işlem yapması | Araç izin listesi; toplama talepleri onay talebine dönüşür; müdahale aracı yok | 🟡 v0.2 |
| T13 | Kimlik sahteciliği | Tarayıcı belirtecinin çalınması | OIDC + PKCE, kısa ömürlü belirteçler, aynı origin, sıkı CSP, URL'de belirteç yok | 🟡 CT-011 |
| T14 | Kurcalama | Tedarik zinciri saldırısı | Kilitli bağımlılıklar, cargo-deny, npm audit, Dependabot, SBOM + imzalı imajlar | 🟡 CT-009 |
| T15 | Yetki yükseltme | Müdahale işlemini kendi kendine onaylama | Veritabanı `CHECK (decided_by <> requested_by)` + uygulama kuralı | 🟡 şema hazır, API v0.6 |
| T16 | Bilgi ifşası | Velociraptor API kimlik bilgisinin sızması | API yapılandırması gizli dosya olarak, en az yetkili API rolü, rotasyon | 🟡 Sprint 3 |

## Kalan riskler

* Ele geçirilmiş uç noktalar kendi durumları hakkında yalan söyleyebilir — toplanan veri ana makine *hakkında* kanıt değil, ana makineden *alınmış* delildir.
* Üretici lisans imzalama anahtarı en kritik varlıktır: GA öncesinde HSM'de saklama ve çevrim dışı imzalama töreni zorunludur.
