# ADR-001 — Lisanslanabilir modüllere ve bağımsız worker'lara sahip modüler monolit

* **Durum:** Kabul edildi · 2026-11-29
* 🇬🇧 [English](../../en/adr/ADR-001-modular-monolith.md)

## Bağlam
PELORUS, modül modül satılabilen (KOBİ → büyük kurum), küçük bir ekip tarafından aşamalı geliştirilen ve
ileride yüz binlerce uç noktaya ölçeklenebilen tek bir ürün olmalıdır. Klasik mikroservisler, ortada
ölçekleme ihtiyacı yokken işletme maliyeti getirir; düz bir monolit ise modül lisanslamayı ve sonradan
servis ayırmayı zorlaştırır.

## Karar
* **Kontrol düzlemi:** sıkı sınırlara sahip alan modüllerini barındıran tek bir Rust süreci (`pelorus-api`)
  (kendi tabloları, açık komut/sorguları, transactional outbox ile sürümlü olaylar).
* **Kod olarak modül kataloğu:** `modules/<id>/module.yaml`; açılışta doğrulanır (bilinmeyen bağımlılık,
  döngü ve katman ihlali reddedilir); etkinleştirme imzalı lisanstan çözülür.
* **Yönlendiriciler yalnızca etkin modüller için oluşturulur**; her korumalı uç yine de yetkiyi denetler.
* **Veri düzlemi:** CPU/GPU/G-Ç ağırlıklı işler NATS JetStream'den beslenen, bağımsız dağıtılabilen durumsuz worker'larda.
* **Kontrol/veri düzlemi ayrımı:** yönetim, delil üst verisi ve denetim kayıtları worker kesintilerinde de çalışır.

## Sonuçlar
+ Küçük müşteriler için basit kurulum; aynı kod worker eklenerek ölçeklenir.
+ Modüller ileride alan mantığı yeniden yazılmadan servislere ayrılabilir.
− Disiplin gerekir: modüller arası tablo erişimi yasak (şimdilik kod incelemesiyle, ileride araçlarla zorunlu).
