# PELORUS — Ana Tasarım Belgesi

> **Durum:** Temel sürüm v1.0 · **Hedef sürüm:** v0.1 "Foundation" · **Sahip:** Mimari
> 🇬🇧 English: [../../en/architecture/DESIGN.md](../../en/architecture/DESIGN.md)

PELORUS, kurumsal bir **Dijital Adli Bilişim ve Olay Müdahalesi (DFIR)** web platformudur. Windows,
Linux ve macOS uç noktalarından dijital delil toplar, korur, analiz eder, ilişkilendirir ve
incelemeyi yönetir — tek ürün, bağımsız lisanslanabilen modüller hâlinde satılır.

*Pelorus*: denizcilikte kerteriz almak için kullanılan seyir aleti. Platform, olay müdahale
ekiplerine bir olayın içinde yönlerini buldurur.

---

## 1. Kesinleşmiş kararlar

| Konu | Karar | Kayıt |
|---|---|---|
| Ürün yapısı | Tek platform, bağımsız lisanslanabilen modüller | §3, ADR-001 |
| Mimari | Modüler monolit + eklenti/adaptörler + bağımsız dağıtılabilen worker'lar | ADR-001 |
| İstemci | **Web uygulaması** (React + TypeScript), API ile aynı origin | ADR-006 |
| Arka uç | Rust (Axum, Tokio, SQLx) | TECH-STACK |
| Uç nokta toplama | Yerel Rust ajanı **ve** Velociraptor arka ucu (değiştirilmemiş, ayrı süreç) | ADR-002, ADR-004 |
| Delil bütünlüğü | SHA-256 içerik özeti + Ed25519 imzalı manifest, değiştirilemez orijinaller | ADR-003 |
| Açık kaynak | İzin verici lisanslı kod kütüphane olarak; copyleft yalnızca süreç sınırının ötesinde | ADR-005, OSS-EVALUATION |
| Dağıtım | Hibrit / kurum içi / özel bulut; Docker Compose → Kubernetes | §12 |
| Yapay zekâ | Yerel / özel çıkarım, denetimli (insan onayı) | §9 |
| Hedef pazar | KOBİ → orta ölçek → büyük kurum | §3 |

## 2. Mimari ilkeler

1. **Önce delil.** Orijinaller asla değiştirilmez; türetilen her kayıt bir Delil Kimliğine (Evidence ID) bağlanır.
2. **Sıfır güven uç noktalar.** Yalnızca dışa doğru mTLS; ajan yalnızca imzalı ve politikaca izinli görevleri kabul eder. Uzak kabuk (remote shell) yoktur.
3. **Sözleşmeyle modülerlik.** Modüller birbirinin tablolarına değil; açık komutlara, sorgulara ve sürümlü olaylara erişir.
4. **Değiştirilebilir motorlar.** Her analiz aracı bir adaptörün arkasındadır; Hayabusa yerine Chainsaw kullanmak alan (domain) koduna dokunmaz.
5. **Denetimli otomasyon.** Yapay zekâ ve otomasyon öneri sunar; uç noktayı değiştiren her işlemi insan onaylar.
6. **Varsayılan tenant yalıtımı.** Uygulama filtreleri **ve** PostgreSQL Satır Düzeyi Güvenlik (RLS).
7. **Lisans açısından temiz yeniden kullanım.** Açık kaynakla emek tasarrufu; copyleft koşulları kapalı çekirdeğe ulaşmaz.
8. **Tekrarlanabilir analiz.** Her sonuçla birlikte araç adı, sürümü, parametreleri ve ham çıktısı saklanır.

## 3. Ürün: tek platform, satılabilir modüller

Platform her zaman aynı ikili dosya kümesidir. Müşteriden müşteriye değişen; **imzalı lisans**
(yetkiler + limitler), **dağıtım topolojisi** ve **etkin entegrasyonlardır**.

| Sürüm | Modüller (özet) |
|---|---|
| **CORE** | Kimlik, Tenant, Lisans, Denetim, Vaka, Uç Nokta, Politika, Bildirim, Temel Toplama, Temel Delil, Temel Raporlama |
| **PROFESSIONAL** | CORE + Analiz, Windows/Linux Adli Bilişim, Tespit, Zaman Çizelgesi, Tehdit Avcılığı, MITRE ATT&CK |
| **ENTERPRISE** | PROFESSIONAL + Bellek, Disk, Zararlı Yazılım, Ağ Adli Bilişimi, Tehdit İstihbaratı, Korelasyon, YZ İnceleme, Müdahale ve Onay, Uyum, Dağıtık Worker'lar |
| **CUSTOM** | Lisanslanan herhangi bir alt küme, çevrim dışı/izole kurulum, özel entegrasyonlar |

Katalog koddur: her modül [`modules/<id>/module.yaml`](../../../modules) içinde grubunu,
bağımlılıklarını, yetki anahtarını, sürümlerini, kaynak ihtiyaçlarını, yeteneklerini ve
entegrasyonlarını bildirir. `pelorus-module-runtime` kataloğu açılışta doğrular:

* bilinmeyen bağımlılık → açılmayı reddeder;
* döngüsel bağımlılık → açılmayı reddeder;
* **katman kuralı**: bir modül yalnızca aynı veya daha alt gruba bağımlı olabilir (`core < dfir < intelligence < enterprise`);
* etkinleştirme lisansa göre, topolojik sırayla yapılır: bağımlılığı lisanslı olmayan modül atlanır — platform yine de açılır.

Lisans kuralları (`pelorus-licensing` içinde uygulandı):

* Çevrim dışı lisanslar **üretici tarafından Ed25519 ile imzalanır**; kurulumlarda yalnızca açık anahtar bulunur (`key_id` ile anahtar rotasyonu).
* Lisans **kuruluma** bağlıdır (`PELORUS_INSTALLATION_ID`, her dağıtımda yapılandırılır — asla lisansın içinden alınmaz); geçerlilik aralığı ve ek süresi (grace period) vardır.
* Lisans saatte bir yeniden değerlendirilir; her sorun (sahte, başka kurulum, süresi dolmuş) platformu durdurmak yerine CORE sürümüne düşürür.
* Yetkiler **her korumalı uçta sunucu tarafında** denetlenir (`AppState::require_module`) — gizlenmiş bir düğme yetkilendirme değildir.
* Lisans süresinin dolması veri sildirmez. Delil, vaka, denetim kaydı ve raporlar okunabilir kalır.

## 4. Mantıksal mimari

```
            Web uygulaması (React/TS)   ·   API istemcileri / SOAR
                              │  HTTPS (aynı origin, OIDC)
┌─────────────────────────────▼──────────────────────────────────────┐
│ KONTROL DÜZLEMİ — pelorus-api (modüler monolit, Rust/Axum)         │
│  kimlik · tenant · lisans · denetim · vaka · uç nokta · politika   │
│  toplama · delil · tespit · zaman çizelgesi · müdahale · …         │
│  Modül kaydı ─ yetki kapısı ─ RBAC ─ tenant bağlamı                │
└──────┬──────────────────────┬───────────────────────┬──────────────┘
       │ SQL (RLS)            │ outbox → NATS JetStream│ S3 API
  PostgreSQL            ┌─────▼────────────────────────┐ Nesne deposu
  (üst veri, denetim)   │ VERİ DÜZLEMİ — durumsuz worker│ (delil baytları)
  OpenSearch (olaylar)  │ ayrıştırma · tespit · zaman   │
                        │ bellek · disk · ağ · YZ       │
                        │ raporlama · zenginleştirme    │
                        └─────┬────────────────────────┘
                              │ adaptörler (süreç / konteyner sınırı)
          Velociraptor · Hayabusa · Chainsaw · Volatility 3 · Plaso · Zeek · Suricata · MISP · OpenCTI
                              ▲
     ┌────────────────────────┴───────────────────────────┐
     │ UÇ NOKTALAR: pelorus-agent (Rust) │ Velociraptor istemcisi │
     │ Windows · Linux · macOS — yalnızca dışa doğru mTLS          │
     └──────────────────────────────────────────────────────────────┘
```

**Kontrol düzlemi** worker'lar çalışmasa da hizmet verir: vakalar, delil üst verisi ve denetim kayıtları erişilebilir kalır.
**Veri düzlemi** worker'ları durumsuzdur; kalıcı tüm durum PostgreSQL / nesne deposu / OpenSearch'tedir.

### 4.1 Modül iç yapısı

Her modül aynı düzeni izler (şimdilik kod incelemesiyle, ileride `cargo xtask check-modules` ile zorunlu):

```
modules/<id>/
  module.yaml        manifest (katalog + lisans)
  domain/            varlıklar, değer nesneleri, değişmezler (G/Ç yok)
  application/       komutlar, sorgular, kullanım senaryoları, yetkilendirme
  infrastructure/    depolar (repository), mesaj yolu, adaptörler
  api/               HTTP uçları / açık Rust arayüzü
  tests/
```

v0.1'de vaka ve denetim modülleri `apps/api-server` ve `crates/domain` içinde yaşar; ikinci bir tüketici
ortaya çıktığında (Sprint 2) `modules/case-management` ve `modules/audit` crate'lerine ayrılır.

### 4.2 İletişim

| Yol | Protokol |
|---|---|
| Tarayıcı ↔ API | HTTPS, REST + JSON, OpenAPI 3.1 (`schemas/openapi`) · canlı durum için SSE |
| Ajan kaydı (enrollment) | HTTPS, tek kullanımlık belirteç + CSR |
| Ajan kontrolü | HTTP/2 + mTLS üzerinden gRPC çift yönlü akış (`schemas/protobuf/agent/v1`) |
| Görev iletimi | Protobuf zarfı, kanonik baytlar üzerinde Ed25519 imzası |
| Delil yükleme | Kaldığı yerden devam eden HTTPS (tus uyumlu), ardından özet doğrulaması |
| Modül ↔ modül | Süreç içi arayüzler; **transactional outbox** ile NATS JetStream üzerinde sürümlü olaylar |
| Kontrol düzlemi ↔ Velociraptor | Süreç sınırı ötesinden Velociraptor API istemcisi (mTLS) |

Olaylar `schemas/events/envelope.v1.schema.json` zarfını kullanır; tüketiciler `event_id` üzerinden idempotenttir.

## 5. Modül kataloğu

| Grup | Modül | Sorumluluk (özet) | Yeniden kullanılan açık kaynak |
|---|---|---|---|
| core | identity_access | OIDC/OAuth2 girişi, IdP üzerinden MFA, roller, API kimlikleri | Keycloak (Apache-2.0) |
| core | tenant_management | Tenant'lar, kotalar, tenant politikaları | — |
| core | licensing | İmzalı lisanslar, yetkiler, limitler | — |
| core | audit | Yalnızca eklenebilir denetim, doğrulanabilir dışa aktarım | — |
| core | case_management | Olay yaşam döngüsü, atama, notlar | (TheHive API ile, isteğe bağlı) |
| core | endpoint_management | Kayıt, envanter, sağlık, sertifikalar, gruplar | osquery (Apache-2.0) |
| core | policy_management | Sürümlü toplama / onay / saklama politikaları | — |
| core | notifications | E-posta, uygulama içi, webhook | — |
| dfir | collection | Profiller (temel/genişletilmiş/derin/özel), zamanlama, imzalı görevler | **Velociraptor** (arka uç), osquery |
| dfir | evidence_management | Kayıt, özetleme, imzalı manifest, gözetim zinciri, saklama | — |
| dfir | analysis | Biçim tanıma, ayrıştırma, normalizasyon | `evtx`, `notatin`, `mft` crate'leri |
| dfir | windows / linux / macos_forensics | İşletim sistemi artefakt ayrıştırıcıları | `evtx`, `notatin`, `mft`, Hayabusa*, Chainsaw* |
| dfir | memory_forensics | İmaj doğrulama, süreç/modül/enjeksiyon analizi | Volatility 3*, MemProcFS* |
| dfir | disk_forensics | İmaj alımı, dosya sistemi zaman çizelgesi, carving | The Sleuth Kit* |
| dfir | malware_analysis | Statik analiz, YARA, yetenek tespiti | **YARA-X** (BSD-3), capa (Apache-2.0) |
| dfir | network_forensics | PCAP, akışlar, DNS/HTTP/TLS üst verisi, IDS | Zeek (BSD-3), Suricata* |
| dfir | reporting | Yönetici / teknik / adli / gözetim zinciri raporları | — |
| intelligence | detection | Sigma, YARA, IOC, davranış kuralları; önem derecesi ≠ güven | Sigma kuralları (DRL-1.1), YARA-X |
| intelligence | timeline | Normalize UTC + orijinal zaman damgası, süper zaman çizelgesi | Plaso (Apache-2.0), Timesketch (isteğe bağlı) |
| intelligence | correlation | Süreç ağaçları, uç noktalar arası zincirler, köken izi | — |
| intelligence | threat_intelligence | IOC alımı ve zenginleştirme (dışa veri çıkışı isteğe bağlı) | OpenCTI (API), MISP* (API) |
| intelligence | threat_hunting | Kayıtlı avlar, kampanyalar, filo sorguları | Velociraptor VQL, osquery SQL |
| intelligence | mitre_attack | Teknik eşleme, kapsama analizi | ATT&CK verisi (kullanım koşulları) |
| intelligence | ai_investigation | Delile dayalı özet ve öneriler | vLLM (Apache-2.0), Ollama (MIT) |
| enterprise | response | İzolasyon/sonlandırma/karantina **talepleri**, dört göz onayı | Velociraptor (yürütme, ileride) |
| enterprise | compliance | ISO 27001 / NIS2 / DORA / KVKK-GDPR kanıt paketleri | — |
| enterprise | distributed_workers | Worker havuzları, GPU yönlendirme, çoklu lokasyon | NATS |

\* copyleft veya özel lisans → **yalnızca harici süreç/konteyner**; asla bağlanmaz (link) veya değiştirilmez (ADR-005).

## 6. Uç nokta toplama

İki birbirinin yerine geçebilen arka uç, Toplama Motoru'nun `CollectionBackend` sözleşmesini uygular:

1. **Velociraptor arka ucu (ilk hazır olan, ADR-004).** PELORUS değiştirilmemiş bir Velociraptor
   sunucusunu API istemcisi üzerinden yönetir: istemcileri listeler, artefakt toplamaları planlar, akış
   (flow) durumunu izler, sonuçları çeker. PELORUS artefakt sözlüğü (`running_processes`,
   `network_connections`, …) Velociraptor artefaktlarına (`Windows.System.Pslist`, …)
   `integrations/velociraptor` içinde eşlenir. VQL metni sabittir; değerler doğrulanır ve sorgu ortam
   değişkeni olarak geçirilir (enjeksiyon yok).
2. **Yerel `pelorus-agent` (Rust).** Ortak çekirdek, işletim sistemi adaptörleri, imzalı görevler, yerel
   kuyruk (spool), imzalı güncellemeler. v0.1: toplayıcılar + delil paketleme + görev doğrulama; kayıt/mTLS/kuyruk Sprint 2'de.

Toplama seviyeleri: **temel** (süreçler, kullanıcılar, ağ) → **genişletilmiş** (servisler, zamanlanmış
görevler, autorun, olay günlükleri, kayıt defteri) → **derin** (bellek, disk, tam dosya sistemi; ayrı onay
gerekir) → **özel**. Her profil sürümlüdür ve kaynak limitleri (süre, bayt, paralellik) taşır.

### 6.1 İmzalı görevler (ADR-002)

Ajan sırasıyla şunları doğrular: güvenilen anahtar → yük (payload) özeti → kanonik baytlar üzerinde imza →
uç nokta ve tenant bağlaması → zaman aralığı ve azami ömür → yerel yetenek izin listesi → derin/müdahale
görevleri için onay kimliği → tekrar oynatma (görev kimliği + nonce). `crates/task-protocol` içinde uygulandı ve test edildi.

## 7. Delil yönetimi (ADR-003)

* Delil baytları → S3 uyumlu nesne deposu (üretimde write-once / object lock politikası).
* Üst veri → PostgreSQL `evidence` tablosu; **silme bir tetikleyiciyle engellenir**; gözetim zinciri kaydı yalnızca eklenebilir.
* Her öğenin **imzalı manifesti** vardır: delil/tenant/vaka/uç nokta kimlikleri, artefakt, orijinal ad,
  SHA-256, boyut, toplanma zamanı, edinim yöntemi, toplayıcı + sürüm.
* İki ayrı kontrol: **imza** manifesti kimin ürettiğini kanıtlar; **özet** baytları kanıtlar.
* Türetilmiş/normalize veriler ayrı saklanır ve daima orijinal Delil Kimliğine başvurur.

## 8. Analiz, tespit, zaman çizelgesi, korelasyon

* **Adaptör sözleşmesi** (`AnalysisPlugin`): `validate(input)` → `execute(input, ctx)` → durum, araç +
  ayrıştırıcı sürümleri, ham çıktı konumu, normalize kayıtlar, tespitler, uyarılar ve süreyi içeren çıktı.
* Ham araç çıktısı türetilmiş delil olarak korunur; aracın hata vermesi orijinali asla geçersiz kılmaz.
* **Tespit modeli:** `rule_id`, köken (sağlayıcı + kural sürümü), birbirinden ayrı `severity` (önem) **ve**
  `confidence` (güven, 0–1), varlık kimlikleri, delil kimlikleri, ATT&CK teknikleri, durum.
* **Zaman çizelgesi:** orijinal zaman damgası + kaynak saat dilimi, normalize UTC değerinin yanında korunur.
* **Korelasyon:** süreç→üst süreç, süreç→dosya, süreç→ağ, kullanıcı→oturum, ana makine→uzak bağlantı,
  dosya→özet→IOC; her kenar kaynak kayıtlarına başvurur. v0.x'te PostgreSQL + OpenSearch; graf veritabanı yalnızca ölçülmüş ihtiyaçla.

## 9. Yapay zekâ destekli inceleme (denetimli)

* Uzmanlaşmış iş akışlarına sahip tek bir orkestratör; modeller yerelde (vLLM / Ollama) çalışır ve göreve göre yönlendirilir.
* Model **yalnızca arka uç araçlarını** çağırır: `get_case_context`, `search_events`, `get_process_tree`,
  `get_detection_details`, `get_evidence_metadata`, `query_timeline`, `lookup_ioc`,
  `request_additional_collection` (yalnızca onay talebi oluşturur), `create_investigation_note`, `generate_report`.
* SQL, kabuk, uç nokta komutu, delil silme veya kısıtsız ağ erişimi yoktur.
* Otonomi seviyeleri: L0 salt okunur analiz · L1 öneriler + onay gerektiren toplama talepleri ·
  L2 ayrı yetkilendirme gerektiren müdahale önerileri · L3 otomatik müdahale — kapsam dışı.
* Her yanıt delil kimliklerine atıf yapar; istemler (prompt) sürümlenir; YZ etkileşimleri denetlenir;
  değerlendirme veri setleri yanlış pozitifleri ve dayanaksız iddiaları ölçer.

## 10. Güvenlik mimarisi (özet — bkz. THREAT-MODEL)

| Alan | Kontrol |
|---|---|
| Ajan kimliği | Uç nokta başına sertifika, mTLS, iptal |
| Görev bütünlüğü | Ed25519 imzası, tekrar oynatma koruması, yetenek izin listesi |
| Delil bütünlüğü | SHA-256 + imzalı manifest, değiştirilemez orijinaller, gözetim zinciri |
| Kimlik doğrulama | OIDC (tarayıcıda Authorization Code + PKCE), MFA kimlik sağlayıcıda |
| Yetkilendirme | RBAC (9 rol) + modül yetkileri + politika, varsayılan ret |
| Tenant yalıtımı | Tenant kapsamlı sorgular + PostgreSQL RLS (`FORCE`); API kısıtlı `pelorus_app` rolüyle çalışır (süper kullanıcı değil, `NOBYPASSRLS`, DDL yok) — test edildi |
| Denetim | Yalnızca eklenebilir (tetikleyiciyle zorunlu), imzalı dışa aktarılabilir |
| Web | Aynı origin, sıkı CSP, URL'de belirteç yok, üçüncü taraf betik yok |
| Tedarik zinciri | Kilitli bağımlılıklar, `cargo deny`, `npm audit`, SBOM + imzalı imajlar (CT-009) |
| Müdahale | Dört göz onayı (veritabanı `CHECK`), onaysız uç nokta değişikliği yok |

## 11. Veri mimarisi

PostgreSQL üst veriyi tutar ve asıl kayıt sistemidir; tablolar modüllere aittir (bkz. `migrations/`).
OpenSearch yüksek hacimli olayları ve tespitleri tenant ve zamana göre bölümlenmiş olarak tutar.
Nesne deposu delil baytlarını ve raporları tutar. Zaman çizelgesi/olay tabloları hacim gerektirdiğinde zamana göre bölümlenir.

## 12. Dağıtım

| Aşama | Topoloji |
|---|---|
| 1. Geliştirme / pilot | Tek sunucuda Docker Compose (`infrastructure/docker/compose.yaml`) |
| 2. Büyüme | Kontrol düzlemi + ayrı worker sunucuları (CPU / bellek / GPU) |
| 3. Kurumsal | Kubernetes (Helm), yüksek erişilebilir kontrol düzlemi, worker düğüm havuzları, GPU havuzu |
| 4. Çoklu lokasyon | Merkezi yönetim, bölgesel delil depoları ve worker'lar |

Üretim sıkılaştırması (geliştirme compose dosyasında yok): sabitlenmiş imaj özetleri (digest), her yerde
TLS, NATS kimlik doğrulaması, OpenSearch güvenlik eklentisi, Vault/KMS'ten gizli bilgiler, salt okunur
ve root olmayan konteynerler (`api` ve `web` için zaten uygulandı), geri yükleme testli yedekleme.

## 13. Mimari kurallar (tartışmaya kapalı)

1. Tüm ajanlar tek bir Rust çekirdeği kullanır; işletim sistemine özgü işler adaptörlerdedir.
2. Ajan ↔ sunucu arasında mTLS kullanılır; her uzak görev imzalıdır.
3. Delil orijinalleri asla değiştirilmez; her artefakt bir Delil Kimliği taşır; her tespit delile bağlanır.
4. Her analiz aracı adaptör arayüzü üzerinden entegre olur; copyleft araçlar yalnızca süreç dışında çalışır.
5. Yapay zekâ yalnızca izinli araçları kullanır; müdahale işlemleri insan onayı gerektirir.
6. Worker'lar durumsuzdur; tenant'lar her yerde yalıtılmıştır; ham ve normalize veriler ayrı saklanır.
7. Her sürüm tekrarlanabilir derlenir; SBOM ve imzalarla yayımlanır.

## 14. Kalite hedefleri (v0.1 kabul — varsayılmaz, ölçülür)

| Test | Hedef |
|---|---|
| 1 milyon normalize olay ayrıştırma | < 10 dk |
| 100 bin tespit kaydı | < 5 dk |
| 10 GB delil yükleme | kesintiden sonra devam eder |
| Ajan yeniden bağlanma | < 60 sn |
| Worker hatası | kontrollü yeniden deneme, delil kaybı yok |
