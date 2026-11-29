# Açık Kaynak Değerlendirmesi ve Yeniden Kullanım Planı

> 🇬🇧 English: [../../en/architecture/OSS-EVALUATION.md](../../en/architecture/OSS-EVALUATION.md) · Politika: [ADR-005](../adr/ADR-005-open-source-licensing.md)

Amaç: olgun açık kaynak DFIR bileşenlerini yeniden kullanarak **mühendislik emeğinden tasarruf etmek**,
bunu yaparken PELORUS çekirdeğini kapalı ve satılabilir tutmak. Her bileşen dört entegrasyon
sınıfından birine girer:

| Sınıf | Anlamı | İzin verilen lisanslar |
|---|---|---|
| **A — Gömülü** | PELORUS ikili dosyalarına kütüphane olarak bağlanır | MIT, Apache-2.0, BSD, ISC, Zlib, MPL-2.0 (`deny.toml` ile zorunlu) |
| **B — Birlikte dağıtılan** | PELORUS'un yanında ayrı konteyner/süreç olarak, değiştirilmeden gönderilir | İzin verici; bildirimli zayıf copyleft |
| **C — Harici** | Adaptör (CLI/API) arkasında ayrı program. Müşteri kurar ya da hukuki incelemeden sonra lisans metni ve kaynak teklifiyle *değiştirilmeden* gönderilir | AGPL, GPL, özel (VSL) |
| **D — Referans** | Yalnızca tasarım / veri biçimleri incelenir; kod yok, dağıtım yok | Her lisans, tescilli dâhil |

> ⚠️ Aşağıdaki lisanslar yazım sırasında kontrol edildi; bir kısmı projenin kendi LICENSE dosyasından
> değil paket dizinlerinden alınmıştır. **B/C sınıfındaki her öğe ilk ticari sürümden önce yeniden
> doğrulanmalıdır (LICENSE dosyası + hukuki inceleme).** Bu belge hukuki görüş değil, mühendislik rehberidir.

## 1. Değerlendirme matrisi

| Yetenek | Proje | Lisans | Sınıf | PELORUS'ta kullanımı | Tasarruf |
|---|---|---|---|---|---|
| Uç nokta toplama, av, canlı müdahale | **Velociraptor** | AGPL-3.0 | C | 1 numaralı toplama arka ucu (ADR-004); VQL avları | ★★★★★ — ilk günden çok platformlu toplama |
| Uç nokta SQL sorguları | osquery | Apache-2.0 / GPL-2.0 (çift) | B | Envanter + av adaptörü (Apache-2.0 seçeneği) | ★★★ |
| Windows artefakt hedefleri | KapeFiles hedef tanımları | MIT (doğrulanacak) | B | Toplama profilleri için artefakt seçim listeleri | ★★ |
| KAPE aracının kendisi | KAPE | Tescilli (Kroll) | D | Yalnızca referans | — |
| EVTX ayrıştırma | `evtx` crate | MIT / Apache-2.0 | A | Analiz worker'ında yerel EVTX ayrıştırıcı | ★★★★ |
| Kayıt defteri ayrıştırma | `notatin` | Apache-2.0 | A | İşlem günlükleri dâhil kayıt defteri hive'ları | ★★★★ |
| NTFS $MFT | `mft` crate | MIT / Apache-2.0 | A | MFT ayrıştırma, dosya sistemi zaman çizelgesi | ★★★ |
| Örüntü tarama | **YARA-X** | BSD-3-Clause | A | Yerel Rust YARA motoru (dosyalar, bellek dökümleri) | ★★★★★ |
| Tespit kuralları | Sigma kuralları | DRL-1.1 | B | Kural paketleri atıfla gönderilir | ★★★★ |
| Sigma değerlendirme | kendi Rust değerlendiricimiz (veya inceleme sonrası izin verici crate) | — | A | Sigma → normalize olaylar | ★★ |
| Hızlı EVTX avı | Hayabusa | AGPL-3.0 (bildirilen) | C | İsteğe bağlı harici tespit adaptörü | ★★★ |
| EVTX avı | Chainsaw | GPL-3.0 | C | İsteğe bağlı harici analiz adaptörü | ★★ |
| Bellek adli bilişimi | Volatility 3 | Volatility Software License 1.0 | C | Bellek worker konteyneri, hukuki inceleme şart | ★★★★ |
| Bellek adli bilişimi | MemProcFS | AGPL-3.0 | C | Alternatif bellek motoru | ★★ |
| Disk / dosya sistemi | The Sleuth Kit | IPL-1.0 / CPL / GPL karışık | C | Disk worker konteyneri | ★★★ |
| Süper zaman çizelgesi | Plaso | Apache-2.0 | B | Zaman çizelgesi worker konteyneri | ★★★★ |
| Zaman çizelgesi arayüzü | Timesketch | Apache-2.0 | B | İsteğe bağlı dışa aktarım / entegrasyon | ★★ |
| Yetenek tespiti | capa | Apache-2.0 | B | Zararlı yazılım statik analiz worker'ı | ★★ |
| Ağ üst verisi | Zeek | BSD-3-Clause | B | Ağ worker'ı | ★★★★ |
| Ağ IDS | Suricata | GPL-2.0 | C | Değiştirilmemiş IDS konteyneri | ★★★ |
| Tehdit istihbarat platformu | OpenCTI | Apache-2.0 (topluluk) | B/C | API entegrasyonu | ★★★ |
| Tehdit istihbaratı paylaşımı | MISP | AGPL-3.0 | C | Yalnızca API entegrasyonu | ★★★ |
| Vaka platformu | TheHive 5 | Ticari (StrangeBee) | C | İsteğe bağlı API entegrasyonu | ★ |
| ATT&CK bilgi tabanı | MITRE ATT&CK STIX verisi | ATT&CK kullanım koşulları | B | Teknik kataloğu, atıfla | ★★★ |
| Kimlik / SSO | Keycloak | Apache-2.0 | B | Kurum içi varsayılan kimlik sağlayıcı | ★★★★★ |
| Arama | OpenSearch | Apache-2.0 | B | Olay + tespit deposu | ★★★★ |
| Mesajlaşma | NATS JetStream | Apache-2.0 | B | İş kuyruğu, olay yolu | ★★★★ |
| Üst veri veritabanı | PostgreSQL | PostgreSQL Lisansı | B | Asıl kayıt sistemi | ★★★★★ |
| Nesne deposu | MinIO | **AGPL-3.0** | D | **Birlikte dağıtılmaz.** Her S3 API uç noktası desteklenir | — |
| Nesne deposu | SeaweedFS | Apache-2.0 | B | Varsayılan birlikte dağıtılan S3 deposu | ★★★ |
| Önbellek | Redis ≥ 8 | AGPL-3.0 / RSAL / SSPL | D | **Birlikte dağıtılmaz** | — |
| Önbellek | Valkey | BSD-3-Clause | B | İsteğe bağlı önbellek / hız sınırlama deposu | ★★ |
| LLM sunumu | vLLM | Apache-2.0 | B | GPU çıkarım worker'ı | ★★★★ |
| LLM sunumu | Ollama | MIT | B | Küçük / tek GPU'lu kurulumlar | ★★★ |
| LLM ağırlıkları | modele göre (Qwen, Mistral: Apache-2.0; Llama: topluluk lisansı) | değişir | B/D | Müşteriye göre seçilir; model başına lisans kaydı | — |
| Gözlemlenebilirlik | OpenTelemetry, Prometheus | Apache-2.0 | A/B | İzleme (tracing) + metrikler | ★★★ |
| Gözlemlenebilirlik | Grafana, Loki | AGPL-3.0 | C | İşletmeci tarafı araçlar, ürünün parçası değil | ★★ |
| Web arayüzü | React, TanStack Query, Vite | MIT | A | Analist web uygulaması | ★★★★ |

## 2. Kendimiz geliştirdiklerimiz (ürünün değeri)

Açık kaynak edinim ve uzmanlaşmış ayrıştırmayı karşılar. PELORUS'un sahip olduğu katman:

1. **Birleşik veri modeli** — normalize olaylar, varlıklar, köken bilgili tespitler.
2. **Delil yönetimi** — imzalı manifestler, gözetim zinciri, değiştirilemezlik, saklama.
3. **Orkestrasyon** — iki toplama arka ucu üzerinde politikaya dayalı, onaylı, imzalı görevler.
4. **Modül çalışma zamanı + lisanslama** — ticari paketleme motoru.
5. **Çok kiracılık (multi-tenancy), RBAC, denetim** — çoğu DFIR aracında olmayan kurumsal kontroller.
6. **Korelasyon, inceleme akışı, raporlama** — tüm motorlar üzerinde tek analist deneyimi.
7. **Denetimli YZ** — delile dayalı, araçları kısıtlı, denetlenen.

## 3. Velociraptor ayrıntısı (ADR-004)

* **Neden:** olgun, sahada kanıtlanmış, çok platformlu (Windows/Linux/macOS) ajan ve çok geniş bir
  artefakt kütüphanesi. 1 numaralı arka uç olarak kullanmak, kritik yoldan yaklaşık 3 sprintlik ajan işini kaldırır.
* **Nasıl:** `integrations/velociraptor` (`pelorus-velociraptor` crate'i), üst akıştaki `velociraptor`
  ikili dosyasını bir API istemci yapılandırmasıyla (mTLS) çalıştırır — `query --format jsonl --env K=V "<sabit VQL>"`.
  Bu depoya hiçbir Velociraptor kaynak kodu, protobuf veya artefakt YAML'ı kopyalanmaz.
* **Eşleme:** PELORUS artefakt kimlikleri → işletim sistemine göre Velociraptor artefakt adları (`artifacts.rs`), kurulumda doğrulanır.
* **Delil:** ham sonuç satırları `acquisition_method = "velociraptor"` olan bir manifestle olduğu gibi delil
  olarak saklanır; normalizasyon analiz worker'ında yapılır.
* **Uç nokta envanteri:** Velociraptor istemcileri `backend = 'velociraptor'` olan uç noktalar olarak görünür.
* **İleride (v0.6):** müdahale işlemleri (izolasyon, karantina) yalnızca PELORUS onayından sonra Velociraptor üzerinden yürütülür.
* **Lisans yükümlülükleri:** değiştirilmeden çalıştırılır; PELORUS ikili dosyayı dağıtırsa lisansını ve kaynak
  teklifini ekler; Velociraptor bir gün değiştirilirse bu değişiklikler AGPL-3.0 altında yayımlanır.

## 4. Yeniden kullanım adayları için karar günlüğü

| Reddedilen / ertelenen | Gerekçe |
|---|---|
| Tauri masaüstü istemcisi | Web uygulamasıyla değiştirildi (ADR-006) |
| pySigma'yı bağlamak | Rust çekirdeğinde Python + LGPL; bunun yerine yerel değerlendirici |
| Varsayılan depo olarak MinIO | AGPL-3.0 ve topluluk sürümündeki değişiklikler; S3 API müşteriler için seçeneği açık tutar |
| Varsayılan olarak Redis | Lisans değişikliği; Valkey birebir alternatif |
| v0.x'te graf veritabanı | Ölçülmüş korelasyon ihtiyacından önce gerekçesi yok |
