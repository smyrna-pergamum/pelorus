# Yazılım Geliştirme Yaşam Döngüsü

> 🇬🇧 English: [../../en/process/SDLC.md](../../en/process/SDLC.md)

PELORUS'un nasıl planlandığı, geliştirildiği, incelendiği, yayımlandığı ve bakımının yapıldığı.

## 1. Planlama

* **Yol haritası → milestone → epic → issue.** Her CT öğesi, kabul kriterleriyle birlikte `Task / Görev`
  şablonundan açılan bir GitHub issue'sudur. Milestone = sürüm (v0.1, v0.2, …).
* **Sprintler:** 2 hafta. Planlama (P0 → P1 kapsamı), sprint ortası kontrolü, gözden geçirme/demo, retrospektif.
* **Mimari değişiklikler**, uygulamadan önce `docs/en/adr` **ve** `docs/tr/adr` altında bir ADR gerektirir.
* **Hazır Tanımı (Definition of Ready):** problem, kabul kriterleri, modül, öncelik ve bağımlılıklar bilinir.

## 2. Dallanma ve commit'ler

* Trunk tabanlı: `main` her zaman yayımlanabilir ve korumalıdır (PR + yeşil CI + 1 inceleme;
  `CODEOWNERS` içindeki yollar için sahip incelemesi).
* Kısa ömürlü dallar: `feat/CT-043-sigma-engine`, `fix/…`, `docs/…`.
* Conventional commits: `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`, `perf:`, `ci:`.
* Squash-merge; PR başlığı commit mesajı olur.

## 3. Mühendislik standartları

* Alan mantığı ve güvenlik kontrolleri için **önce test** (TDD). `crates/*` ve modül alan kodu için kapsama
  hedefi ≥ %80; her hata düzeltmesi önce başarısız olan bir testle başlar.
* Test piramidi: birim (crate'ler) → entegrasyon (API + PostgreSQL) → 3 işletim sisteminde ajan testleri →
  kritik akışlar için tarayıcı E2E testleri (Playwright) → bilinen artefaktlarla adli doğrulama.
* Rust: `cargo fmt`, `clippy -D warnings`, `unsafe` yok (workspace lint'i `forbid`), testler dışında `unwrap` yok.
* Değiştirilemez alan nesneleri (durum geçişleri yeni değer döndürür).
* Her sınırda girdi doğrulaması (`deny_unknown_fields` ile API DTO'ları, adaptörlerde kimlik doğrulaması).
* Depoda gizli bilgi yok; yapılandırma ortam değişkenleri ve gizli dosyalarla.
* Dosyalar küçük ve tutarlı (tipik 200–400 satır, en fazla 800).

## 4. Tamamlanma Tanımı (Definition of Done)

Bir değişiklik şu durumda tamamdır (PR şablonuyla aynı):
1. Kabul kriterleri karşılanmış ve gösterilmiştir.
2. Testler eklenmiş; CI tamamen yeşildir (Rust, PostgreSQL entegrasyonu, 3 işletim sistemli ajan, web, cargo-deny).
3. Her yeni uç için tenant yalıtımı, RBAC, yetki (entitlement) ve denetim ele alınmıştır.
4. Yeni bağımlılığın lisansı ADR-005'e uygundur; dağıtılıyorsa `THIRD-PARTY-NOTICES.md` güncellenmiştir.
5. Davranış veya mimari değiştiyse EN ve TR dokümanlar güncellenmiştir.
6. İncelenmiş ve birleştirilmiştir.

## 5. Güvenlik kapıları

| Kapı | Ne zaman |
|---|---|
| Tehdit modeli güncellemesi | Yeni güven sınırı, yeni entegrasyon, yeni veri akışı |
| `cargo deny` (lisans, güvenlik bildirimi, kaynak) + `npm audit` | Her PR |
| Dependabot güncellemeleri | Haftalık |
| Gizli bilgi taraması + push koruması | Depo ayarı |
| Güvenlik incelemesi (kod sahibi) | `crates/evidence-core`, `crates/task-protocol`, `crates/licensing`, `migrations`, `integrations` |
| Harici sızma testi | v1.0 öncesi |
| Zafiyet bildirimi | `SECURITY.md` |

## 6. Sürümleme ve yayım

* Ürün sürümleri için anlamsal sürümleme (SemVer); modüller uyumluluk aralığıyla kendi manifest sürümlerini taşır.
* Yayım adımları: dondurma → `release/v0.x` dalı → tam test matrisi → SBOM + imzalı imajlar + imzalı ajan
  ikili dosyaları → sürüm notları (EN/TR) → `v0.x.y` etiketi.
* Ajan güncellemeleri imzalıdır ve geri almayı destekler.
* Veritabanı göçleri yalnızca ileri yönlüdür, mümkünse eklemelidir; yıkıcı değişiklikler iki adımlı göç ve ADR gerektirir.

## 7. Ortamlar

| Ortam | Amaç | Veri |
|---|---|---|
| local | Geliştirici makinesi, Compose veya `cargo run` + Vite | Yalnızca sentetik |
| ci | Otomatik testler | Yalnızca sentetik |
| pilot | Müşteri pilotu, tek sunucu | Müşteri verisi — üretim kontrolleri geçerli |
| production | Müşteri kurulumu (kurum içi / özel bulut) | Müşteri verisi |

Gerçek delil veya müşteri verisi asla local/CI ortamlarına veya issue'lara girmez.
