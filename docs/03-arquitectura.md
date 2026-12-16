# 03 · Arquitectura de la solución

## Vista general

```mermaid
flowchart TB
    U([Navegador]) --> SH["SHELL · Angular 22 · :4200<br/>header, menú, rutas"]
    SH -- "/consumo (runtime)" --> MC["REMOTE mf-consumo · :4201"]
    SH -. "/facturas (extensión)" .-> MF["REMOTE mf-facturas · :4202"]

    MC -- "HTTP JSON" --> BC["BFF Consumo · :8081"]
    MF -. "HTTP JSON" .-> BF["BFF Facturación · :8082"]

    BC --> CL["MS Clientes · :9001"]
    BC -- "timeout 2s + CB + fallback" --> LI["MS Líneas · :9002<br/>(lento 0–4 s)"]
    BF -.-> CL
    BF -.-> FA["MS Facturas · :9003"]
```

Línea continua = MVP. Punteada = extensión.

## Capas y responsabilidades

| Capa | Qué hace | Qué **no** hace |
|---|---|---|
| **Shell** | Layout común, navegación, carga remotes por ruta | No conoce la lógica de cada módulo |
| **Remote (microfrontend)** | Una funcionalidad de negocio completa en UI; desplegable por separado | No llama directo a los microservicios |
| **BFF** | Adapta datos a **una** pantalla: compone, calcula, simplifica, degrada | No es dueño de datos; no tiene reglas de negocio del core |
| **Microservicio** | Dueño de su dato y sus reglas (clientes, líneas, facturas) | No sabe qué pantalla lo consume |

## Flujo: carga de "Mi Consumo"

```mermaid
sequenceDiagram
    autonumber
    participant B as Navegador
    participant S as Shell :4200
    participant R as mf-consumo :4201
    participant F as bff-consumo :8081
    participant C as ms-clientes :9001
    participant L as ms-lineas :9002

    B->>S: GET /consumo
    S->>R: loadRemoteModule('mf-consumo', './routes')
    R->>F: GET /bff/consumo/1
    F->>C: GET /clientes/1
    C-->>F: 200 cliente
    F->>L: GET /clientes/1/lineas
    alt responde en < 2 s
        L-->>F: 200 líneas
        F-->>R: 200 consumoDisponible=true + % calculado
    else tarda > 2 s, falla o circuito abierto
        F-->>R: 200 consumoDisponible=false, lineas=[]
    end
    R-->>B: Render (barra % o aviso amigable)
```

## Resiliencia: cómo se comporta el BFF

```mermaid
stateDiagram-v2
    [*] --> CLOSED
    CLOSED --> OPEN: % de fallos ≥ umbral (p.ej. 50% en ventana de 10)
    OPEN --> HALF_OPEN: tras espera (p.ej. 10 s)
    HALF_OPEN --> CLOSED: llamadas de prueba OK
    HALF_OPEN --> OPEN: llamadas de prueba fallan
```

- **Timeout (2 s)**: no esperar indefinidamente a `ms-lineas`.
- **Circuit breaker**: si `ms-lineas` falla mucho, deja de llamarlo un rato (falla rápido, protege hilos y al servicio).
- **Fallback**: devuelve la respuesta degradada (`consumoDisponible: false`).

## Decisiones de arquitectura (mini-ADRs)

| # | Decisión | Alternativas | Por qué |
|---|---|---|---|
| ADR-01 | **Un BFF por microfrontend** | Un BFF genérico / API Gateway | Cada equipo/pantalla evoluciona su API sin romper a otros; respuesta a la medida de la UI |
| ADR-02 | **Native Federation** para microfrontends | Webpack Module Federation, iframes, Web Components | Compatible con el builder esbuild de Angular 22; mismo modelo host/remote |
| ADR-03 | **Carga dinámica** con `federation.manifest.json` | URLs fijas en el código | Cambiar la URL del remote por ambiente sin recompilar el shell |
| ADR-04 | **Arquitectura hexagonal** en servicios Java | Capas clásicas controller-service-repository | Dominio testeable sin Spring; cambiar adaptadores (memoria → BD, REST → otra cosa) sin tocar negocio. Ver [04](04-arquitectura-hexagonal.md) |
| ADR-05 | **RestClient** síncrono (+ virtual threads) | WebClient reactivo, OpenFeign | API simple y moderna; con virtual threads el bloqueo es barato; fácil de explicar |
| ADR-06 | **Spring Cloud CircuitBreaker + Resilience4j** | Anotaciones `@CircuitBreaker`, resiliencia nativa de Spring 7 | Programático y explícito (no depende de AOP); trae TimeLimiter + CircuitBreaker juntos |
| ADR-07 | **Degradar solo dependencias no críticas** | Degradar todo / fallar todo | Sin cliente no hay pantalla (error); sin consumo la pantalla sigue siendo útil |
| ADR-08 | **ProblemDetail (RFC 9457)** para errores | JSON de error propio | Estándar, lo soporta Spring nativamente, contrato de error uniforme |
| ADR-09 | **Datos en memoria** | H2/Postgres | Tiempo. El puerto de salida permite cambiarlo luego sin tocar el dominio |
| ADR-10 | **Contratos: OpenAPI (documentación) + Spring Cloud Contract (verificación)** | Solo OpenAPI | OpenAPI describe; la prueba de contrato **garantiza** en CI que productor y consumidor siguen de acuerdo |

## Estructura del monorepo

```
mi-telco/
├── docs/                     # esta documentación
├── backend/                  # build Gradle multi-proyecto
│   ├── settings.gradle.kts   # include("ms-clientes", "ms-lineas", "bff-consumo")
│   ├── gradlew               # wrapper único (Gradle 9.9.4)
│   ├── ms-clientes/
│   ├── ms-lineas/
│   └── bff-consumo/
├── frontend/
│   ├── shell/
│   └── mf-consumo/
├── docker-compose.yml
├── .github/workflows/ci.yml
└── README.md
```

> Para frontend se usan **proyectos Angular separados** (no un workspace único) porque así se ve claro que cada
> microfrontend se construye y despliega de forma independiente.

## CORS

El navegador llama desde `localhost:4201`/`4200` a `localhost:8081` → el BFF debe permitir esos orígenes
(`WebMvcConfigurer#addCorsMappings` o `@CrossOrigin`). Los microservicios **no** necesitan CORS: solo los llama el BFF.
