# syntax=docker/dockerfile:1.7
# PELORUS web application — static build served by unprivileged nginx,
# which also reverse-proxies /api to the API (same origin, no CORS).
FROM node:24-bookworm-slim AS builder
WORKDIR /web
COPY apps/web/package.json apps/web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY apps/web ./
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.31-alpine
COPY infrastructure/docker/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /web/dist /usr/share/nginx/html
EXPOSE 8081
