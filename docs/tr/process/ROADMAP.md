# Yol Haritası ve Sürüm Planı

> 🇬🇧 English: [../../en/process/ROADMAP.md](../../en/process/ROADMAP.md) · Süreç: [SDLC.md](SDLC.md)

İki haftalık sprintler. Her sürüm bir GitHub **milestone**'udur; her CT öğesi bir GitHub **issue**'sudur
(etiketler `epic:*`, `module:*`, `priority:P0..P2`). Aşağıdaki durumlar deponun mevcut hâlini yansıtır.

Açıklama: ✅ tamamlandı · 🟡 devam ediyor / kısmi · ⬜ planlandı

## 1. Sürüm hattı

| Sürüm | Tema | Ana içerik | Hedef |
|---|---|---|---|
| **v0.1 Foundation** | Çekirdek platform + toplama MVP | Vaka/uç nokta/delil çekirdeği, Velociraptor arka ucu, yerel ajan temelleri, Sigma/YARA, EVTX, süreç ağacı, temel zaman çizelgesi, web uygulaması | Sprint 1–6 (≈ 12 hafta) |
| v0.2 Bellek ve YZ | Daha derin inceleme | Bellek adli bilişimi (Volatility 3 worker), YZ inceleme L0/L1, OIDC sıkılaştırma | +8 hafta |
| v0.3 Ağ ve Zaman Çizelgesi | Hattı görmek | Zeek/Suricata worker'ları, PCAP, gelişmiş zaman çizelgesi (Plaso) | +8 hafta |
| v0.4 Korelasyon ve İstihbarat | Noktaları birleştirmek | Korelasyon motoru, MITRE ATT&CK eşleme, OpenCTI/MISP | +8 hafta |
| v0.5 Ölçek | Büyümek | Dağıtık worker'lar, Kubernetes/Helm, GPU çıkarım havuzu | +8 hafta |
| v0.6 Müdahale | Güvenle harekete geçmek | Müdahale ve onay akışları, dört göz, Velociraptor üzerinden yürütülen işlemler | +8 hafta |
| v0.7 Kurumsal | Ölçekte işletmek | Çok kiracılı yönetim, yüksek erişilebilirlik, gelişmiş denetim, uyum paketleri | +8 hafta |
| **v1.0 GA** | Üretime hazır tam DFIR | Sıkılaştırma, sızma testi, lisans/hukuk incelemesi, imzalı sürümler | v0.7 sonrası |

## 2. v0.1 sprint planı

| Sprint | Hedef | Çıkış kriteri |
|---|---|---|
| **S1 Temel** | Depo, workspace, çekirdek crate'ler, API + veritabanı, web uygulaması, CI | ✅ tarayıcıda uçtan uca vaka CRUD; CI yeşil |
| S2 Uç nokta temeli | Ajan kaydı, mTLS taşıma, heartbeat, kuyruk; uç nokta envanteri API'si; Velociraptor istemci eşitleme | 3 işletim sisteminde ajanlar kaydolur ve heartbeat gönderir; Velociraptor istemcileri listelenir |
| S3 Toplama | Toplama profilleri, imzalı görev oluşturma + onay, Velociraptor akışları, yerel toplayıcılar | Temel triyaj her iki arka uçla 3 işletim sisteminden toplanır |
| S4 Delil ve analiz | Devam ettirilebilir yükleme, S3 adaptörü, doğrulama, gözetim zinciri; normalize şema; EVTX ayrıştırıcı | Delil uçtan uca doğrulanır; EVTX normalize edilir |
| S5 Tespit ve zaman çizelgesi | Sigma + YARA-X motorları, Hayabusa adaptörü, tespit deposu, süreç ağacı, temel zaman çizelgesi | Köken bilgili tespitler; arayüzde süreç ağacı |
| S6 Sıkılaştırma ve sürüm | 3 işletim sisteminde entegrasyon testleri, kurcalama/yalıtım/çevrim dışı testleri, paketleme, SBOM, hukuki inceleme | Tüm v0.1 kabul kriterleri karşılanır |

## 3. v0.1 iş listesi (epic → CT öğeleri)

### EPIC-01 Depo ve altyapı
| ID | Öğe | Öncelik | Durum |
|---|---|---|---|
| CT-001 | Rust workspace (2024 sürümü, lint'ler, fmt/clippy yapılandırması) | P0 | ✅ |
| CT-002 | **Web uygulaması** iskeleti (React + TS + Vite, EN/TR) — *Tauri'nin yerine* | P0 | ✅ |
| CT-003 | Docker Compose geliştirme/pilot yığını | P0 | ✅ |
| CT-004 | PostgreSQL göçleri (çekirdek + DFIR temeli, RLS, yalnızca eklenebilir) | P0 | ✅ |
| CT-005 | NATS JetStream entegrasyonu + transactional outbox | P0 | ⬜ |
| CT-006 | CI hattı: fmt, clippy, testler (+PostgreSQL), 3 işletim sistemli ajan matrisi, cargo-deny, npm audit | P0 | ✅ |
| CT-007 | OpenTelemetry izleme + metrikler, korelasyon kimliği aktarımı | P1 | 🟡 istek kimliği hazır |
| CT-008 | Geliştirme/üretim yapılandırma ayrımı (yalnızca ortam değişkeni, üretim korumaları) | P0 | ✅ |
| CT-009 | Konteyner imajı imzalama + SBOM (cosign, syft) | P1 | ⬜ |
| CT-071 | Bakımsız `chrono` yerine `jiff` veya `time` (RUSTSEC-2026-0543) | P1 | ⬜ |

### EPIC-02 Çekirdek arka uç
| ID | Öğe | Öncelik | Durum |
|---|---|---|---|
| CT-010 | Axum API sunucusu, standart hata zarfı, istek kimliği, limitler, zaman aşımları | P0 | ✅ |
| CT-011 | OIDC kimlik doğrulama (varsayılan Keycloak, tarayıcıda PKCE) | P0 | ⬜ (geliştirme belirteçleri hazır) |
| CT-012 | RBAC (9 rol, varsayılan ret) | P0 | ✅ |
| CT-013 | Tenant yönetimi API'si | P0 | 🟡 tenant bağlamı + RLS hazır |
| CT-014 | Vaka CRUD + yaşam döngüsü | P0 | ✅ |
| CT-015 | Uç nokta kayıt API'si | P0 | ⬜ |
| CT-016 | Denetim kaydı (yalnızca eklenebilir, aynı işlemde) | P0 | ✅ |
| CT-017 | OpenAPI 3.1 sözleşmesi + üretilmiş TS istemcisi | P1 | 🟡 sözleşme yazıldı |
| CT-065 | Modül çalışma zamanı + katalog + lisansa dayalı etkinleştirme | P0 | ✅ |
| CT-066 | İmzalı çevrim dışı lisanslar + yetki kapısı | P0 | ✅ |

### EPIC-03 Rust ajanı
| ID | Öğe | Öncelik | Durum |
|---|---|---|---|
| CT-018 | Ortak ajan çekirdeği + işletim sistemi adaptör düzeni | P0 | 🟡 |
| CT-019 | mTLS taşıma (tonic + rustls) | P0 | ⬜ |
| CT-020 | Kayıt akışı (belirteç + CSR) | P0 | ⬜ |
| CT-021 | İmzalı görev doğrulama | P0 | ✅ (`task-protocol`) |
| CT-022 | Heartbeat | P0 | ⬜ |
| CT-023 | Yerel görev kuyruğu + kalıcı tekrar koruması | P0 | ⬜ |
| CT-024 | İmzalı güncelleme doğrulama + geri alma | P1 | ⬜ |

### EPIC-04 Artefakt toplama
| ID | Öğe | Öncelik | Durum |
|---|---|---|---|
| CT-025/26/27 | Süreç toplayıcı Windows / Linux / macOS | P0 | 🟡 platformlar arası toplayıcı hazır; işletim sistemine özgü derinlik bekliyor |
| CT-028 | Ağ bağlantısı toplayıcı | P0 | ⬜ |
| CT-029 | Oturum açmış kullanıcılar toplayıcı | P0 | ⬜ |
| CT-030 | Servis envanteri | P1 | ⬜ |
| CT-031 | Başlangıç / kalıcılık envanteri | P1 | ⬜ |
| CT-032 | Toplama profilleri (sürümlü, limitli) | P0 | ⬜ |
| CT-033 | Toplama kaynak limitleri | P0 | ⬜ |
| CT-067 | **Velociraptor arka uç adaptörü** (istemciler, akışlar, sonuçlar; enjeksiyona karşı güvenli) | P0 | ✅ |
| CT-068 | Velociraptor istemcisi ↔ uç nokta envanteri eşitleme | P0 | ⬜ |
| CT-069 | Sunucu bazında Velociraptor artefakt eşleme doğrulaması | P1 | ⬜ |

### EPIC-05 Delil yönetimi
| ID | Öğe | Öncelik | Durum |
|---|---|---|---|
| CT-034 | Delil manifesti | P0 | ✅ |
| CT-035 | Akışlı SHA-256 | P0 | ✅ |
| CT-036 | Devam ettirilebilir delil yükleme (tus) | P0 | ⬜ |
| CT-037 | S3 depolama adaptörü (object lock) | P0 | ⬜ |
| CT-038 | Delil doğrulama API'si | P0 | 🟡 kütüphane hazır |
| CT-039 | Gözetim zinciri | P0 | 🟡 şema hazır |
| CT-040 | Delil erişim denetimi | P0 | ⬜ |

### EPIC-06 Analiz motoru
| ID | Öğe | Öncelik | Durum |
|---|---|---|---|
| CT-041 | Normalize delil/olay şeması | P0 | ⬜ |
| CT-042 | JSONL ayrıştırıcı (Velociraptor + ajan çıktısı) | P0 | ⬜ |
| CT-043 | Sigma entegrasyonu (yerel değerlendirici) | P0 | ⬜ |
| CT-044 | YARA-X entegrasyonu | P0 | ⬜ |
| CT-045 | Hayabusa adaptörü (harici) | P1 | ⬜ |
| CT-046 | Tespit sonucu deposu (OpenSearch) | P0 | ⬜ |
| CT-047 | Süreç ağacı | P0 | ⬜ |
| CT-048 | Temel zaman çizelgesi | P0 | ⬜ |

### EPIC-07 Web uygulaması
| ID | Öğe | Öncelik | Durum |
|---|---|---|---|
| CT-049 | Pano + tasarım sistemi kararı | P1 | ⬜ |
| CT-050 | Vaka yönetimi arayüzü | P0 | 🟡 kayıt, SLA, yaşam döngüsü, kapatma/yeniden açma hazır |
| CT-051 | Uç nokta envanteri arayüzü | P0 | ⬜ |
| CT-052 | Canlı toplama durumu (SSE) | P1 | ⬜ |
| CT-053 | Delil gezgini | P0 | ⬜ |
| CT-054 | Tespit gezgini | P0 | ⬜ |
| CT-055 | Zaman çizelgesi görünümü | P0 | ⬜ |
| CT-056 | Denetim arayüzü | P1 | ⬜ |
| CT-070 | Modül / lisans görünümü | P1 | ✅ |
| CT-072 | Sekiz arayüz modu, marka amblemi ve ikon seti, TR/EN | P1 | ✅ |
| CT-073 | Ayarlar menüsü (stil, yoğunluk, dil, hesap, hakkında) | P1 | ✅ |
| CT-074 | GitHub Pages üzerinde herkese açık tarayıcı içi demo ("Çevrim içi deneyin") | P1 | ✅ |

### EPIC-08 Test ve sürüm
| ID | Öğe | Öncelik | Durum |
|---|---|---|---|
| CT-057/58/59 | Windows / Linux / macOS entegrasyon testleri | P0 | 🟡 CI matrisi hazır |
| CT-060 | Delil kurcalama testleri | P0 | ✅ |
| CT-061 | Görev imzası testleri | P0 | ✅ |
| CT-062 | Tenant yalıtım testleri (uygulama + RLS) | P0 | ✅ |
| CT-063 | Çevrim dışı ajan testleri | P0 | ⬜ |
| CT-064 | v0.1 sürüm paketleme + lisans/hukuk incelemesi | P0 | ⬜ |

## 4. v0.1 kabul kriterleri

1. Ajan kaydı Windows, Linux ve macOS'ta (yerel ajan) çalışır; Velociraptor istemcileri listelenir.
2. Üç işletim sisteminde, her iki arka uçla süreç, kullanıcı ve ağ toplaması yapılır.
3. Ajan bağlantısı koptuğunda görev ve yükleme durumu korunur.
4. Her görev imza ve politika doğrulamasından geçer.
5. Delil SHA-256 + imzalı manifestle doğrulanır.
6. Bir vaka birden fazla uç nokta içerebilir.
7. Sigma ve YARA analizleri çalışır.
8. Hayabusa adaptörü EVTX dosyalarında sonuç üretir.
9. Analist web uygulamasında süreç ağacını ve temel zaman çizelgesini görür.
10. Denetim kayıtları kullanıcı, işlem ve zaman bilgisi içerir.
11. Tenant'lar birbirlerinin verilerine erişemez.
12. Onaysız müdahale işlemi gerçekleştirilemez.
