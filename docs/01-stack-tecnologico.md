# 01 · Stack tecnológico (versiones verificadas)

> Verificado el **2026-12-15** contra npm, Maven Central (`repo1.maven.org`) y `start.spring.io/actuator/info`,
> y **probado en la práctica** en el paso 0 → ver [10 · Hallazgos](10-hallazgos-paso-0.md).
> Antes de generar código, vuelve a comprobarlo con los comandos del final.

## Entorno local

| Herramienta | Versión instalada | Nota |
|---|---|---|
| JDK | OpenJDK **25.0.4** | LTS actual |
| Gradle | ❌ no instalado | Usaremos el **Gradle Wrapper** (`./gradlew`, Gradle **9.9.4**) que genera Spring Initializr: no hace falta instalarlo |
| Node.js | **24.18.0** (npm 11.16) | LTS, compatible con Angular 22 |
| Angular CLI | **22.3.0** | |
| Docker | **29.9.3** | Para `docker compose` |

## Backend

| Pieza | Versión | Por qué |
|---|---|---|
| Java | **25** (LTS) | Records, sealed interfaces, pattern matching en `switch`, virtual threads |
| Build | **Gradle 9.9.4** + Kotlin DSL (`build.gradle.kts`), multi-proyecto, versiones en `gradle/libs.versions.toml` | Builds incrementales y con caché; un solo `./gradlew build` para los 3 servicios. Plugins: `org.springframework.boot` 4.2.0 + `io.spring.dependency-management` 1.1.7 |
| Spring Boot | **4.2.0** | Última estable; versión por defecto en start.spring.io; soporta Java 17–27 |
| Spring Framework | 7.x (viene con Boot 4.2) | `RestClient`, `ProblemDetail`, API versioning, resiliencia nativa (`@Retryable`, `@ConcurrencyLimit`) |
| Spring Cloud (BOM) | **2026.0.0** | Compatible con Boot `>=4.2.0-M1 <4.3.0-M1` (según start.spring.io) |
| Spring Cloud CircuitBreaker | 5.1.0 (en el BOM) | `spring-cloud-starter-circuitbreaker-resilience4j` |
| Resilience4j | **2.4.0** (lo gestiona el BOM) | Circuit breaker + time limiter |
| springdoc-openapi | **3.3.0** | Línea 3.x = Spring Boot 4. La 3.3.0 está construida sobre Boot 4.2.0 ✅. Genera **OpenAPI 3.1.0** |
| Spring Cloud Contract | **5.0.3** ⚠️ | Ver riesgo abajo |
| JUnit | 6 / Jupiter (gestionado por Boot) | |
| Lombok | ❌ no lo usamos | Con `record` de Java no hace falta: menos magia, más fácil de explicar |

### ⚠️ Riesgo identificado: Spring Cloud Contract

- Spring Cloud Contract **salió del release train**: estaba en `2025.1.0` (versión 5.0.0) pero ya **no aparece** en
  `2025.1.5` ni en `2026.0.0`. Su última versión publicada es **5.0.3**, pensada para Spring Boot 4.0.
- Además, su repositorio se movió a **`spring-attic`** y está **archivado**. **Confirmado (2026-07-06, blog de Spring):**
  Spring **dejó de mantenerlo** y lo transfirió a su creador original, Marcin Grzejszczak, bajo un proyecto nuevo:
  **Stubborn.sh** (Apache 2.0). Spring no dará más actualizaciones ni siquiera en los release trains vigentes.
- **Stubborn.sh** publica en Maven Central con `groupId` **`sh.stubborn`** (p. ej. `stubborn-contract-starter-verifier`,
  `stubborn-contract-starter-stub-runner`, plugin Gradle **`sh.stubborn.contract`**). Última versión: **0.2.5**
  (2026-12-11), todavía **pre-1.0**. Trae un módulo `stubborn-contract-migration` para migrar.
- **Plan A:** plugin Gradle `org.springframework.cloud.contract` 5.0.3 + BOM `spring-cloud-contract-dependencies:5.0.3`.
- **Plan B** si fallaba: **Pact JVM** (contrato consumer-driven) o, como mínimo, prueba de contrato del lado consumidor
  con WireMock + validación del esquema OpenAPI.
- ✅ **Resultado del paso 0: el plan A funciona** con Boot 4.2 y Gradle 9.9, pero el **consumidor** necesita 2 ajustes:
  1. Fijar `spring-cloud-test-support:5.0.2` (el BOM 2026.0.0 lo sube a 5.1.0, que trae Maven Resolver 2.x y rompe Stub Runner).
  2. `testRuntimeOnly("io.projectreactor:reactor-core")` (Stub Runner lo necesita aunque la app sea MVC).

  Detalle en [10 · Hallazgos](10-hallazgos-paso-0.md).

## Frontend

| Pieza | Versión | Por qué |
|---|---|---|
| Angular | **22.3.x** (`@angular/core` 22.3.3) | Última versión mayor |
| `@angular-architects/native-federation` | **22.3.1** | Peer dependency: `@angular/build ~22.3.0` ✅. Trae `@softarc/native-federation-orchestrator` y usa `federation.config.mjs` (ESM) |
| Builder | `@angular/build` (esbuild/Vite) | Native Federation es la forma de hacer Module Federation sobre esbuild |
| Test runner | **Vitest 5** (runner por defecto de Angular desde v21; confirmado en `ng new` 22.3) | Reemplazó a Karma/Jasmine |
| Change detection | **Zoneless** (por defecto: `ng new` ya no instala `zone.js`) | Encaja con signals |
| TypeScript | **6.0** (lo instala `ng new`) | |
| Estilo de código | standalone, `signal`, `computed`, `inject()`, `@if/@for`, `provideHttpClient()` | Angular moderno |

### ¿Module Federation o Native Federation?

- **Module Federation** (concepto) nació en Webpack 5: cargar en runtime código compilado por *otra* app.
- Angular moderno compila con **esbuild**, no Webpack. **Native Federation** implementa el *mismo modelo mental*
  (host/remote, `exposes`, `shared`, `loadRemoteModule`) usando estándares del navegador (ES Modules + Import Maps).
- **Decisión:** Native Federation, porque es la implementación de Module Federation compatible con el builder esbuild de
  Angular; los conceptos de host, remote, exposes y shared son los mismos.

## Infra y calidad

| Pieza | Uso |
|---|---|
| Docker + docker compose | Levantar los 3 backends juntos |
| GitHub Actions | Compilar y correr pruebas backend (Gradle) y frontend (Vitest) |
| Spring Boot Actuator | `/actuator/health`, métricas y estado del circuit breaker |
| Datos | **En memoria** (sin base de datos) para ahorrar tiempo |

## Comandos para re-verificar versiones

```bash
# Frontend
npm view @angular/core version
npm view @angular-architects/native-federation version peerDependencies

# Backend: rango de compatibilidad Spring Cloud ↔ Spring Boot
curl -s https://start.spring.io/actuator/info | python3 -c \
 "import json,sys;b=json.load(sys.stdin)['bom-ranges'];print(b['spring-cloud'])"

# Última versión de Gradle
curl -s https://services.gradle.org/versions/current | grep '"version"'

# Última versión de un artefacto en Maven Central (Gradle descarga de ahí: repositories { mavenCentral() })
curl -s https://repo1.maven.org/maven2/org/springdoc/springdoc-openapi-starter-webmvc-ui/maven-metadata.xml | grep '<release>'
```

> Nota: `search.maven.org` devuelve índices desactualizados (decía Boot 3.5.3). Usa `repo1.maven.org/.../maven-metadata.xml`.

## Decisión: ¿Spring Cloud Contract o Stubborn.sh?

| | Spring Cloud Contract 5.0.3 | Stubborn.sh 0.2.5 |
|---|---|---|
| Mantenimiento | ❌ Abandonado por Spring (archivado) | ✅ Activo (mismo autor original) |
| Madurez | Muy maduro, muy documentado | Nuevo, versión 0.x |
| Probado en este proyecto | ✅ Funciona con 2 ajustes ([10](10-hallazgos-paso-0.md)) | ❌ Sin probar |
| Adopción y documentación | Ampliamente conocido | Comunidad aún pequeña |

**Decisión actual: Spring Cloud Contract 5.0.3** (validado; los conceptos son idénticos en ambos).
**A futuro:** migrar a Stubborn.sh (o Pact) cuando llegue a una versión estable, porque una
librería sin mantenimiento no recibe parches de seguridad ni compatibilidad con nuevas versiones de Spring Boot.
