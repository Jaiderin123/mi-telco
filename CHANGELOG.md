# Historial de cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versionado [SemVer](https://semver.org/lang/es/).

## [0.1.0] - 2026-12-15

Primera versión del portal de autogestión: consulta del consumo de datos y minutos por línea.

### Añadido
- **ms-clientes**: `GET /clientes/{id}` con datos semilla en memoria, errores `ProblemDetail`, filtro de correlación,
  OpenAPI y contratos de productor (Spring Cloud Contract) para 200, 404 y 400.
- **ms-lineas**: `GET /clientes/{clienteId}/lineas` con simulación configurable de sistema legado
  (`LINEAS_RETRASO_MAXIMO`, `LINEAS_TASA_FALLO`).
- **bff-consumo**: `GET /bff/consumo/{clienteId}` que compone clientes y líneas, enmascara el documento y degrada
  la respuesta si ms-lineas falla o tarda (Resilience4j: límite de tiempo y circuit breaker), con propagación de
  `X-Correlation-Id` y CORS configurable. Prueba de contrato del consumidor contra los stubs de ms-clientes.
- **shell** (Angular, Native Federation): cabecera con navegación, selector de cliente de demostración y página
  de respaldo cuando el microfrontend no está disponible.
- **mf-consumo** (Angular, Native Federation): pantalla "Mi consumo" con medidor segmentado de 20 barras, estados
  de carga, sin líneas, degradado, cliente no encontrado y error con reintento.
- Contenedores (Docker y nginx), `docker-compose.yml` y pruebas de humo (`scripts/smoke-test.sh`).
- CI en GitHub Actions (backend, frontend y job `ci` obligatorio) y CD: imágenes en GHCR, despliegue a
  `staging` desde `develop` y a `production` desde tags `v*` con aprobación manual, más rollback manual.

[0.1.0]: https://github.com/Jaiderin123/mi-telco/releases/tag/v0.1.0
