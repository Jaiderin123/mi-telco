# 08 · CI/CD, despliegue y observabilidad

## 1. docker-compose (backends)

Como el backend es un **build Gradle multi-proyecto**, se usa **un solo `Dockerfile`** en `backend/`
(contexto = todo el build) que recibe el nombre del servicio como argumento:

```dockerfile
# backend/Dockerfile
FROM eclipse-temurin:25-jdk AS build
ARG SERVICE
WORKDIR /app
COPY . .
RUN ./gradlew --no-daemon :${SERVICE}:bootJar -x test

FROM eclipse-temurin:25-jre
ARG SERVICE
WORKDIR /app
COPY --from=build /app/${SERVICE}/build/libs/${SERVICE}-*-SNAPSHOT.jar app.jar
ENTRYPOINT ["java", "-jar", "app.jar"]
```

> `bootJar` genera el jar ejecutable (el `-plain.jar` que también aparece en `build/libs` es el no ejecutable; por eso el
> `COPY` filtra por `-SNAPSHOT.jar`). Alternativa sin Dockerfile: `./gradlew :ms-clientes:bootBuildImage` (Buildpacks).

```yaml
# docker-compose.yml
services:
  ms-clientes:
    build: { context: ./backend, args: { SERVICE: ms-clientes } }
    ports: ["9001:9001"]
  ms-lineas:
    build: { context: ./backend, args: { SERVICE: ms-lineas } }
    ports: ["9002:9002"]
  bff-consumo:
    build: { context: ./backend, args: { SERVICE: bff-consumo } }
    ports: ["8081:8081"]
    environment:
      MS_CLIENTES_URL: http://ms-clientes:9001     # nombre del servicio = DNS interno de Docker
      MS_LINEAS_URL:   http://ms-lineas:9002
    depends_on: [ms-clientes, ms-lineas]
```

Agrega un `backend/.dockerignore` con `**/build` y `.gradle` para no copiar artefactos locales a la imagen.

```bash
docker compose up --build -d
curl localhost:8081/bff/consumo/1        # repetir varias veces: a veces degradado
docker compose stop ms-lineas            # demo: el BFF sigue respondiendo con consumoDisponible=false
```

## 2. GitHub Actions

```yaml
# .github/workflows/ci.yml
name: CI
on:
  push:
    branches: [main]
  pull_request:

jobs:
  backend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: backend
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-java@v5
        with: { distribution: temurin, java-version: '25' }
      - uses: gradle/actions/setup-gradle@v5        # cache de Gradle y reportes de build
      # compila, corre unitarias, pruebas de contrato del productor (contractTest)
      # y las del consumidor (bff-consumo:test depende de ms-clientes:publishToMavenLocal)
      - run: ./gradlew build

  frontend:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        app: [shell, mf-consumo]
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 24
          cache: npm
          cache-dependency-path: frontend/${{ matrix.app }}/package-lock.json
      - run: npm ci
        working-directory: frontend/${{ matrix.app }}
      - run: npx ng test --watch=false
        working-directory: frontend/${{ matrix.app }}
      - run: npx ng build
        working-directory: frontend/${{ matrix.app }}
```

> Verifica las versiones mayores vigentes de las *actions* (`checkout`, `setup-java`, `setup-gradle`, `setup-node`) al crear el archivo.

**Claves del pipeline:**
- Las pruebas de contrato **son parte del pipeline**: si el productor rompe el contrato, su build falla antes de desplegar.
- Jobs en paralelo (backend / frontend) y `matrix` para cada microfrontend.
- Cache de Gradle (`gradle/actions/setup-gradle`) y de npm para acelerar.
- Las pruebas de contrato y de resiliencia corren **en cada PR** (forman parte de `./gradlew build`).

## 2b. Simulación de producción (CD con ambientes)

Sin nube: los "servidores" son el propio runner de GitHub Actions. Lo que sí es real: **imágenes versionadas en un
registry**, **ambientes con reglas**, **aprobación manual para producción** y **smoke tests** después de cada despliegue.

```mermaid
flowchart LR
    PR["PR → develop/main"] --> CI["ci<br/>build + tests + contratos"]
    D["push develop"] --> CI2["ci"] --> IMG["build-images<br/>→ ghcr.io/jaiderin123/mi-telco-*:develop"] --> STG["deploy-staging<br/>environment: staging<br/>compose up + smoke tests"]
    T["tag v*.*.* en main"] --> CI3["ci"] --> IMG2["build-images<br/>→ :vX.Y.Z y :latest"] --> APR{{"Aprobación manual<br/>(environment: production)"}} --> PRD["deploy-production<br/>compose up + smoke tests"]
```

| Pieza | Implementación |
|---|---|
| **Registry** | GitHub Container Registry (GHCR), gratis en repos públicos. Login con `GITHUB_TOKEN` (`permissions: packages: write`) |
| **Imágenes** | `ghcr.io/jaiderin123/mi-telco-ms-clientes`, `-ms-lineas`, `-bff-consumo` (y `-shell`, `-mf-consumo` servidas con nginx). Tags: SHA del commit + `develop` o `vX.Y.Z` |
| **Ambientes de GitHub** | `staging` (sin aprobación, solo desde `develop`) y `production` (**required reviewer**: tú; solo tags `v*`) |
| **Configuración por ambiente** | Variables del *environment* (p. ej. `APP_ENV`, retraso máximo de ms-lineas) → igual que Parameter Store en AWS |
| **Deploy** | `docker-compose.prod.yml` (solo cambia `build` por `image`) sobre el compose base: `VERSION=<tag> docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --no-build --wait` (no se recompila: **se despliega exactamente lo que se probó**). Los pasos están en la acción compuesta `.github/actions/desplegar` |
| **Smoke tests** | Script `scripts/smoke-test.sh`: health de los 3 servicios, `GET /bff/consumo/1` = 200, apagar `ms-lineas` → `consumoDisponible:false` en ≤ 3 s, shell sirve `/` y el remote sirve `remoteEntry.json` |
| **Rollback (demo)** | Re-ejecutar el job de deploy con el tag anterior (`workflow_dispatch` con input `version`) |

Esquema del job de producción:

```yaml
deploy-production:
  needs: build-images
  if: startsWith(github.ref, 'refs/tags/v')
  runs-on: ubuntu-latest
  environment:
    name: production            # ← GitHub pausa aquí hasta que el reviewer apruebe
    url: http://localhost:4200
  steps:
    - uses: actions/checkout@v5
    - run: echo "${{ secrets.GITHUB_TOKEN }}" | docker login ghcr.io -u ${{ github.actor }} --password-stdin
    - run: docker compose -f docker-compose.prod.yml pull && docker compose -f docker-compose.prod.yml up -d
      env: { VERSION: "${{ github.ref_name }}" }
    - run: ./scripts/smoke-test.sh
```

> **Principio:** se construye una sola vez, se publican imágenes inmutables por versión y se promueve la misma imagen de
> staging a producción con aprobación manual; después de cada deploy corren smoke tests. En AWS cambiaría el destino
> (ECS en vez del runner), pero el flujo sería el mismo.

> **Estado: implementado** en `.github/workflows/ci.yml` (CI, reutilizable con `workflow_call`) y `.github/workflows/cd.yml`
> (imágenes en GHCR, `deploy-staging` en push a `develop`, `deploy-production` en tags `v*` con aprobación y
> `rollback-production` con `workflow_dispatch`). Para el rollback, ejecutar el workflow **sobre un tag `v*`** (el environment
> `production` solo admite tags) e indicar en `version` la versión ya publicada que se quiere restaurar.

## 3. Observabilidad

| Pilar | En el proyecto | En producción |
|---|---|---|
| **Health** | `/actuator/health` (incluye estado del circuit breaker) | Liveness/readiness probes, health checks del balanceador |
| **Métricas** | `/actuator/metrics`, `/actuator/circuitbreakers` | Micrometer → Prometheus/Grafana o CloudWatch |
| **Logs** | Log `WARN` en cada fallback con `clienteId` y causa | Logs estructurados (JSON) centralizados |
| **Trazas** | — (mención) | Micrometer Tracing + OpenTelemetry: ver el request shell → BFF → MS con un mismo `traceId` |

> ⚠️ Un fallback silencioso es peligroso: si siempre se degrada y nadie se entera, el negocio pierde funcionalidad. Por eso
> el fallback se loguea y el estado del circuit breaker se expone como métrica para alertar.

## 4. ¿Cómo se desplegaría en AWS? (solo conceptual)

```mermaid
flowchart LR
    U([Usuario]) --> CF["CloudFront"]
    CF --> S3a["S3: shell"]
    CF --> S3b["S3: mf-consumo"]
    U --> APIGW["API Gateway / ALB"]
    APIGW --> BFF["ECS Fargate: bff-consumo"]
    BFF --> MS1["ECS Fargate: ms-clientes"]
    BFF --> MS2["ECS Fargate: ms-lineas"]
    BFF -.-> CW["CloudWatch<br/>logs + métricas"]
```

- **Frontends**: archivos estáticos en **S3 + CloudFront**; cada microfrontend en su propio *bucket/prefijo* → despliegue independiente.
  El `federation.manifest.json` apunta a la URL de CloudFront de cada remote por ambiente.
- **Backends**: contenedores en **ECS Fargate** (o EKS) detrás de **ALB/API Gateway**; imágenes en **ECR**.
- **Configuración/secretos**: Parameter Store / Secrets Manager.
- **Stubs de contrato**: repositorio de artefactos (CodeArtifact).
