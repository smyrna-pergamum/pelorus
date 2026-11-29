# Integrations / Entegrasyonlar

Each external engine has exactly one adapter here. Rules (ADR-005):
Her harici motorun burada tek bir adaptörü vardır. Kurallar (ADR-005):

* Copyleft / custom-licence tools are called **only as separate programs** (CLI / API / container), unmodified.
  Copyleft / özel lisanslı araçlar **yalnızca ayrı programlar olarak**, değiştirilmeden çağrılır.
* Record tool name + version with every result · Her sonuçla araç adı + sürümü kaydedilir.
* Preserve raw output; never let a tool failure invalidate original evidence.
  Ham çıktı korunur; araç hatası orijinal delili asla geçersiz kılmaz.
* Validate every value that reaches a tool; never build shell strings.
  Araca ulaşan her değer doğrulanır; asla kabuk komut metni oluşturulmaz.

| Adapter | Status | Engine licence | Class |
|---|---|---|---|
| [`velociraptor`](velociraptor) | ✅ v0.1 | AGPL-3.0 | C (external) |
| `osquery` | ⬜ S3 | Apache-2.0 / GPL-2.0 | B |
| `yara-x` | ⬜ S5 | BSD-3-Clause | A (linked) |
| `sigma` | ⬜ S5 | DRL-1.1 (rules) | A/B |
| `hayabusa` | ⬜ S5 | AGPL-3.0 (reported) | C |
| `chainsaw` | ⬜ later | GPL-3.0 | C |
| `volatility3` | ⬜ v0.2 | VSL-1.0 | C |
| `plaso` | ⬜ v0.3 | Apache-2.0 | B |
| `zeek` / `suricata` | ⬜ v0.3 | BSD-3 / GPL-2.0 | B / C |
| `misp` / `opencti` | ⬜ v0.4 | AGPL-3.0 / Apache-2.0 | C / B |

Full evaluation / Tam değerlendirme: [EN](../docs/en/architecture/OSS-EVALUATION.md) · [TR](../docs/tr/architecture/OSS-EVALUATION.md)
