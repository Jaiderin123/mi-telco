# Pruebas E2E de MiTelco (Playwright)

Pruebas automáticas de extremo a extremo de **MiTelco** contra la aplicación **ya desplegada** (imágenes
publicadas en GHCR). Cubren la API de los tres microservicios, la interfaz (shell + microfrontend) y el
comportamiento ante fallos (resiliencia).

> La guía de construcción y los casos de prueba viven en `.ai/pruebas-e2e/` (carpeta local, no versionada).

## Requisitos

- Node.js 24 y npm.
- Docker + Docker Compose (para levantar el entorno y las pruebas de resiliencia).
- Navegador Chromium (se instala con `npx playwright install chromium`).

## Puesta en marcha

```bash
cd e2e
npm ci
npx playwright install chromium
```

## Levantar el entorno

Las pruebas asumen el entorno corriendo con `LINEAS_RETRASO_MAXIMO=0s` (determinista). Usa los scripts:

```bash
npm run entorno:up      # docker compose pull + up con las imágenes publicadas (v0.1.0)
npm run entorno:down    # docker compose down -v
```

Si no hay acceso al registro, construye localmente desde la raíz del repo:

```bash
LINEAS_RETRASO_MAXIMO=0s docker compose up --build -d --wait
```

## Ejecutar

```bash
npm run typecheck        # tsc --noEmit
npm run test:api         # solo el proyecto api
npm run test:ui          # ui-escritorio + ui-movil
npm run test:resiliencia # resiliencia (requiere api y ui en verde; modifica el entorno)
npm test                 # toda la suite
npm run report           # abre el reporte HTML
```

El proyecto `resiliencia` depende de `api`, `ui-escritorio` y `ui-movil`, y se ejecuta **al final** porque
detiene y recrea contenedores; usa `workers: 1` para no interferir con otras pruebas.

## Variables de entorno

Todas las URLs y valores salen de variables de entorno con valor por defecto:

| Variable | Por defecto |
|---|---|
| `E2E_SHELL_URL` | `http://localhost:4200` |
| `E2E_REMOTE_URL` | `http://localhost:4201` |
| `E2E_BFF_URL` | `http://localhost:8081` |
| `E2E_CLIENTES_URL` | `http://localhost:9001` |
| `E2E_LINEAS_URL` | `http://localhost:9002` |
| `E2E_COMPOSE_FILE` | `docker-compose.yml:docker-compose.prod.yml` |
| `E2E_VERSION` | `v0.1.0` |

## Estructura

```
e2e/
  playwright.config.ts      # 4 proyectos: api, ui-escritorio, ui-movil, resiliencia
  src/
    entorno.ts             # URLs y ayudantes de docker compose
    datos.ts               # datos semilla y textos esperados (única fuente)
    fixtures.ts            # fixture automática "sin errores" (guía §8)
    ayudantes.ts           # esperarProblema, esUuid
    paginas/consumo.pagina.ts  # page object de "Mi consumo"
  tests/
    api/                   # contratos de la API (ms-clientes, ms-lineas, bff, operación)
    ui/                    # interfaz, selector, navegación, accesibilidad, responsive, simulados
    resiliencia/           # degradación, circuit breaker, cliente caído, remote caído
```
