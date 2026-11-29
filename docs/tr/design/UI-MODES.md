# Arayüz Modları ve Marka

> 🇬🇧 English: [../../en/design/UI-MODES.md](../../en/design/UI-MODES.md) · İstemci kararı: [ADR-006](../adr/ADR-006-web-application.md)

## 1. Kavram

PELORUS **sekiz arayüz modu** ile gelir. Her mod bir çifttir:

* bir **çalışma alanı** — belirli bir iş türü için kurulmuş ekran düzeni ve
* bir **stil** — `apps/web/src/styles/modes.css` içindeki belirteç kümesi (renkler, yazı tipi, köşe yarıçapı,
  yoğunluk); `<html data-style="…">` ile seçilir.

Varsayılan olarak her çalışma alanı kendi stiliyle açılır (*Stil: alana göre*). Üst çubuktaki seçici ya da
**Ayarlar** menüsü (sağ üstteki dişli: stil, yoğunluk, dil, hesap, demo sıfırlama, hakkında) herhangi
bir stili tüm uygulamaya sabitleyebilir; tercih tarayıcı başına saklanır (`localStorage`, kritik olmayan veri).
Bileşenler renkleri sabit yazmaz, belirteçleri okur; bu yüzden her çalışma alanı her stilde çalışır.

| # | Mod | Rota | Stil karakteri | Birincil kullanım | Bugünkü veri |
|---|---|---|---|---|---|
| 1 | SOC Komuta Merkezi | `#/soc` | koyu lacivert / antrasit, pirinç alarmlar, büyük KPI'lar | Pano, SOC, olay genel görünümü | vakalar canlı, gerisi demo |
| 2 | Dijital Adli Bilişim İstasyonu | `#/forensics` | grafit, yoğun çok panelli, kehribar + mavi | Delil, dosya ve bellek analizi | demo |
| 3 | İnceleme Grafiği | `#/graph` | gece mavisi, camgöbeği / mor, noktalı tuval | Tehdit avı, süreç gezgini, korelasyon | demo |
| 4 | Kurumsal Vaka Yönetimi | `#/cases` | sakin kurumsal açık tema, lacivert kenar çubuğu | Vakalar, olay yönetimi, raporlar | **canlı API** |
| 5 | Teknik Analist / Terminal | `#/terminal` | siyah üzerine fosfor yeşili, her yerde monospace | Olay günlüğü analizi, canlı triyaj, arama | demo |
| 6 | Sade Kurumsal Açık | `#/light` | beyaz, ince çizgiler, düşük yoğunluk | Yönetim, raporlar, uyum | demo |
| 7 | Zaman Çizelgesi İncelemesi | `#/timeline` | siyaha yakın mavi, parlak şeritler | Zaman çizelgesi, olay yeniden kurgusu | demo |
| 8 | YZ İnceleme Çalışma Alanı | `#/ai` | çivit-arduvaz, mor + camgöbeği | Denetimli YZ incelemesi | demo (yerel, deterministik) |

"Demo" alanlar `apps/web/src/demo/data.ts` içindeki sentetik olayı gösterir ve **DEMO** rozeti taşır.
Her biri, ilgili arka uç modülü geldikçe ona bağlanır (bkz. ROADMAP).

## 2. Çalışma alanı sözleşmeleri

* **SOC** — eğilim çizgili KPI satırı; tespit eğilimi; önem dağılımı (*önem ≠ güven*); akan olay akışı;
  her ana makineye hangi toplama arka ucunun (yerel ajan / Velociraptor) hizmet verdiğini gösteren filo ızgarası.
* **Adli istasyon** — türe göre delil ağacı → salt okunur analiz alanı (Hex / Strings / YARA-X kararlı
  Ayrıştırılmış) → üst veri, manifest imza durumu ve gözetim zinciri → alttaki zaman şeridi.
* **Grafik** — tipli düğümler (kullanıcı, ana makine, süreç, dosya, ağ, IOC, ATT&CK tekniği), sürükle-bırak,
  tür filtreleri, odaklanınca komşuları vurgulama, ilişki ve köken bilgili yan panel.
* **Vakalar** — SLA'lı kayıt (kritik 4 sa, yüksek 24 sa, orta 72 sa, düşük 7 gün), yaşam döngüsü adımları,
  yetkili kapatma / yeniden açma (`case.close`), bağlı deliller ve raporlar.
* **Terminal** — `alan:değer` sorgu dili (level, host, provider, channel, user, id; aynı anahtar tekrarı VEYA,
  farklı anahtarlar VE) ve serbest metin; JSON / XML / CSV görünümleri; uç noktada hiçbir şey çalıştırılmaz.
* **Açık tema** — yönetim KPI'ları, rapor kütüphanesi, *sertifikasyon değil kanıt kapsamı* olarak uyum durumu.
* **Zaman çizelgesi** — beş şerit (süreç, kullanıcı, ağ, dosya, sistem/kayıt defteri), aralık yakınlaştırma,
  oynatma imleci, aynı saldırı zinciri kimliğini paylaşan olayların korelasyonu; orijinal zaman damgaları UTC'nin yanında.
* **YZ** — bağlam = seçili deliller; her yanıt delil kimliklerine atıf yapar ya da bağlam yetersizse reddeder;
  güven seviyeli bulgular; L1/L2 öneriler açık onay gerektirir ve bir denetim listesine kaydedilir.

## 3. Marka

Amblem, ürüne adını veren seyir aleti **pelorus**'un stilize hâlidir:

* derecelendirilmiş **kerteriz halkası** (36 çentik, pirinç ana yön işaretleri) — ölçüm ve titizlik,
* −38°'de **alidad** (nişangâh) — olaya kerteriz almak,
* kuzey ucu pirinç olan dört köşeli **yön yıldızı** — müdahale ekibine yön.

| Belirteç | Değer |
|---|---|
| Lacivert (zemin) | `#16305a` → `#0a1426` |
| Pirinç (vurgu) | `#f6cf7a` → `#b9822b` |
| Çelik (yıldız) | `#e9f1fb` → `#9fb4cf` |

Varlıklar (hepsi `apps/web/public/pelorus.svg` dosyasından üretilir, `npm run icons`):

| Dosya | Kullanım |
|---|---|
| `pelorus.svg` | amblem, SVG favicon, uygulama içi (`ui/Emblem.tsx`) |
| `pelorus-logo.svg` / `pelorus-logo-dark.svg` | açık / koyu zemin için logo + yazı |
| `favicon.ico`, `favicon-32.png` | eski tarayıcı faviconları |
| `apple-touch-icon.png` (180) | iOS ana ekran |
| `icon-192.png`, `icon-512.png` + `manifest.webmanifest` | kurulabilir web uygulaması |

## 4. Erişilebilirlik ve kalite çıtası

Klavyeyle erişilebilen kontroller, görünür odak halkaları, grafik / ölçer / sekmelerde `aria-*`, renk asla tek
sinyal değil (her rozette etiket), `prefers-reduced-motion` desteği, 375 px'te yatay kaydırma yok, sıkı CSP
(üçüncü taraf betik veya yazı tipi yok). Birim testleri yönlendirmeyi, demo istemcisini, SLA hesabını, log sorgu
dilini, grafik yardımcılarını, hex görünümünü ve YZ demosunun atıf sözleşmesini kapsar.

## 5. Herkese açık demo

`npm run build:demo` (`vite build --mode demo`), tarayıcı içi istemciyle (`src/api/demo.ts`) statik bir derleme
üretir. `.github/workflows/pages.yml`, `apps/web` her değiştiğinde bunu GitHub Pages'te yayınlar.
