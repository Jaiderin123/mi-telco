#!/usr/bin/env bash
# Levanta el entorno de MiTelco con las imágenes publicadas (guía §7).
# Variables opcionales: E2E_COMPOSE_FILE, E2E_VERSION, LINEAS_RETRASO_MAXIMO.
set -euo pipefail
cd "$(dirname "$0")/../.."
export COMPOSE_FILE="${E2E_COMPOSE_FILE:-docker-compose.yml:docker-compose.prod.yml}"
export VERSION="${E2E_VERSION:-v0.1.0}"
export LINEAS_RETRASO_MAXIMO="${LINEAS_RETRASO_MAXIMO:-0s}"
docker compose pull
docker compose up -d --no-build --wait --wait-timeout 240
