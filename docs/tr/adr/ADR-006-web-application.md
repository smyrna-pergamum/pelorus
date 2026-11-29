# ADR-006 — Analist istemcisi olarak web uygulaması

* **Durum:** Kabul edildi · 2026-11-29 (önceki Tauri masaüstü planının yerini alır)
* 🇬🇧 [English](../../en/adr/ADR-006-web-application.md)

## Bağlam
İlk yol haritası Tauri tabanlı bir masaüstü "Analyst Workstation" öneriyordu. Kurumsal müşteriler kurulum
gerektirmeyen erişim, merkezi güncelleme, SSO ve farklı lokasyon ve tenant'lardaki çok sayıda analistin
kullanımını bekler.

## Karar
* Analist ve yönetici istemcileri bir **web uygulamasıdır**: React 19 + TypeScript + Vite + TanStack Query.
* API ile **aynı origin**'den sunulur (konteynerlerde nginx ters vekil, geliştirmede Vite vekili):
  CORS yüzeyi yoktur, birinci taraf çerezler mümkündür.
* Kimlik doğrulama: tarayıcıda OIDC Authorization Code + **PKCE** (CT-011); v0.1 yalnızca oturum
  deposunda (session storage) tutulan geliştirme belirteçlerini kullanır.
* Güvenlik başlıkları: sıkı CSP (`script-src 'self'`), `frame-ancestors 'none'`, üçüncü taraf betik veya yazı tipi yok.
* Arayüz ilk günden iki dillidir (EN/TR); CSS belirteçleriyle koyu/açık tema.
* Canlı durum Server-Sent Events ile (toplama ilerlemesi) — v0.x'te WebSocket bağımlılığı yok.
* İzole saha kitleri için ileride bir masaüstü sarmalayıcı eklenebilir; aynı web derlemesini kullanır.

## Sonuçlar
+ İstemci dağıtımı yok; yönetilen her tarayıcıda çalışır; tek sürüm hattı.
− Büyük delil dosyaları tarayıcıda işlenmez; yüklemeler ajan → sunucu yönündedir, görüntüleme sayfalıdır.
