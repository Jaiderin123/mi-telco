# 12 · Especificación funcional y técnica (fuente única de verdad)

> Este documento **manda** sobre cualquier otro cuando haya diferencias. Todo lo que no esté aquí se decide con la
> política de la §10. Las reglas de configuración y mensajes de la §11 son **obligatorias** en todos los componentes. Versión de la especificación: **1.1** (MVP "Mi consumo").
> Antes de escribir código, leer la **§12 (trampas técnicas verificadas)**: evita errores conocidos de Boot 4 / Angular 22.

---

## 1. El negocio

**MiTelco** es un operador móvil ficticio. Sus clientes tienen una o varias **líneas** (postpago o prepago), cada una con
un **plan** que incluye una bolsa de datos y minutos. El portal de autogestión permite al cliente **ver su consumo del
mes** sin llamar al call center.

**Problema que resuelve:** el sistema de consumo (`ms-lineas`) es legado y **lento o inestable**. El portal debe seguir
siendo útil aunque ese sistema falle: siempre muestra al cliente sus datos y, si el consumo no está disponible, lo dice
con un mensaje amable en lugar de romperse.

**Personas:**

| Persona | Necesidad |
|---|---|
| Cliente postpago | Saber cuántos datos le quedan antes de fin de mes para no pagar excedentes |
| Cliente prepago | Saber si le conviene recargar |
| Equipo de operaciones | Enterarse cuando el sistema de consumo falla (logs y métricas), sin que el cliente lo sufra |

**Fuera de alcance (MVP):** login/autenticación, pagos, recargas, escritura de datos, base de datos real.
La "sesión" se simula con un **selector de cliente de demostración** en el shell (§6.1).

---

## 2. Glosario

| Término | Definición |
|---|---|
| Cliente | Titular del servicio. Se identifica por `id` numérico (string) |
| Documento | DNI peruano: exactamente 8 dígitos |
| Línea | Número móvil de 9 dígitos que empieza en `9` |
| Tipo de línea | `POSTPAGO` o `PREPAGO` |
| Plan | Nombre comercial del plan de la línea |
| Consumo | Datos usados/totales (GB) y minutos usados del ciclo actual |
| Respuesta degradada | Respuesta válida (HTTP 200) con menos información porque una dependencia no crítica falló |

---

## 3. Componentes, puertos y dueños

| Componente | Carpeta | Puerto | Paquete / proyecto |
|---|---|---|---|
| ms-clientes | `backend/ms-clientes` | 9001 | `com.mitelco.msclientes` |
| ms-lineas | `backend/ms-lineas` | 9002 | `com.mitelco.mslineas` |
| bff-consumo | `backend/bff-consumo` | 8081 | `com.mitelco.bffconsumo` |
| shell | `frontend/shell` | 4200 | proyecto Angular `shell` |
| mf-consumo | `frontend/mf-consumo` | 4201 | proyecto Angular `mf-consumo` |

Cada componente tiene **un único dueño** durante el desarrollo: nadie modifica una carpeta que no es suya.

---

## 4. Datos semilla (idénticos en todos los servicios)

### Clientes (`ms-clientes`)

| id | nombre | documento | email |
|---|---|---|---|
| `1` | Ana Quispe | 45879632 | ana.quispe@mitelco.dev |
| `2` | Luis Mamani | 70123456 | luis.mamani@mitelco.dev |
| `3` | Rosa Huamán | 10293847 | rosa.huaman@mitelco.dev |
| `4` | Carlos Rojas | 08765432 | carlos.rojas@mitelco.dev |

### Líneas (`ms-lineas`)

| clienteId | numero | tipo | plan | datosUsadosGB | datosTotalesGB | minutosUsados | % esperado | nivel UI |
|---|---|---|---|---|---|---|---|---|
| 1 | 987654321 | POSTPAGO | Postpago Ilimitado 69.90 | 18.5 | 40.0 | 320 | **46.3** | normal |
| 1 | 912345678 | PREPAGO | Prepago Recarga 10 | 2.1 | 3.0 | 45 | **70.0** | advertencia |
| 2 | 945612378 | POSTPAGO | Postpago Plus 49.90 | 9.5 | 10.0 | 120 | **95.0** | crítico |
| 4 | 956781234 | POSTPAGO | Plan Solo Voz 19.90 | 0.0 | 0.0 | 410 | **0.0** | normal |

Cliente `3` no tiene líneas. El id `99` no existe en ningún servicio (sirve para probar el 404).

---

## 5. Contratos de API

Convenciones comunes a los 3 servicios:

- JSON en `camelCase`. Números decimales como número JSON (no string).
- **Validación de `id`/`clienteId`:** debe cumplir `^[0-9]{1,10}$`; si no → `400` ProblemDetail `parametro-invalido`.
- **Errores:** siempre `ProblemDetail` (RFC 9457), `Content-Type: application/problem+json`, con `type`, `title`,
  `status`, `detail` e `instance` (= ruta de la petición).
- OpenAPI con springdoc: Swagger UI en `/swagger-ui.html`, spec en `/v3/api-docs`. `info.title` = `MiTelco · <servicio>`,
  `info.version` = `0.1.0`. Cada endpoint documenta sus respuestas de error.
- Actuator: exponer `health`, `info`, `metrics` (+ `circuitbreakers` en el BFF).
- **Correlación en los 3 servicios:** un filtro web lee `X-Correlation-Id` (o genera un UUID si no viene), lo pone en el
  MDC con la clave `correlationId`, lo devuelve en la respuesta y lo limpia del MDC al terminar.

### Catálogo de errores

| `type` | `title` | status | Cuándo |
|---|---|---|---|
| `https://mitelco.dev/errores/parametro-invalido` | Parámetro inválido | 400 | `id` no cumple el formato |
| `https://mitelco.dev/errores/cliente-no-encontrado` | Cliente no encontrado | 404 | El cliente no existe |
| `https://mitelco.dev/errores/servicio-no-disponible` | Servicio no disponible | 503 | Dependencia **crítica** caída (solo BFF) |
| `https://mitelco.dev/errores/error-interno` | Error interno | 500 | Cualquier excepción no controlada (sin stacktrace en la respuesta) |

`detail` en español, p. ej. `"No existe el cliente 99"`, `"El id 'abc' no es válido: debe ser numérico"`.

### 5.1 `ms-clientes` — `GET /clientes/{id}`

`200`:
```json
{ "id": "1", "nombre": "Ana Quispe", "documento": "45879632", "email": "ana.quispe@mitelco.dev" }
```
Errores: `400`, `404`.

### 5.2 `ms-lineas` — `GET /clientes/{clienteId}/lineas`

`200`:
```json
[
  { "numero": "987654321", "tipo": "POSTPAGO", "plan": "Postpago Ilimitado 69.90",
    "datosUsadosGB": 18.5, "datosTotalesGB": 40.0, "minutosUsados": 320 }
]
```
- `ms-lineas` **no valida** si el cliente existe: cliente sin líneas o desconocido → `[]`. Error: `400` por formato.
- **Simulación de sistema legado** (configurable, propiedades del adaptador de entrada):

| Propiedad | Default | En pruebas | Efecto |
|---|---|---|---|
| `app.lineas.retraso-maximo` (env `LINEAS_RETRASO_MAXIMO`) | `4s` | `0s` | Retraso aleatorio uniforme entre 0 y este valor en cada llamada |
| `app.lineas.tasa-fallo` (env `LINEAS_TASA_FALLO`) | `0.0` | `0.0` | Probabilidad (0–1) de responder `500` `error-interno` (para demostrar el circuit breaker) |

### 5.3 `bff-consumo` — `GET /bff/consumo/{clienteId}`

**Orquestación:** 1) `ms-clientes` (crítico) → 2) `ms-lineas` (no crítico) → 3) componer.

`200` normal:
```json
{
  "cliente": { "id": "1", "nombre": "Ana Quispe", "documentoEnmascarado": "****9632" },
  "consumoDisponible": true,
  "mensaje": null,
  "lineas": [
    { "numero": "987654321", "tipo": "POSTPAGO", "plan": "Postpago Ilimitado 69.90",
      "datosUsadosGB": 18.5, "datosTotalesGB": 40.0, "porcentajeDatosUsados": 46.3, "minutosUsados": 320 }
  ]
}
```

`200` degradado (ms-lineas lento > 2 s, error, o circuito abierto):
```json
{
  "cliente": { "id": "1", "nombre": "Ana Quispe", "documentoEnmascarado": "****9632" },
  "consumoDisponible": false,
  "mensaje": "Tu consumo no está disponible en este momento. Inténtalo en unos minutos.",
  "lineas": []
}
```

| Situación | Respuesta |
|---|---|
| `clienteId` inválido | `400` (el BFF valida **antes** de llamar a nadie) |
| ms-clientes responde 404 | `404` `cliente-no-encontrado` |
| ms-clientes caído / 5xx / timeout (2 s) | `503` `servicio-no-disponible` (sin fallback: dependencia crítica) |
| ms-lineas OK | `200` normal (cliente sin líneas → `lineas: []`, `consumoDisponible: true`, `mensaje: null`) |
| ms-lineas falla / > 2 s / circuito abierto | `200` degradado + log `WARN` con `clienteId` y causa |

**Privacidad:** el BFF **no** expone `email` y enmascara el documento (`"****"` + últimos 4 dígitos).

**Resiliencia** (valores de [05 §6](05-backend.md), ya validados en [10](10-hallazgos-paso-0.md)): TimeLimiter 2 s,
circuit breaker `lineas` (COUNT_BASED 10, mínimo 5, umbral 50 %, lentitud ≥ 2 s al 50 %, 10 s abierto, 3 en half-open),
`readTimeout` HTTP 2 s en ambos clientes. Sin reintentos.

**Health:** el estado del circuit breaker se ve en `/actuator/health` (`management.health.circuitbreakers.enabled: true`,
`register-health-indicator: true`) pero **no** lo pone en DOWN (`allow-health-indicator-to-fail: false`): degradar es
un comportamiento esperado y el BFF sigue sano aunque ms-lineas esté caído.

**Correlación:** además del filtro común (§5), el BFF **propaga** `X-Correlation-Id` en las llamadas a ambos
microservicios (ver trampa del MDC en otro hilo, §12.1).

**CORS:** permitir `GET` desde `http://localhost:4200` y `http://localhost:4201` (configurable, env `CORS_ORIGENES_PERMITIDOS`).

---

## 6. Frontend

Estilo común: **[guía visual (13)](13-guia-visual.md), obligatoria**: tokens `--mt-*`, tipografía Atkinson Hyperlegible
Next, medidor segmentado de 20 barras, patrón de mensajes de estado. SCSS, responsive (≥ 360 px).
Textos de UI en **español**. Accesibilidad: landmarks (`header`, `nav`, `main`), `role="status"` en avisos,
`role="progressbar"` con `aria-valuenow` en barras, foco visible.

### 6.1 `shell` (host, :4200)

- **Header:** marca "MiTelco" · navegación: **"Mi consumo"** (`/consumo`), **"Mis facturas"** (`/facturas`) ·
  **selector "Cliente de demostración"** con: `1 · Ana Quispe`, `2 · Luis Mamani`, `3 · Rosa Huamán`, `4 · Carlos Rojas`,
  `99 · Cliente inexistente`.
- El selector **actualiza el query param `cliente`** de la URL actual (p. ej. `/consumo?cliente=2`). La URL es el único
  canal de comunicación shell → remote. Sin `cliente` en la URL → se asume `1`.
- Rutas: `''` → redirige a `/consumo` · `/consumo` → `loadRemoteModule('mf-consumo', './routes')` ·
  `/facturas` → página local "Próximamente" · `**` → página "Página no encontrada".
- **Remote caído:** si `loadRemoteModule` falla, mostrar página local "El módulo no está disponible en este momento"
  con botón **"Reintentar"**, que recarga la página completa (`location.reload()` a través de un servicio inyectable,
  para poder probarlo). El shell nunca queda en blanco.
- `public/federation.manifest.json`: `{ "mf-consumo": "http://localhost:4201/remoteEntry.json" }`.

### 6.2 `mf-consumo` (remote, :4201)

- Expone `'./routes'` → `CONSUMO_ROUTES` (`src/app/consumo/consumo.routes.ts`). Ejecutado **solo** (en 4201) también
  funciona, mostrando la misma página.
- Lee `cliente` de `ActivatedRoute.queryParamMap` (convertido a signal con `toSignal`); por defecto `1`. Al cambiar el
  query param, vuelve a consultar mostrando "Cargando…"; si llegan respuestas fuera de orden, **gana la última
  selección** (`switchMap` o equivalente que cancele la petición anterior). "Reintentar" repite la consulta actual.
- URL del BFF por `InjectionToken` `BFF_CONSUMO_URL` (default `http://localhost:8081`).
- **Estados de la pantalla:**

| Estado | Qué se ve |
|---|---|
| Cargando | "Cargando tu consumo…" |
| OK | "Hola, {nombre}" · "Documento {documentoEnmascarado}" · una **fila por línea** dentro de un único panel (guía 13 §4.1) |
| OK sin líneas | Datos del cliente + "No tienes líneas registradas." |
| Degradado | Datos del cliente + aviso `role="status"` con el `mensaje` del BFF (fondo de advertencia) |
| 404 | "No encontramos al cliente {id}." |
| Error (400/503/red) | "No pudimos cargar tu información." + botón **"Reintentar"** |

- **Fila de línea:** número formateado `987 654 321` · etiqueta del tipo (`Postpago`/`Prepago`) · plan ·
  medidor · porcentaje · "{usados} GB de {totales} GB usados" · "{minutos} min". Si `datosTotalesGB == 0`: "Sin datos
  incluidos" **en lugar del medidor y del porcentaje**.
- **Formato de números** (convención es-PE, punto decimal): GB y porcentaje **siempre con 1 decimal**
  (`18.5 GB de 40.0 GB usados`, `46.3 %`, con espacio antes de `%`); minutos enteros (`320 min`). Una sola función pura
  de formateo, probada.
- **Medidor:** nivel por `porcentajeDatosUsados`: `p < 70` normal · `70 ≤ p < 90` advertencia · `p ≥ 90` crítico.
  Texto `"46.3 %"`. Forma y colores según [13 §4.2](13-guia-visual.md#42-el-medidor-protagonista).
- Angular moderno: standalone, `signal`/`computed`, `input()`, `inject()`, `@if/@for/@switch`, `OnPush`,
  `provideHttpClient(withFetch())`.

---

## 7. Arquitectura interna (resumen obligatorio)

- **Backend:** hexagonal según [04](04-arquitectura-hexagonal.md): `domain` (records + reglas, **sin Spring**),
  `application/port/in|out` + `application/service` (sin anotaciones de Spring; se registran como `@Bean` en
  `infrastructure/config`), `infrastructure/adapter/in/web|out/memory|out/rest`. Reglas de negocio
  (porcentaje, enmascarado, decisión de degradar) en dominio/aplicación; resiliencia y HTTP en adaptadores.
- **Nombres:** conceptos de dominio en español (`Cliente`, `Linea`, `ConsultarConsumoUseCase`); sufijos técnicos en
  inglés (`Controller`, `Adapter`, `Port`, `UseCase`, `Service`, `Config`). Sin Lombok. Java `record` para modelos/DTOs.
- **Frontend:** carpeta por funcionalidad (`src/app/consumo/…`), componentes presentacionales (inputs) separados de la
  página contenedora (estado + servicio).

---

## 8. Pruebas mínimas por componente

| Componente | Pruebas obligatorias |
|---|---|
| ms-clientes | Dominio/servicio (existe, no existe) · `@WebMvcTest` (200, 404, 400 con ProblemDetail) · **contratos** YAML 200, 404 y 400 (productor, Spring Cloud Contract) · filtro de correlación |
| ms-lineas | Servicio (con y sin líneas) · `@WebMvcTest` (200, `[]`, 400) · retraso respeta el máximo y tasa de fallo 1.0 → 500 (aleatoriedad inyectada, pruebas deterministas) · filtro de correlación |
| bff-consumo | Dominio: % (46.3, 70.0, 95.0, 0.0, tope 100), enmascarado · servicio con fakes (normal, degradado, 404, 503) · `@WebMvcTest` del controller (incluye 400) · adaptador de líneas contra servidor HTTP falso (timeout → degradado en ~2 s, circuito abierto → inmediato) · `X-Correlation-Id` llega a ambos servicios falsos · health `UP` con circuito abierto |
| shell | Renderiza header y navegación · el selector cambia el query param `cliente` · página de remote no disponible |
| mf-consumo | Medidor: 3 niveles y segmentos llenos (46.3→9, 70.0→14, 95.0→19) · página: OK, degradado, sin líneas, 404, error + reintentar (con `HttpTestingController`) · cambio de `cliente` vuelve a consultar · formato de número de línea y de GB/% |

Comandos: `./gradlew build` (desde `backend/`) y `npx ng test --watch=false` + `npx ng build` (en cada app).

---

## 9. Definición de "listo" (DoD) por componente

- [ ] Cumple esta especificación (contratos, textos, estados).
- [ ] Pruebas de la §8 en verde; build sin errores.
- [ ] Swagger UI muestra el endpoint con sus errores (backend).
- [ ] Sin código muerto, sin `TODO` sin explicar, sin secretos, sin datos fuera de la semilla.
- [ ] **Nada quemado en código:** configuración por variables de entorno, textos y mensajes en archivos centralizados, datos semilla en archivos de recursos (§11).
- [ ] Commits con Conventional Commits ([11](11-gitflow.md)) en su rama `feature/*`.
- [ ] Lista de **decisiones tomadas** fuera de la especificación (§10), para incluirla en la descripción del PR.

---

## 10. Política de decisiones

Cuando algo no esté definido aquí:

1. Buscar en los docs `01`–`13`. Si hay conflicto, **gana este documento** (y en lo visual, la guía 13). Los
   fragmentos de código de las guías `04`–`07` son **ilustrativos**: la especificación manda.
2. Si sigue sin estar definido, elegir la opción **más simple** que respete la arquitectura hexagonal, los contratos de
   la §5 y la experiencia de la §6; preferir estándares de Spring/Angular sobre soluciones propias.
3. **No** cambiar contratos de API, puertos, datos semilla ni textos de esta especificación. Si parece imprescindible,
   no improvisar: reportarlo como bloqueo.
4. Registrar cada decisión (qué, alternativas, por qué) en la lista de decisiones del PR.

---

## 11. Configuración, mensajes y buenas prácticas (obligatorio)

Principio: **ningún valor que pueda cambiar entre ambientes, ni ningún texto que vea un usuario, se escribe dentro de
la lógica.** Se sigue [The Twelve-Factor App](https://12factor.net/es/config): la configuración vive en el entorno.

### 11.1 Backend: configuración

- Todo en `src/main/resources/application.yml`, con **placeholders a variables de entorno y valor por defecto para
  desarrollo local**: `server.port: ${SERVER_PORT:9001}`.
- Leer configuración propia con **`@ConfigurationProperties` sobre `record`** + `@Validated` (nunca `@Value` disperso
  por el código). Ej.: `SimulacionLineasProperties(Duration retrasoMaximo, double tasaFallo)`,
  `ServiciosRemotosProperties(URI msClientesUrl, URI msLineasUrl, Duration timeout)`, `CorsProperties(List<String> origenesPermitidos)`.
- Los valores de resiliencia (timeouts, umbrales del circuit breaker) **solo** en `application.yml`, nunca en Java.
- **Perfiles:** sin perfil = desarrollo local · `docker` = docker-compose / CI (logs JSON) · pruebas: perfil `test` con
  `src/test/resources/application-test.yml` + `@ActiveProfiles("test")`, o `@TestPropertySource`. **Nunca** crear
  `src/test/resources/application.yml` (ver §12.1).
- Sin secretos en el repo. El MVP no tiene secretos; si los hubiera irían en variables de entorno / *secrets* de GitHub.

**Variables de entorno por servicio**

| Servicio | Variable | Default (local) | Uso |
|---|---|---|---|
| todos | `SPRING_PROFILES_ACTIVE` | *(vacío)* | `docker` en contenedores |
| todos | `LOG_LEVEL_APP` | `INFO` | Nivel de log del paquete `com.mitelco` |
| ms-clientes | `SERVER_PORT` | `9001` | Puerto |
| ms-lineas | `SERVER_PORT` | `9002` | Puerto |
| ms-lineas | `LINEAS_RETRASO_MAXIMO` | `4s` | Retraso aleatorio máximo (`Duration`) |
| ms-lineas | `LINEAS_TASA_FALLO` | `0.0` | Probabilidad de responder 500 |
| bff-consumo | `SERVER_PORT` | `8081` | Puerto |
| bff-consumo | `MS_CLIENTES_URL` | `http://localhost:9001` | URL base de ms-clientes |
| bff-consumo | `MS_LINEAS_URL` | `http://localhost:9002` | URL base de ms-lineas |
| bff-consumo | `HTTP_TIMEOUT` | `2s` | `readTimeout` de ambos clientes HTTP |
| bff-consumo | `LINEAS_TIMEOUT` | `2s` | TimeLimiter del circuit breaker `lineas` |
| bff-consumo | `CORS_ORIGENES_PERMITIDOS` | `http://localhost:4200,http://localhost:4201` | Orígenes CORS |

- En la raíz del repo, **`.env.example`** documenta todas las variables (se versiona); `.env` real **no** se versiona.
  docker-compose lee de ahí.

### 11.2 Backend: mensajes y textos

- **Todos** los textos para el usuario y los de `ProblemDetail` en `src/main/resources/messages.properties`
  (español, `spring.messages.basename=messages`, `spring.messages.fallback-to-system-locale=false`, locale por defecto `es`).
  Se resuelven con `MessageSource` en el adaptador de entrada (el dominio no conoce `MessageSource`).
- Claves con el formato `error.<tipo>.titulo` / `error.<tipo>.detalle` y `<funcionalidad>.<mensaje>`:

```properties
error.parametro-invalido.titulo=Parámetro inválido
error.parametro-invalido.detalle=El id ''{0}'' no es válido: debe ser numérico
error.cliente-no-encontrado.titulo=Cliente no encontrado
error.cliente-no-encontrado.detalle=No existe el cliente {0}
error.servicio-no-disponible.titulo=Servicio no disponible
error.servicio-no-disponible.detalle=No pudimos obtener los datos del cliente. Inténtalo más tarde.
error.error-interno.titulo=Error interno
error.error-interno.detalle=Ocurrió un error inesperado.
consumo.no-disponible=Tu consumo no está disponible en este momento. Inténtalo en unos minutos.
```

- La URI base de los `type` de error es configuración (`app.errores.base-uri: https://mitelco.dev/errores/`); los tipos
  se modelan como un `enum` (`TipoError.CLIENTE_NO_ENCONTRADO` → slug `cliente-no-encontrado`), no como strings sueltos.
- Los mensajes de **log** son técnicos (inglés o español, consistentes) y pueden estar en el código, pero **parametrizados**
  (`log.warn("ms-lineas no disponible clienteId={} causa={}", id, causa)`), nunca concatenados.

### 11.3 Backend: datos semilla

- Los datos de la §4 viven en **`src/main/resources/data/*.json`** (`clientes.json`, `lineas.json`) y el adaptador de
  salida en memoria los carga al arrancar (Jackson). No se escriben listas de datos dentro de clases Java.

### 11.4 Backend: logs

- Patrón de consola en local con `correlationId`; con perfil `docker`: `logging.structured.format.console: ecs`
  (JSON, incluye automáticamente el MDC → `correlationId`). `logging.level.com.mitelco: ${LOG_LEVEL_APP:INFO}`.

### 11.5 Frontend: configuración

- URL del BFF y demás valores por ambiente en **`src/environments/environment.ts`** (producción) y
  **`environment.development.ts`** (`ng serve`), con `fileReplacements` en `angular.json`. Se inyectan en la app
  mediante `InjectionToken` (`BFF_CONSUMO_URL` se provee con `environment.bffConsumoUrl`). Ningún componente ni servicio
  importa `environment` directamente salvo el archivo de providers.
- En Docker, la imagen del frontend recibe la URL como `ARG`/variable en el build. (Configuración *en runtime* con un
  `config.json` servido por nginx queda como mejora futura.)

### 11.6 Frontend: textos y catálogos

- Todos los textos de UI en un archivo central **por aplicación**, tipado y de solo lectura:
  `src/app/textos.ts` → `export const TEXTOS = { consumo: { cargando: 'Cargando tu consumo…', ... } } as const;`
  Los textos con variables son funciones: `` saludo: (nombre: string) => `Hola, ${nombre}` ``.
- Catálogos y valores de negocio en archivos de configuración propios, no en plantillas: lista de clientes de
  demostración del shell (`src/app/config/clientes-demo.ts`), umbrales de la barra (`70`, `90`) en
  `src/app/consumo/consumo.config.ts`, rutas como constantes.
- Colores, tipografía y espaciados solo como tokens `--mt-*` ([13 §7](13-guia-visual.md#7-implementación-de-los-tokens-en-dos-apps-independientes)); los componentes no usan colores literales.
- (Angular i18n con `$localize` queda como mejora futura; el archivo central facilita migrar.)

### 11.7 Calidad y estilo de código

- `.editorconfig` en la raíz (UTF-8, LF, 4 espacios en Java/Kotlin, 2 en TS/HTML/SCSS/JSON/YAML).
- Frontend: Prettier con la configuración que genera Angular CLI.
- Sin código comentado, sin `System.out.println` ni `console.log` (salvo el `console.error` del arranque de la federación).

---

## 12. Trampas técnicas verificadas (leer antes de programar)

Cada punto fue **comprobado en este repositorio** (classpath real o prueba). Ignorarlos produce errores de compilación o
comportamientos incorrectos difíciles de ver.

### 12.1 Backend (Spring Boot 4.2 / Spring Framework 7)

| # | Trampa | Qué hacer |
|---|---|---|
| B1 | **Jackson 3**: el paquete es `tools.jackson.*`, no `com.fasterxml.jackson.*` (salvo `com.fasterxml.jackson.annotation.*`, que se mantiene) | Usar el `JsonMapper`/`ObjectMapper` que Boot ya configura (inyectado) desde `tools.jackson.databind`. No crear mappers a mano |
| B2 | **`@MockBean` no existe** en Boot 4 | `@MockitoBean` (`org.springframework.test.context.bean.override.mockito`). Preferir *fakes* de los puertos |
| B3 | **`@WebMvcTest` / `@AutoConfigureMockMvc` cambiaron de paquete** | `org.springframework.boot.webmvc.test.autoconfigure.*` (starter `spring-boot-starter-webmvc-test`, ya incluido). Opcional: `MockMvcTester` (AssertJ) |
| B4 | **`src/test/resources/application.yml` reemplaza** (no complementa) al de `main`: se pierden puerto, `messages`, etc. | Perfil `test` (`application-test.yml` + `@ActiveProfiles("test")`) o `@TestPropertySource` |
| B5 | La validación de `@PathVariable` con `@Pattern` (validación de métodos integrada de Spring 7) lanza **`HandlerMethodValidationException`**, que por defecto produce un 400 genérico ("Validation failure") | En el `@RestControllerAdvice` (que extiende `ResponseEntityExceptionHandler`) sobrescribir `handleHandlerMethodValidationException` y mapear al error `parametro-invalido` con el valor rechazado. Cubrirlo con prueba |
| B6 | El `TimeLimiter` de Spring Cloud CircuitBreaker ejecuta la llamada en **otro hilo**: el **MDC no viaja** y el `X-Correlation-Id` se pierde en la llamada a ms-lineas | Capturar el `correlationId` (o `MDC.getCopyOfContextMap()`) **antes** de `cb.run(...)` y usarlo dentro del *supplier* (header explícito o restaurar el MDC). Probarlo con el servidor falso |
| B7 | Health del circuit breaker: `management.health.circuitbreakers.enabled` es **`false` por defecto** | `true` + `resilience4j.circuitbreaker.instances.lineas.register-health-indicator: true` + `allow-health-indicator-to-fail: false` |
| B8 | El plugin de Contract **falla sin contratos** | El esqueleto tiene `failOnNoContracts = false` temporal en ms-clientes: quitarlo al agregar los contratos |
| B9 | `MessageSource` solo se autoconfigura si existe `messages.properties` | Crear el archivo en cada servicio que devuelva `ProblemDetail` (los 3) |
| B10 | Stub Runner necesita `spring-cloud-test-support:5.0.2` y `reactor-core` | Ya resuelto en el esqueleto (`libs.versions.toml` y `bff-consumo/build.gradle.kts`): **no tocar** |

### 12.2 Frontend (Angular 22 / Native Federation 22.3)

| # | Trampa | Qué hacer |
|---|---|---|
| F1 | Cuando el remote se carga dentro del shell, **su `app.config.ts` no se ejecuta**: `provideHttpClient` y demás providers de la app del remote no existen | Declarar **todos** los providers del remote (`provideHttpClient(withFetch())`, `BFF_CONSUMO_URL`, `ConsumoService`) en `providers` de la ruta raíz de `CONSUMO_ROUTES` |
| F2 | Cuando el remote se carga dentro del shell, **su `styles.scss` global no se carga** | El remote no depende de estilos globales: tokens en el `:host` de la página (guía 13 §7) y estilos en los componentes. Su `styles.scss` solo ajusta el `body` en modo standalone |
| F3 | Native Federation envuelve los targets: `fileReplacements` y opciones de build van en el target **`esbuild`**, no en `build` | Ya resuelto en el esqueleto: no mover |
| F4 | `ng test` con el builder de federación | Ya resuelto: `test.options.buildTarget = <app>:esbuild:development` |
| F5 | Apps **zoneless**: los cambios asíncronos no se detectan solos en pruebas | `await fixture.whenStable()` tras `flush()` de `HttpTestingController`; estado en signals |
| F6 | Vitest: `describe`/`it`/`expect` son globales, pero `vi` (mocks/espías) se importa de `vitest` | `import { vi } from 'vitest'` cuando se necesite |
| F7 | `federation.config.mjs` ya expone `./routes` y `shared` está definido | No modificarlo |
