# syntax=docker/dockerfile:1.7
# PELORUS API — multi-stage, non-root, read-only friendly.
FROM rust:1-bookworm AS builder
WORKDIR /src
COPY Cargo.toml Cargo.lock rustfmt.toml clippy.toml ./
COPY crates ./crates
COPY integrations ./integrations
COPY apps/api-server ./apps/api-server
COPY agents ./agents
COPY migrations ./migrations
COPY modules ./modules
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/src/target \
    cargo build --release --locked -p pelorus-api && cp target/release/pelorus-api /pelorus-api

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates \
 && rm -rf /var/lib/apt/lists/* \
 && useradd --system --uid 10001 --no-create-home pelorus
COPY --from=builder /pelorus-api /usr/local/bin/pelorus-api
COPY modules /opt/pelorus/modules
ENV PELORUS_MODULES_DIR=/opt/pelorus/modules \
    PELORUS_BIND=0.0.0.0:8080
USER 10001
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/pelorus-api"]
