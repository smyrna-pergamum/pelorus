<p align="center">
  <img src="docs/assets/pelorus-logo.svg" alt="PELORUS — Dijital Adli Bilişim · Olay Müdahalesi" width="420">
</p>

<p align="center">
  <b>Kurumsal Dijital Adli Bilişim ve Olay Müdahalesi platformu</b><br>
  Windows, Linux ve macOS'ta delil toplar, korur, analiz eder ve incelemeyi yönetir —<br>
  tek web platformu, bağımsız lisanslanabilen modüller.
</p>

<p align="center">
  <a href="https://smyrna-pergamum.github.io/pelorus/"><b>▶ Çevrim içi deneyin</b></a> ·
  <a href="README.md">🇬🇧 English</a> ·
  <a href="docs/tr/architecture/DESIGN.md">Tasarım</a> ·
  <a href="docs/tr/process/ROADMAP.md">Yol haritası</a>
</p>

<p align="center">
  <a href="https://github.com/smyrna-pergamum/pelorus/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/smyrna-pergamum/pelorus/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/smyrna-pergamum/pelorus/actions/workflows/pages.yml"><img alt="Demo" src="https://github.com/smyrna-pergamum/pelorus/actions/workflows/pages.yml/badge.svg"></a>
</p>

---

## ▶ Çevrim içi deneyin

**<https://smyrna-pergamum.github.io/pelorus/>** — analist web uygulamasının tamamı, sentetik bir olay üzerinde
(vaka *PEL-2026-0142*: kodlanmış PowerShell → LSASS erişimi → C2 beacon) tamamen tarayıcınızda çalışır.
Kayıt yok, arka uç yok, hiçbir veri tarayıcınızdan çıkmaz; sayfa yenilenince veriler sıfırlanır.

Deneyebilecekleriniz: üst çubuktaki **Stil** seçicisini değiştirin, *İnceleme Grafiği*'nde düğümleri sürükleyin,
*Log Analizi*'nde `level:critical lsass` yazın, *Zaman Çizelgesi*'nde **Oynat**'a basın, *YZ İnceleme*
asistanına "olayı özetle" deyin, bir vaka oluşturup ilerletin, **TR / EN** arasında geçiş yapın.

## Sekiz arayüz modu

Her çalışma alanının kendi görsel stili vardır. Tasarlandığı gibi kullanın (*Stil: alana göre*) ya da tek bir
stili tüm uygulamaya sabitleyin.

| | |
|---|---|
| **1 · SOC Komuta Merkezi** — canlı olay akışı, kritik alarmlar, uç nokta sağlığı, KPI'lar<br><img src="docs/assets/screens/soc.png" alt="SOC Komuta Merkezi" width="420"> | **2 · Dijital Adli Bilişim İstasyonu** — delil gezgini, hex / strings / ayrıştırılmış görünüm, gözetim zinciri, zaman şeridi<br><img src="docs/assets/screens/forensics.png" alt="Adli Çalışma İstasyonu" width="420"> |
| **3 · İnceleme Grafiği** — IOC ve ATT&CK içeren, sürüklenebilir süreç → dosya → ağ → kullanıcı grafiği<br><img src="docs/assets/screens/graph.png" alt="İnceleme Grafiği" width="420"> | **4 · Kurumsal Vaka Yönetimi** — vaka kaydı, yaşam döngüsü adımları, SLA, bağlı deliller (canlı API)<br><img src="docs/assets/screens/cases.png" alt="Vaka Yönetimi" width="420"> |
| **5 · Teknik Analist / Terminal** — sorgu dili, monospace log tablosu, JSON / XML / CSV<br><img src="docs/assets/screens/terminal.png" alt="Terminal" width="420"> | **6 · Sade Kurumsal Açık** — yönetim görünümü, rapor kütüphanesi, ISO 27001 / NIS2 / DORA / KVKK uyum durumu<br><img src="docs/assets/screens/light.png" alt="Raporlar ve Uyum" width="420"> |
| **7 · Zaman Çizelgesi İncelemesi** — çok şeritli yeniden kurgu, yakınlaştırma, oynatma, saldırı zinciri korelasyonu<br><img src="docs/assets/screens/timeline.png" alt="Zaman Çizelgesi" width="420"> | **8 · YZ İnceleme Çalışma Alanı** — delile atıflı yanıtlar, güven seviyesi, insan onayı adımları<br><img src="docs/assets/screens/ai.png" alt="YZ İnceleme" width="420"> |

Tasarım notları: [docs/tr/design/UI-MODES.md](docs/tr/design/UI-MODES.md)

## Bugün çalışanlar

| Alan | Durum |
|---|---|
| **Vaka yönetimi** API + arayüz — oluşturma, listeleme, yaşam döngüsü (`new → open → investigating → containment → eradication → recovery → closed`), kapatma / yeniden açma | ✅ canlı |
| **Güvenlik çekirdeği** — RBAC (9 rol), tenant yalıtımı (uygulama filtreleri + kısıtlı `pelorus_app` rolüyle PostgreSQL RLS), yalnızca eklenebilir denetim, değiştirilemez delil kayıtları | ✅ test edildi |
| **Modüler lisanslama** — 29 modüllük katalog, kuruluma bağlı Ed25519 imzalı lisanslar, saatlik yeniden kontrol, CORE'a geri düşme | ✅ test edildi |
| **Delil bütünlüğü** — akışlı SHA-256 + imzalı manifestler, kurcalama tespiti | ✅ test edildi |
| **İmzalı görev protokolü** — kanonik bayt Ed25519 zarfları, tekrar / süre / bağlama / yetenek kontrolleri | ✅ test edildi |
| **Yerel ajan** — `collect` → JSONL delil + imzalı manifest, açık anahtarla `verify` | ✅ Windows / Linux / macOS CI |
| **Velociraptor arka ucu** — süreç dışı, enjeksiyona karşı güvenli VQL, akış sırasında çıktı limiti | ✅ test edildi |
| **Web uygulaması** — 8 arayüz modu, TR / EN, koyu ve açık, duyarlı tasarım, tarayıcı içi demo | ✅ |
| Uç nokta kaydı / mTLS, delil yükleme, Sigma / YARA-X, OIDC | ⬜ [yol haritası](docs/tr/process/ROADMAP.md) |

*Vakalar* ve *Modüller* dışındaki alanlar, arka uç modülleri gelene kadar açıkça **DEMO** etiketli veri gösterir.

## Hızlı başlangıç

```bash
# Rust testleri (PostgreSQL / RLS testleri için PELORUS_TEST_DATABASE_URL=postgres://… ekleyin)
cargo test --workspace

# API (bellek içi depo, geliştirme belirteçleri) + web uygulaması
PELORUS_ENV=development PELORUS_DEV_TOKENS_FILE=infrastructure/dev/dev-tokens.json cargo run -p pelorus-api
cd apps/web && npm install && npm run dev       # http://localhost:5173 — belirteç: dev-analyst
npm run dev:demo                                # aynı arayüz, tarayıcı içi demo veri, API yok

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
apps/api-server        kontrol düzlemi API'si (modüler monolit, Rust / Axum)
apps/web               analist web uygulaması (React / TypeScript / Vite) — 8 arayüz modu
agents/pelorus-agent   yerel uç nokta ajanı (Rust)
crates/                domain · module-runtime · licensing · evidence-core · task-protocol
integrations/          harici motor adaptörleri (velociraptor, …)
modules/               modül kataloğu manifestleri (lisans birimi)
migrations/            PostgreSQL şeması (RLS, kısıtlı çalışma rolü, yalnızca eklenebilir denetim, delil)
schemas/               OpenAPI · Protobuf (ajan) · olay zarfı
infrastructure/        Docker, nginx, geliştirme verileri
docs/en · docs/tr      mimari, ADR'ler, yol haritası, süreç, tasarım (iki dilli)
```

## Dokümantasyon

| | Türkçe | English |
|---|---|---|
| Ana tasarım | [DESIGN](docs/tr/architecture/DESIGN.md) | [DESIGN](docs/en/architecture/DESIGN.md) |
| Arayüz modları ve marka | [UI-MODES](docs/tr/design/UI-MODES.md) | [UI-MODES](docs/en/design/UI-MODES.md) |
| Açık kaynak değerlendirmesi | [OSS-EVALUATION](docs/tr/architecture/OSS-EVALUATION.md) | [OSS-EVALUATION](docs/en/architecture/OSS-EVALUATION.md) |
| Teknoloji yığını | [TECH-STACK](docs/tr/architecture/TECH-STACK.md) | [TECH-STACK](docs/en/architecture/TECH-STACK.md) |
| Tehdit modeli | [THREAT-MODEL](docs/tr/architecture/THREAT-MODEL.md) | [THREAT-MODEL](docs/en/architecture/THREAT-MODEL.md) |
| Yol haritası ve iş listesi | [ROADMAP](docs/tr/process/ROADMAP.md) | [ROADMAP](docs/en/process/ROADMAP.md) |
| Geliştirme süreci | [SDLC](docs/tr/process/SDLC.md) | [SDLC](docs/en/process/SDLC.md) |
| Kararlar | [ADR'ler](docs/tr/adr) | [ADRs](docs/en/adr) |

## Lisans

Kaynağı görülebilir, tüm hakları saklıdır — bkz. [LICENSE](LICENSE). Kodu incelemek ve çevrim içi demoyu kullanmak
serbesttir; diğer her kullanım yazılı izin gerektirir. Üçüncü taraf bileşenler: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
Copyleft araçlar (ör. Velociraptor, AGPL-3.0) yalnızca ayrı ve değiştirilmemiş programlar olarak kullanılır
([ADR-005](docs/tr/adr/ADR-005-open-source-licensing.md)). *PELORUS*, marka araştırması tamamlanana kadar çalışma adıdır.
Demo verileri sentetiktir; gerçek sistem, kişi veya kurumlarla benzerlik tesadüfidir.
