# Contributing / Katkı

🇬🇧 Full process: [docs/en/process/SDLC.md](docs/en/process/SDLC.md) · 🇹🇷 Süreç: [docs/tr/process/SDLC.md](docs/tr/process/SDLC.md)

## Quick rules / Kısa kurallar

1. Pick an issue (CT-xxx) from the current milestone · Güncel milestone'dan bir issue seçin.
2. Branch: `feat/CT-043-short-name` · Dal adı: `feat/CT-043-kisa-ad`.
3. Tests first; run before pushing · Önce test; push etmeden önce çalıştırın:
   ```bash
   cargo fmt --all && cargo clippy --workspace --all-targets -- -D warnings && cargo test --workspace
   cd apps/web && npm test && npm run build
   ```
4. Conventional commit title: `feat: …`, `fix: …`, `docs: …` · Conventional commit başlığı.
5. Open a PR with the template filled in · Şablonu doldurarak PR açın.
6. Architecture changes need an ADR in **both** languages · Mimari değişiklikler iki dilde ADR gerektirir.
7. New dependency → licence must pass `deny.toml` (ADR-005) · Yeni bağımlılık lisansı ADR-005'e uymalıdır.
8. Never commit real evidence, customer data, keys or `.env` · Gerçek delil, müşteri verisi, anahtar veya `.env` commit etmeyin.
