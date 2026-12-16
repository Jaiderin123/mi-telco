# 09 · Plan de trabajo

> Prioriza que **funcione** y que el código sea **claro y explicable**. Datos en memoria.
> Al final de cada paso: documentar brevemente **qué se hizo y por qué**.

## Prioridades

| Prioridad | Bloque | Pasos | Por qué primero |
|---|---|---|---|
| 🔴 P1 | MS Clientes + MS Líneas + BFF Consumo con Swagger y resiliencia | 1 → 4 | El núcleo del sistema: composición y resiliencia |
| 🟠 P2 | Shell + remote "Mi Consumo" consumiendo el BFF | 6 → 8 | Cubre microfrontends / Module Federation |
| 🟡 P3 | Contrato + docker-compose + GitHub Actions + README | 5, 9, 10, 11 | Cierra "calidad e integración" |
| ⚪ Extra | ms-facturas, bff-facturacion, mf-facturas | — | Solo si sobra tiempo |

## Pasos y criterio de "listo"

### 🔴 Backend

- [x] **0. Spike de versiones** — ✅ Hecho el 2026-12-15. Todo el stack funciona; Spring Cloud Contract requiere 2 ajustes
      en el consumidor y Vitest un ajuste de `buildTarget`. Se mantiene el plan A. Ver [10 · Hallazgos](10-hallazgos-paso-0.md).
- [ ] **1. ms-clientes (9001)** — `GET /clientes/{id}` devuelve el JSON; `404` con ProblemDetail; Swagger UI abre.
- [ ] **2. ms-lineas (9002)** — `GET /clientes/{id}/lineas`; tarda 0–4 s aleatorio (configurable).
- [ ] **3. bff-consumo (8081)** — combina ambos; calcula `%`; con ms-lineas apagado responde `consumoDisponible:false`
      en ≤ ~2 s; con ms-clientes apagado responde `503` ProblemDetail; CORS para 4200/4201.
- [ ] **4. Transversal** — springdoc en los 3; `@RestControllerAdvice` + ProblemDetail en los 3; pruebas unitarias del dominio.
- [ ] **5. Contrato** — YAML en ms-clientes; `./gradlew :ms-clientes:publishToMavenLocal` genera e instala stubs; `./gradlew :bff-consumo:test` con Stub Runner pasa.

### 🟠 Frontend

- [ ] **6. shell (4200)** — header, menú, ruta `/consumo` que carga el remote; aviso si el remote no está.
- [ ] **7. mf-consumo (4201)** — funciona solo (en 4201) **y** dentro del shell; barra de %; aviso amigable si degradado.
- [ ] **8. Prueba** — `ng test --watch=false` pasa (caso degradado como mínimo).

### 🟡 Extra

- [ ] **9. docker-compose** — `docker compose up --build` levanta los 3 backends; demo de apagar ms-lineas.
- [ ] **10. GitHub Actions + CD** — workflow `ci` verde (productor → consumidor; matrix frontend); imágenes en GHCR;
      deploy a `staging` desde `develop` y a `production` desde tag `v*` (con aprobación) + smoke tests
      ([08 §2b](08-ci-cd-y-despliegue.md)). Al final: marcar el job `ci` como **check obligatorio** en la protección de
      `main` y `develop`.
- [ ] **11. README** — arquitectura, puertos, cómo correr todo.

## Puertos

| Servicio | Puerto | URL útil |
|---|---|---|
| shell | 4200 | http://localhost:4200 |
| mf-consumo | 4201 | http://localhost:4201 · `/remoteEntry.json` |
| bff-consumo | 8081 | http://localhost:8081/swagger-ui.html |
| ms-clientes | 9001 | http://localhost:9001/swagger-ui.html |
| ms-lineas | 9002 | http://localhost:9002/swagger-ui.html |
| stub ms-clientes (tests) | 9101 | solo en pruebas |

## Riesgos y dependencias

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Spring Cloud Contract fuera del release train y archivado (`spring-attic`) | ~~Paso 5 podría no funcionar~~ ✅ Mitigado: funciona con 2 ajustes | Fijar `spring-cloud-test-support:5.0.2` + `reactor-core` en tests. Al subir Spring Cloud, re-verificar |
| Native Federation + Angular 22: config del builder | ~~Shell no carga el remote~~ ✅ Mitigado: probado en Chrome | Schematic `ng add` con versión fijada `22.3.1`; config nueva `.mjs` + `fromPackageJson()` |
| Remote caído deja la ruta en blanco | Mala UX | Fallback en `loadChildren` (paso 6) |
| `ng test` con builder de federación | Aviso / posible fallo de build en tests | `"buildTarget": "<app>:esbuild:development"` en el target `test` |
| CORS entre 4200/4201 y 8081 | El navegador bloquea las llamadas | Config CORS en el BFF desde el paso 3 |
| Tiempo | No llegar a todo | Orden P1 → P2 → P3; mejor P1 sólido que todo a medias |

## Guion de demo (3 minutos)

1. Abrir `localhost:4200` → menú → "Mi Consumo" (el shell carga el remote en runtime).
2. Mostrar barra de %, cliente 2 en "crítico".
3. Refrescar hasta que salga el aviso (ms-lineas tardó > 2 s) → explicar timeout + fallback.
4. `docker compose stop ms-lineas` → varias peticiones → el circuito se abre → `/actuator/circuitbreakers`.
5. Abrir Swagger del BFF → contrato publicado.
6. Mostrar el YAML del contrato y el pipeline verde.
