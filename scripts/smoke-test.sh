#!/usr/bin/env bash
# Pruebas de humo del entorno desplegado con docker compose (docs/08 §2b).
# Uso: ./scripts/smoke-test.sh   (variables opcionales: COMPOSE_FILE, BFF_URL, SHELL_URL, REMOTE_URL)
# Solo requiere bash, curl, grep, awk y docker compose.
set -uo pipefail
export LC_ALL=C   # punto decimal en printf y bc, sea cual sea la configuración regional

export COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.yml}"
CLIENTES_URL="${CLIENTES_URL:-http://localhost:9001}"
LINEAS_URL="${LINEAS_URL:-http://localhost:9002}"
BFF_URL="${BFF_URL:-http://localhost:8081}"
SHELL_URL="${SHELL_URL:-http://localhost:4200}"
REMOTE_URL="${REMOTE_URL:-http://localhost:4201}"
LIMITE_DEGRADADO_S="${LIMITE_DEGRADADO_S:-3}"

# COMPOSE_FILE admite varios archivos separados por ":" (p. ej. docker-compose.yml:docker-compose.prod.yml)
compose() { docker compose "$@"; }
fallos=0

verificar() {
  local descripcion="$1"; shift
  if "$@" >/dev/null 2>&1; then
    echo "  ok     $descripcion"
  else
    echo "  FALLO  $descripcion"
    fallos=$((fallos + 1))
  fi
}

estado_http() { curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$@"; }
cuerpo() { curl -s --max-time 10 "$@"; }
tiene() { grep -q -- "$1"; }

echo "Salud de los servicios"
verificar "ms-clientes UP" bash -c "curl -fs --max-time 5 '$CLIENTES_URL/actuator/health' | grep -q '\"status\":\"UP\"'"
verificar "ms-lineas UP" bash -c "curl -fs --max-time 5 '$LINEAS_URL/actuator/health' | grep -q '\"status\":\"UP\"'"
verificar "bff-consumo UP" bash -c "curl -fs --max-time 5 '$BFF_URL/actuator/health' | grep -q '\"status\":\"UP\"'"

echo "Contrato del BFF"
verificar "GET /bff/consumo/1 responde 200" test "$(estado_http "$BFF_URL/bff/consumo/1")" = 200
respuesta="$(cuerpo "$BFF_URL/bff/consumo/1")"
verificar "incluye al cliente y el documento enmascarado" bash -c "echo '$respuesta' | grep -q 'Ana Quispe' && echo '$respuesta' | grep -q '\\*\\*\\*\\*9632'"
verificar "no expone el email" bash -c "! echo '$respuesta' | grep -q 'mitelco.dev'"
verificar "cliente inexistente → 404" test "$(estado_http "$BFF_URL/bff/consumo/99")" = 404
verificar "id inválido → 400" test "$(estado_http "$BFF_URL/bff/consumo/abc")" = 400
verificar "devuelve el X-Correlation-Id recibido" bash -c "curl -s -D - -o /dev/null -H 'X-Correlation-Id: humo-123' '$BFF_URL/bff/consumo/1' | grep -qi 'x-correlation-id: humo-123'"

echo "Degradación al caer ms-lineas"
compose stop ms-lineas >/dev/null 2>&1
inicio=$(date +%s.%N)
degradado="$(cuerpo "$BFF_URL/bff/consumo/1")"
duracion=$(awk -v ini="$inicio" -v fin="$(date +%s.%N)" 'BEGIN { printf "%.3f", fin - ini }')
verificar "responde consumoDisponible=false" bash -c "echo '$degradado' | grep -q '\"consumoDisponible\":false'"
verificar "responde en ≤ ${LIMITE_DEGRADADO_S} s (tardó $(printf "%.1f" "$duracion") s)" awk -v d="$duracion" -v limite="$LIMITE_DEGRADADO_S" 'BEGIN { exit !(d <= limite) }'
verificar "el BFF sigue UP" bash -c "curl -fs --max-time 5 '$BFF_URL/actuator/health' | grep -q '\"status\":\"UP\"'"
compose start ms-lineas >/dev/null 2>&1

echo "Frontends"
verificar "shell sirve la página principal" bash -c "curl -fs --max-time 5 '$SHELL_URL/' | grep -q 'MiTelco'"
verificar "el remote sirve remoteEntry.json" test "$(estado_http "$REMOTE_URL/remoteEntry.json")" = 200
verificar "el remote permite lectura desde el shell (CORS)" bash -c "curl -s -D - -o /dev/null -H 'Origin: $SHELL_URL' '$REMOTE_URL/remoteEntry.json' | grep -qi 'access-control-allow-origin'"
verificar "el shell apunta al remote en federation.manifest.json" bash -c "curl -fs '$SHELL_URL/federation.manifest.json' | grep -q 'remoteEntry.json'"

echo
if [ "$fallos" -eq 0 ]; then
  echo "Pruebas de humo: todo correcto"
else
  echo "Pruebas de humo: $fallos fallo(s)"
  exit 1
fi
