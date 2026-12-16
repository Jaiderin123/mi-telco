# 11 · Hallazgos del paso 0 (spike de versiones)

> Ejecutado el **2026-12-15** en una carpeta temporal, **sin** crear aún los proyectos reales.
> Objetivo: confirmar que el stack de [01](01-stack-tecnologico.md) funciona junto **en la práctica**, no solo en papel.

## Resumen

| # | Validación | Resultado |
|---|---|---|
| 1 | Gradle 9.9.4 + Java 25 + Boot 4.2.0 (multi-proyecto, un wrapper) | ✅ `./gradlew build` en verde, **sin** avisos de deprecación de Gradle |
| 2 | Spring Cloud 2026.0.0 + CircuitBreaker Resilience4j | ✅ Resuelve y arranca |
| 3 | springdoc 3.3.0 | ✅ Swagger UI, `/v3/api-docs` (**OpenAPI 3.1.0**), `/v3/api-docs.yaml` |
| 3b | `ProblemDetail` en 404 | ✅ `Content-Type: application/problem+json` |
| 4a | Spring Cloud Contract: plugin Gradle + **productor** | ✅ Genera y corre las pruebas, crea `*-stubs.jar`, publica en `~/.m2` |
| 4b | Spring Cloud Contract: **consumidor** (Stub Runner) | ⚠️ **Falla de entrada; funciona con 2 ajustes** (ver abajo) |
| 5 | Resilience4j: timeout 2 s, circuit breaker, fallback | ✅ Medido (ver abajo) |
| 6 | Angular 22.3 + Native Federation 22.3.1 | ✅ `ng add` OK, builds OK, el shell carga el remote en runtime (probado en Chrome headless) |
| 7 | Vitest (runner por defecto) en un proyecto federado | ⚠️ Funciona; hay que ajustar el `buildTarget` para quitar un aviso |

**Decisión: se mantiene el plan A (Spring Cloud Contract)**, con los ajustes documentados. No hace falta Pact.

---

## Backend

### ✅ Productor (`ms-clientes`)

- La carpeta de contratos es **`src/contractTest/resources/contracts/`** y la clase base va en **`src/contractTest/java/`** (confirmado).
- El plugin agrega estas tareas, que corren dentro de `build`: `copyContracts` → `generateClientStubs` → `verifierStubsJar` →
  `generateContractTests` → `contractTest`.
- 2 contratos (200 y 404) generaron 2 pruebas JUnit y las 2 pasaron.
- **Prueba negativa:** renombrar `nombre` → `nombreCompleto` en el record hace **fallar `contractTest`** → el contrato protege de verdad.

### ⚠️ Consumidor (`bff-consumo`): 2 problemas encontrados y resueltos

**Problema 1 — choque de versiones de Maven Resolver**

```
ClassNotFoundException: org.eclipse.aether.impl.DefaultServiceLocator$ErrorHandler
```

- **Causa** (encontrada con `./gradlew :bff-consumo:dependencyInsight --dependency org.apache.maven.resolver:maven-resolver-api`):
  el BOM de **Spring Cloud 2026.0.0 sube `spring-cloud-test-support` a la 5.1.0**, que trae Maven Resolver **2.0.25**.
  Stub Runner 5.0.3 fue compilado contra Resolver **1.9.27**, y en la 2.x esa clase ya no existe.
  Es consecuencia directa de que Contract **salió del release train**: nadie probó la combinación.
- **Solución:** fijar `spring-cloud-test-support` en la versión que pide Contract:

```kotlin
dependencyManagement {
    imports {
        mavenBom("org.springframework.cloud:spring-cloud-dependencies:2026.0.0")
        mavenBom("org.springframework.cloud:spring-cloud-contract-dependencies:5.0.3")
    }
    // Spring Cloud 2026.0.0 sube test-support a 5.1.0 (Maven Resolver 2.x) y rompe Stub Runner 5.0.3
    dependencies { dependency("org.springframework.cloud:spring-cloud-test-support:5.0.2") }
}
```

**Problema 2 — falta Reactor**

```
NoClassDefFoundError: reactor/core/publisher/Flux  (StubRunnerReactiveDiscoveryClient)
```

- **Causa:** Stub Runner trae una integración con *service discovery* reactivo que Spring inspecciona al arrancar.
  Nuestra app es MVC (no reactiva) y no tiene Reactor. `stubrunner.cloud.enabled=false` **no alcanza**: la clase se
  inspecciona igual.
- **Solución:** agregar Reactor **solo para pruebas** (la versión la gestiona el BOM de Boot):

```kotlin
testRuntimeOnly("io.projectreactor:reactor-core") // Stub Runner lo necesita aunque la app no sea reactiva
```

Con ambos ajustes: Stub Runner levanta `ms-clientes` stub en el puerto 9101 con 2 mappings, y las pruebas de contrato del
consumidor pasan (200 y 404 → `ClienteNoEncontradoException`). `./gradlew clean build` desde la raíz respeta el orden
**productor → `publishToMavenLocal` → consumidor** gracias al `dependsOn`.

### ✅ Resiliencia medida (ms-lineas falso con latencia controlada)

| Escenario | Resultado medido |
|---|---|
| ms-lineas responde en 100 ms | `Disponibles` |
| ms-lineas tarda 3,5 s | Fallback en **2001 ms** → `NoDisponibles(TimeoutException)` |
| 5 llamadas lentas seguidas | Circuito **OPEN** (tasa de fallo 80 % > 50 %) |
| Llamada con circuito abierto | Fallback en **0 ms** → `NoDisponibles(CallNotPermittedException)` |

Confirma que la configuración por propiedades `resilience4j.timelimiter.instances.lineas.*` y
`resilience4j.circuitbreaker.instances.lineas.*` aplica al `CircuitBreakerFactory.create("lineas")` de Spring Cloud.

### Otros detalles backend

- Initializr genera `spring-boot-starter-webmvc` y starters de test por módulo (`spring-boot-starter-webmvc-test`, etc.). Confirmado.
- `ProblemDetail` devuelto desde un `@ExceptionHandler` propio **no** incluye `instance` automáticamente
  (respuesta real: `{"detail":"No existe el cliente 99","status":404,"title":"Cliente no encontrado"}`).
  Si se quiere, se setea a mano con `pd.setInstance(URI.create(request.getRequestURI()))`.
- Aviso (no bloqueante) en pruebas: *"Mockito is currently self-attaching…"* (Java 25 restringe agentes dinámicos).
  Se puede ignorar en la práctica.
- Gradle sugiere activar *configuration cache*; opcional.

---

## Frontend

### ✅ Valores por defecto de Angular 22 (confirmados con `ng new`)

| Qué | Valor |
|---|---|
| Runner de pruebas | **Vitest 5** (builder `@angular/build:unit-test`) |
| Change detection | **Zoneless** (no hay `zone.js` en `package.json`) |
| TypeScript | **6.0** |

### ⚠️ Native Federation 22.3.1 genera una configuración distinta a la de tutoriales viejos

| Antes (tutoriales) | Ahora (lo que genera `ng add` 22.3.1) |
|---|---|
| `federation.config.js` con `require` | **`federation.config.mjs`** (ESM, `import`/`export default`) |
| `shared: { ...shareAll({ singleton, strictVersion }) }` | **`shared: fromPackageJson().patch(['@angular/*'], { includeSecondaries: { keepAll: true } })`** |
| — | Bloque `features: { denseChunking, denseExternals, strictImports }` |
| `initFederation('federation.manifest.json')` | `initFederation('federation.manifest.json', { hostRemoteEntry: { url: './remoteEntry.json' } })` |
| — | Nueva dependencia `@softarc/native-federation-orchestrator` |
| — | En `angular.json`: `build`/`serve` usan `@angular-architects/native-federation:build`, que envuelve los targets `esbuild` y `serve-original` |

- El remote viene exponiendo `'./Component'`; lo cambiamos a `'./routes': './src/app/consumo.routes.ts'`.
- `loadRemoteModule('mf-consumo', './routes')` (firma corta) **sigue existiendo** ✅.
- Documentación vigente: `native-federation.com/docs/v4/angular-adapter/configuration/`.

### ✅ Integración real shell ↔ remote

- `http://localhost:4201/remoteEntry.json` → `name: mf-consumo`, `exposes: ['./routes']`, 6 paquetes compartidos.
- El dev server del remote responde con `Access-Control-Allow-Origin: *` (por eso el shell en 4200 puede cargarlo).
- Chrome headless en `http://localhost:4200/consumo` renderizó el header del shell **y** el componente del remote
  (con `signal` + `computed` funcionando).
- **Con el remote apagado:** el shell **no se cae** (el header se ve), pero la ruta `/consumo` queda **vacía y sin
  mensaje** → hay que agregar el fallback "Módulo no disponible" (ya previsto en [06](06-frontend.md)).

### ⚠️ Vitest en un proyecto federado

`ng test` pasa, pero avisa:

```
The 'buildTarget' is configured to use '@angular-architects/native-federation:build', which is not supported.
```

**Solución:** apuntar las pruebas al target esbuild interno, en `angular.json`:

```json
"test": {
  "builder": "@angular/build:unit-test",
  "options": { "buildTarget": "mf-consumo:esbuild:development" }
}
```

Con eso: sin avisos, 3 pruebas en verde en < 1 s.

---

## Hallazgos al crear el esqueleto real (ola 0)

| Hallazgo | Solución aplicada |
|---|---|
| El plugin de Contract **falla si no hay contratos** (`copyContracts`: *make sure that the contracts were defined*) | `failOnNoContracts = false` **temporal** en `ms-clientes`, marcado para quitarse al agregar los contratos |
| `ng generate environments` pone los `fileReplacements` en el target `build`, que con Native Federation es solo un **envoltorio**: el reemplazo **no se aplicaba** | Movidos al target `esbuild` (configuración `development`). Verificado: el bundle de desarrollo usa `environment.development.ts` y el de producción `environment.ts` |
| `ng test` con el builder de federación (ya visto en el spike) | `test.options.buildTarget = <app>:esbuild:development` en ambas apps: 0 avisos |
| Con el perfil `docker`, `logging.structured.format.console: ecs` | Verificado: los logs salen en JSON ECS |

## Actualización: estado de Spring Cloud Contract

Investigado después del spike: el README del repositorio archivado y el blog de Spring (2026-07-06) confirman que
**Spring dejó de mantener Spring Cloud Contract** y lo transfirió a **Stubborn.sh** (`sh.stubborn`, v0.2.5, pre-1.0).
Eso explica los dos problemas del consumidor: el resto del ecosistema Spring sigue avanzando y Contract 5.0.3 quedó congelado.
Decisión y comparación en [01](01-stack-tecnologico.md#decisión-spring-cloud-contract-o-stubbornsh).
