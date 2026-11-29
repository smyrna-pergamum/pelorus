# ADR-005 — Açık kaynak lisans politikası

* **Durum:** Kabul edildi · 2026-11-29
* 🇬🇧 [English](../../en/adr/ADR-005-open-source-licensing.md)

## Bağlam
Zaman kazanmak için açık kaynağı azami ölçüde yeniden kullanmak istiyoruz; ancak PELORUS tescilli bir
ürün olarak satılır. *Bağlanan* (linked) koda eklenmiş copyleft lisanslar (GPL/AGPL) PELORUS'un kendisini
de bu koşullara tabi kılar.

## Karar
1. **Bağlanan kod** (PELORUS ikili dosyalarına derlenen veya web uygulamasına paketlenen her şey) izin verici
   olmalıdır: MIT, Apache-2.0, BSD-2/3, ISC, Zlib, Unicode, CDLA-Permissive, MPL-2.0 (dosya düzeyi).
   CI'da `cargo deny check licenses` (`deny.toml`) ve `npm` lisans incelemesiyle zorunlu tutulur.
2. **Copyleft veya özel lisanslı araçlar** (Velociraptor, Hayabusa, Chainsaw, Volatility 3, Suricata, MISP,
   TSK, MemProcFS) **yalnızca ayrı programlar olarak**, adaptörlerin (CLI, API veya konteyner) arkasında ve
   değiştirilmeden kullanılır. Bunlar **referans / harici** bileşenlerdir.
3. Tescilli araçlar (ör. KAPE) **yalnızca referanstır**.
4. Her adaptör, her sonuçla birlikte araç adını + sürümünü kaydeder (tekrarlanabilirlik, lisans izlenebilirliği).
5. `THIRD-PARTY-NOTICES.md`, dağıtılan her bileşeni lisansıyla listeler; bileşeni ekleyen PR'da güncellenir.
6. İlk ticari sürümden önce bir fikrî mülkiyet avukatı, B/C sınıfındaki her bileşenin dağıtım modelini inceler (OSS-EVALUATION §1).

## Sonuçlar
+ Mühendisler için açık ve otomatikleştirilebilir bir kural; yeniden kullanım değerinin büyük kısmı korunur.
− Bazı entegrasyonlar (süreç sınırı, CLI/API üzerinden JSON) doğrudan bağlamaya göre daha yavaştır.
