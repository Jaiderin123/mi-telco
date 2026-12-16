#!/usr/bin/env bash
# Detiene y limpia el entorno de MiTelco (guía §7).
set -euo pipefail
cd "$(dirname "$0")/../.."
export COMPOSE_FILE="${E2E_COMPOSE_FILE:-docker-compose.yml:docker-compose.prod.yml}"
docker compose down -v
