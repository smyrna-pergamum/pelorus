# PELORUS

**Kurumsal Dijital Adli Bilişim ve Olay Müdahalesi platformu** — Windows, Linux ve macOS'ta delil toplar,
korur, analiz eder ve incelemeyi yönetir. Tek web platformu, bağımsız lisanslanabilen modüller.

> 🇬🇧 [English README](README.md)

| | |
|---|---|
| Durum | v0.1 "Foundation" geliştiriliyor — Sprint 1 tamamlandı |
| Arka uç / ajan | Rust 2024 (Axum, Tokio, SQLx) |
| İstemci | Web uygulaması (React + TypeScript + Vite), EN/TR |
| Toplama | Yerel Rust ajanı + Velociraptor arka ucu (süreç dışı) |
| Veri | PostgreSQL (RLS) · OpenSearch · S3 uyumlu depo · NATS JetStream |

## Bugün çalışanlar

* **Vaka yönetimi** API + web arayüzü: oluşturma, listeleme, güncelleme, yaşam döngüsü geçişleri
  (`new → open → investigating → containment → eradication → recovery → closed`), kapatma.
* **Güvenlik çekirdeği:** RBAC (9 rol), tenant yalıtımı (uygulama filtreleri + PostgreSQL RLS, test edildi),
  yalnızca eklenebilir denetim kaydı (veritabanında zorunlu), standart hata zarfı, istek kimlikleri.
* **Modüler lisanslama:** açılışta doğrulanan 29 modüllük katalog (`modules/*/module.yaml`);
  hangi modüllerin etkinleşeceğine Ed25519 imzalı çevrim dışı lisanslar karar verir.
* **Delil bütünlüğü:** akışlı SHA-256 + imzalı manifestler; kurcalama tespiti.
* **İmzalı görev protokolü:** tekrar oynatma, son kullanma, bağlama ve yetenek kontrolleri olan kanonik bayt Ed25519 zarfları.
* **Yerel ajan:** `pelorus-agent collect --artifact running_processes …` → JSONL delil + imzalı manifest; `verify`.
* **Velociraptor arka ucu:** enjeksiyona karşı güvenli adaptör (istemcileri listeleme, toplama başlatma, akış durumu, sonuçlar).

## Hızlı başlangıç

```bash
# Rust testleri (PostgreSQL/RLS testlerini de çalıştırmak için PELORUS_TEST_DATABASE_URL=postgres://… ekleyin)
cargo test --workspace

# API (bellek içi depo, geliştirme belirteçleri) + web uygulaması
PELORUS_ENV=development PELORUS_DEV_TOKENS_FILE=infrastructure/dev/dev-tokens.json cargo run -p pelorus-api
cd apps/web && npm install && npm run dev          # http://localhost:5173 — belirteç: dev-analyst

# Konteynerlerde tam yığın
cp infrastructure/docker/.env.example infrastructure/docker/.env   # ardından değerleri düzenleyin
docker compose -f infrastructure/docker/compose.yaml -f infrastructure/docker/compose.dev.yaml up -d --build  # http://localhost:8081

# Ajan
cargo run -p pelorus-agent -- keygen --key agent.key
cargo run -p pelorus-agent -- collect --artifact running_processes --tenant <uuid> --case <uuid> --endpoint <uuid> --key agent.key --out .
cargo run -p pelorus-agent -- verify --manifest <dosya>.manifest.json --evidence <dosya>.jsonl --public-key agent.key.pub --key-id agent-local
```

## Depo yapısı

```
apps/api-server        kontrol düzlemi API'si (modüler monolit sunucusu)
apps/web               analist web uygulaması
agents/pelorus-agent   yerel uç nokta ajanı
crates/                domain · module-runtime · licensing · evidence-core · task-protocol
integrations/          harici motor adaptörleri (velociraptor, …)
modules/               modül kataloğu manifestleri (lisans birimi)
migrations/            PostgreSQL şeması (RLS, yalnızca eklenebilir denetim, delil)
schemas/               OpenAPI · Protobuf (ajan) · olay zarfı
infrastructure/        Docker, nginx, geliştirme verileri
docs/en · docs/tr      mimari, ADR'ler, yol haritası, süreç (iki dilli)
```

## Dokümantasyon

| | Türkçe | English |
|---|---|---|
| Ana tasarım | [DESIGN](docs/tr/architecture/DESIGN.md) | [DESIGN](docs/en/architecture/DESIGN.md) |
| Açık kaynak değerlendirmesi | [OSS-EVALUATION](docs/tr/architecture/OSS-EVALUATION.md) | [OSS-EVALUATION](docs/en/architecture/OSS-EVALUATION.md) |
| Teknoloji yığını | [TECH-STACK](docs/tr/architecture/TECH-STACK.md) | [TECH-STACK](docs/en/architecture/TECH-STACK.md) |
| Tehdit modeli | [THREAT-MODEL](docs/tr/architecture/THREAT-MODEL.md) | [THREAT-MODEL](docs/en/architecture/THREAT-MODEL.md) |
| Yol haritası ve iş listesi | [ROADMAP](docs/tr/process/ROADMAP.md) | [ROADMAP](docs/en/process/ROADMAP.md) |
| Geliştirme süreci | [SDLC](docs/tr/process/SDLC.md) | [SDLC](docs/en/process/SDLC.md) |
| Kararlar | [ADR'ler](docs/tr/adr) | [ADRs](docs/en/adr) |

## Lisans

Tescilli — bkz. [LICENSE](LICENSE). Üçüncü taraf bileşenler: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
Copyleft araçlar (ör. Velociraptor, AGPL-3.0) yalnızca ayrı ve değiştirilmemiş programlar olarak kullanılır ([ADR-005](docs/tr/adr/ADR-005-open-source-licensing.md)).
Ürün adı, marka araştırması tamamlanana kadar çalışma adıdır.
