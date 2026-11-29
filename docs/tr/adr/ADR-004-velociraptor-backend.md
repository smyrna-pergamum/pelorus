# ADR-004 — İlk toplama arka ucu olarak Velociraptor (süreç dışı)

* **Durum:** Kabul edildi · 2026-11-29 (adaptör `integrations/velociraptor` içinde uygulandı)
* 🇬🇧 [English](../../en/adr/ADR-004-velociraptor-backend.md)

## Bağlam
Üretim kalitesinde platformlar arası bir ajan (Windows/Linux/macOS, ETW, NTFS, Unified Log, imzalama,
güncellemeler) geliştirmek aylar sürer. Velociraptor bunu geniş bir artefakt kütüphanesiyle zaten sunar
ve DFIR ekiplerince yaygın olarak güvenilir. Lisansı **AGPL-3.0**'dır; PELORUS ise tescilli bir üründür.

## Karar
* PELORUS tek bir sözleşme arkasında **iki toplama arka ucunu** destekler: `velociraptor` ve `pelorus-agent`.
* Velociraptor **yalnızca süreç sınırının ötesinden** entegre edilir: PELORUS, üst akıştaki değiştirilmemiş
  `velociraptor` ikili dosyasını API istemcisi olarak (`--api_config`, mTLS) çalıştırır veya API uç noktasıyla konuşur.
  Bu depoya hiçbir Velociraptor kaynak kodu, üretilmiş protobuf kodu veya artefakt tanımı kopyalanmaz.
* VQL metni sabittir; tüm değerler doğrulanır (`C.<16 hex>`, `F.<A-Z0-9>`, noktalı artefakt adları) ve
  `--env` değişkenleri olarak geçirilir. Kabuk kullanılmaz.
* Sonuçlar imzalı bir manifestle olduğu gibi delil olarak saklanır (`acquisition_method = velociraptor`).
* Velociraptor sunucusunu müşteri işletir veya PELORUS resmî, değiştirilmemiş ikili dosyayı lisans metni ve
  kaynak teklifiyle birlikte kurar. Velociraptor'da ileride yapılacak her değişiklik AGPL-3.0 altında yayımlanır.
* Dağıtım modelinin hukuki incelemesi bir sürüm kapısıdır (CT-064).

## Sonuçlar
+ Çok platformlu toplama ve av v0.1'de hazır; yerel ajan kimseyi bekletmeden olgunlaşabilir.
+ Zaten Velociraptor kullanan müşteriler ajanlarını yeniden kurmadan PELORUS'a geçebilir.
− Test edilecek iki arka uç var; eşleme tablosu her sunucunun artefakt deposuna göre doğrulanmalıdır.
− Müdahale işlemlerindeki yetenek eşitliği Velociraptor'ın yeteneklerine bağlıdır (v0.6).
