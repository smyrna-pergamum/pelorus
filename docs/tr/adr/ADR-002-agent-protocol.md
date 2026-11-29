# ADR-002 — Ajan protokolü: dışa doğru mTLS + imzalı görev zarfları

* **Durum:** Kabul edildi · 2026-11-29 (doğrulama mantığı uygulandı; taşıma katmanı Sprint 2'de)
* 🇬🇧 [English](../../en/adr/ADR-002-agent-protocol.md)

## Bağlam
Ajanlar, zaten ele geçirilmiş olabilecek uç noktalarda ve içeri bağlantıya izin vermeyen ağlarda çalışır.
Sahte bir sunucu tarafından yönetilebilen bir DFIR ajanı başlı başına mükemmel bir saldırı aracıdır.

## Karar
* Ajanlar **yalnızca dışa doğru** bağlanır: karşılıklı TLS (rustls) ile HTTP/2 üzerinden gRPC çift yönlü akış.
* Kayıt: tek kullanımlık belirteç + CSR → uç noktaya özel istemci sertifikası + güvenilen görev imzalama anahtarları.
* Görevler, alan etiketi (`PELORUS-TASK-ENVELOPE-V1`) içeren **kanonik, uzunluk önekli bir bayt kodlaması**
  üzerinde **Ed25519** ile imzalanmış `TaskEnvelope`'lardır — protobuf/JSON kodlayıcılarından bağımsızdır.
* Ajan şunları doğrular: anahtar → yük özeti → imza → uç nokta + tenant bağlaması → zaman aralığı +
  azami ömür → yetenek izin listesi → onay kimliği (derin/müdahale) → tekrar oynatma (görev kimliği + nonce).
* **Keyfi komut çalıştırma görevi yoktur.** Yalnızca tanımlı toplama görevleri vardır.
* Delil yükleme: imzalı manifest içeren bir `EvidenceOffer` sonrası kaldığı yerden devam eden HTTPS.

## Sonuçlar
+ Yalnızca ağ konumunu ele geçirmek veya TLS'i dinlemek bir ajana görev vermeye yetmez.
+ Tekrar oynatma penceresi son kullanma süresiyle sınırlıdır; tekrar koruması ajan kuyruğunda kalıcı tutulur (Sprint 2).
− Anahtar yönetimi (rotasyon, iptal) işletilmelidir; CT-020/CT-024 kapsamında.
