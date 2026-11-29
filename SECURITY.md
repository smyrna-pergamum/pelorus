# Security Policy / Güvenlik Politikası

## Reporting a vulnerability / Zafiyet bildirimi

🇬🇧 Please **do not** open a public issue. Use GitHub's private vulnerability reporting
(*Security → Report a vulnerability*) on this repository. We acknowledge within 3 business days and
agree on a fix and disclosure timeline with you.

🇹🇷 Lütfen herkese açık issue **açmayın**. Bu depodaki GitHub özel zafiyet bildirimini
(*Security → Report a vulnerability*) kullanın. 3 iş günü içinde yanıt verir, düzeltme ve
açıklama takvimini sizinle birlikte belirleriz.

## Scope / Kapsam

Highest priority / En yüksek öncelik:
* evidence integrity bypass · delil bütünlüğünün atlatılması
* cross-tenant data access · tenant'lar arası veri erişimi
* agent task forgery / replay · ajan görevi sahteciliği / tekrar oynatma
* authentication / authorisation / licensing bypass · kimlik doğrulama / yetkilendirme / lisans atlatma

Threat model / Tehdit modeli: [EN](docs/en/architecture/THREAT-MODEL.md) · [TR](docs/tr/architecture/THREAT-MODEL.md)
