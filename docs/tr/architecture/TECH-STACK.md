# Teknoloji Yığını

> 🇬🇧 English: [../../en/architecture/TECH-STACK.md](../../en/architecture/TECH-STACK.md)

Sürümler `Cargo.lock` ve `apps/web/package-lock.json` içinde sabitlenir; imaj etiketleri
`infrastructure/docker/compose.yaml` içinde sabittir ve sürümlerde özet (digest) değerlerine geçer.

| Katman | Teknoloji | Neden |
|---|---|---|
| Dil (arka uç, ajan, worker) | **Rust 2024 sürümü** (kararlı) | Düşmanca girdilerde (delil) bellek güvenliği, ajan + sunucu için tek dil, küçük statik ikili dosyalar |
| HTTP API | Axum 0.8, Tokio, tower-http | Olgun asenkron yığın; istek kimliği, zaman aşımı, gövde limiti ara katmanları |
| Veritabanı erişimi | SQLx 0.8 (çalışma zamanında denetlenen sorgular), `migrations/` içinde göçler | ORM sihri yok; SQL kod gibi incelenir |
| Ajan RPC | Tonic (gRPC) + Protobuf, rustls (mTLS) | Çift yönlü akış, yalnızca dışa doğru bağlantılar |
| Kriptografi | ed25519-dalek, sha2, rustls | Denetlenmiş saf Rust gerçeklemeleri |
| Ajan sistem verisi | sysinfo, işletim sistemi adaptörleri (ETW/EVTX/Registry, procfs/journald, Unified Log) | Platformlar arası çekirdek, her işletim sisteminde yerel derinlik |
| Ayrıştırma | `evtx`, `notatin`, `mft`, YARA-X | İzin verici lisanslı yerel Rust adli ayrıştırıcıları |
| Web uygulaması | **React 19 + TypeScript + Vite**, TanStack Query | Tarayıcı tabanlı analist çalışma ortamı (ADR-006) |
| Web stilleri | Düz CSS tasarım belirteçleri (açık/koyu); bileşen kütüphanesi kararı CT-049'da | v0.1'de çalışma zamanı CSS bağımlılığı yok |
| Web testleri | Vitest + Testing Library, Playwright (E2E, CT-057+) | Hızlı birim testleri, gerçek tarayıcı akışları |
| Kimlik | OIDC / OAuth 2.0 (varsayılan Keycloak), Authorization Code + PKCE | Müşteri kimlik sağlayıcılarıyla çalışır (Entra ID, Okta, …) |
| Üst veri deposu | RLS'li PostgreSQL 17 | Asıl kayıt sistemi, derinlemesine tenant yalıtımı |
| Olay arama | OpenSearch 2.x | Yüksek hacimli olay/tespit araması |
| Delil deposu | Herhangi bir S3 API'si (SeaweedFS birlikte gelir; Ceph RGW, AWS S3, …) | Object lock / WORM desteği |
| Mesajlaşma | NATS JetStream | Hafif, kalıcı kuyruklar ve olay yolu |
| YZ çıkarımı | Dahili model yönlendiricisi arkasında vLLM / Ollama | Yerel, özel, GPU havuzlu |
| Gözlemlenebilirlik | OpenTelemetry, tracing, Prometheus (+ işletmeci tarafında Grafana/Loki) | Uç noktadan rapora tek korelasyon kimliği |
| Paketleme | Docker (çok aşamalı, root olmayan, salt okunur), Compose → Helm/Kubernetes | Pilottan kurumsala aynı imajlar |
| CI/CD | GitHub Actions: fmt, clippy `-D warnings`, PostgreSQL dâhil testler, 3 işletim sistemli ajan matrisi, cargo-deny, npm audit | Her PR'da kalite + lisans kapıları |

## Geliştirici ön koşulları

* Rust kararlı ≥ 1.88 (`rustup`), `cargo fmt`, `cargo clippy`
* Node.js 24 LTS + npm
* Docker Desktop / Engine 24+
* İsteğe bağlı: `protoc` (Sprint 2), toplama arka ucu için Velociraptor ikili dosyası
