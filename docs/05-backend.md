# 05 · Guía Backend (Java 25 + Spring Boot 4.2)

## 1. Crear los proyectos

Build con **Gradle 9.9.4 + Kotlin DSL** (`build.gradle.kts`), organizado como **build multi-proyecto**:
un solo Gradle Wrapper en `backend/` y un subproyecto por servicio.

```
backend/
├── settings.gradle.kts      # include("ms-clientes", "ms-lineas", "bff-consumo")
├── gradlew, gradlew.bat, gradle/wrapper/   # un único wrapper (no hace falta instalar Gradle)
├── ms-clientes/build.gradle.kts
├── ms-lineas/build.gradle.kts
└── bff-consumo/build.gradle.kts
```

Generar cada servicio con Spring Initializr y quedarse con un solo wrapper:

```bash
cd backend
for svc in ms-clientes ms-lineas bff-consumo; do
  mkdir -p $svc
  curl -s https://start.spring.io/starter.tgz \
    -d type=gradle-project-kotlin -d language=java -d javaVersion=25 -d bootVersion=4.2.0 \
    -d groupId=com.mitelco -d artifactId=$svc -d name=$svc \
    -d packageName=com.mitelco.$(echo $svc | tr -d '-') \
    -d dependencies=web,validation,actuator \
    | tar -xzf - -C $svc
done
mv ms-clientes/gradlew ms-clientes/gradlew.bat ms-clientes/gradle .        # el wrapper sube a backend/
rm -rf */gradlew */gradlew.bat */gradle */settings.gradle.kts
printf 'rootProject.name = "backend"\ninclude("ms-clientes", "ms-lineas", "bff-consumo")\n' > settings.gradle.kts
```

> ✅ Implementado en el repo. Las **versiones están centralizadas** en un *version catalog*: `backend/gradle/libs.versions.toml`
> (Boot, Spring Cloud, Contract, springdoc y el fijado de `spring-cloud-test-support`). Los `build.gradle.kts` usan
> `alias(libs.plugins.spring.boot)` y `libs.springdoc.webmvc.ui`; para cambiar una versión se toca **un solo archivo**.
> Además: `gradle.properties` activa build paralelo y caché, y `application.yml` + `application-docker.yml` (logs ECS)
> son la base común de los 3 servicios.

`build.gradle.kts` que genera Initializr (referencia; en el repo las versiones vienen del catálogo):

```kotlin
plugins {
    java
    id("org.springframework.boot") version "4.2.0"
    id("io.spring.dependency-management") version "1.1.7"
}

group = "com.mitelco"
version = "0.0.1-SNAPSHOT"

java { toolchain { languageVersion = JavaLanguageVersion.of(25) } }

repositories { mavenCentral() }

extra["springCloudVersion"] = "2026.0.0"

dependencies {
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    implementation("org.springframework.boot:spring-boot-starter-validation")
    implementation("org.springframework.boot:spring-boot-starter-actuator")
    implementation("org.springdoc:springdoc-openapi-starter-webmvc-ui:3.3.0")
    // solo bff-consumo:
    implementation("org.springframework.cloud:spring-cloud-starter-circuitbreaker-resilience4j")

    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

dependencyManagement {
    imports { mavenBom("org.springframework.cloud:spring-cloud-dependencies:${property("springCloudVersion")}") }
}

tasks.withType<Test> { useJUnitPlatform() }
```

Spring Cloud Contract se configura aparte (ver [07](07-contratos-y-calidad.md)).

**Comandos útiles** (desde `backend/`):

| Comando | Qué hace |
|---|---|
| `./gradlew build` | Compila y corre pruebas de **los 3** servicios |
| `./gradlew :bff-consumo:test` | Pruebas de un solo servicio |
| `./gradlew :ms-lineas:bootRun` | Levanta un servicio |
| `./gradlew :ms-clientes:bootJar` | Genera el jar ejecutable en `build/libs/` |
| `./gradlew dependencies` | Árbol de dependencias (útil para conflictos de versiones) |

> Spring Boot 4 **modularizó** los starters: el starter web ahora es `spring-boot-starter-webmvc` y hay starters de test
> por módulo (`spring-boot-starter-webmvc-test`). Deja que Initializr genere los nombres en vez de copiarlos de tutoriales viejos.

> **¿Por qué Gradle?** Builds incrementales y caché (solo recompila lo que cambió), multi-proyecto natural, scripts en
> Kotlin con autocompletado. **Maven**: más declarativo y estándar en muchas empresas; conviene saber leer un `pom.xml`
> igual. El **toolchain** de Java asegura que se compile con Java 25 aunque Gradle corra con otro JDK.

## 2. Features de Java 25 que usamos

| Feature | Dónde | Para qué |
|---|---|---|
| `record` | Modelos y DTOs | Inmutables, `equals/hashCode/toString` gratis, sin Lombok |
| `sealed interface` | `ResultadoLineas` | El compilador sabe todos los casos posibles |
| Pattern matching en `switch` | Servicio del BFF | `switch` exhaustivo sin `default` sobre el `sealed` |
| Virtual threads | `spring.threads.virtual.enabled=true` | Cada request bloqueante (RestClient) cuesta poco; ideal para un BFF que espera I/O |
| `var` | Código local | Legibilidad |

## 3. Microservicios simples (`ms-clientes`, `ms-lineas`)

```java
// infrastructure/adapter/in/web/ClienteController.java
@RestController
@RequestMapping("/clientes")
@Tag(name = "Clientes")
class ClienteController {
    private final ObtenerClienteUseCase obtenerCliente;
    ClienteController(ObtenerClienteUseCase obtenerCliente) { this.obtenerCliente = obtenerCliente; }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene un cliente por id")
    ClienteResponse obtener(@PathVariable String id) {
        return ClienteResponse.from(obtenerCliente.obtener(id));
    }
}
```

**Simulación del sistema legado en `ms-lineas`** (infraestructura, no dominio; spec §5.2 y §11.1):

```java
// infrastructure/config/SimulacionLineasProperties.java
@Validated
@ConfigurationProperties(prefix = "app.lineas")
public record SimulacionLineasProperties(@NotNull Duration retrasoMaximo,
                                         @DecimalMin("0.0") @DecimalMax("1.0") double tasaFallo) {}

// infrastructure/adapter/in/web/SimulacionLegadoFilter.java (fragmento)
long retrasoMs = aleatorio.nextLong(props.retrasoMaximo().toMillis() + 1); // RandomGenerator inyectado → pruebas deterministas
Thread.sleep(retrasoMs);           // con virtual threads, dormir no bloquea un hilo de plataforma
if (aleatorio.nextDouble() < props.tasaFallo()) { /* responder 500 error-interno (ProblemDetail) */ }
```

```yaml
app:
  lineas:
    retraso-maximo: ${LINEAS_RETRASO_MAXIMO:4s}
    tasa-fallo: ${LINEAS_TASA_FALLO:0.0}
```

## 4. Manejo global de errores con `ProblemDetail` (RFC 9457)

```java
// Ilustrativo: textos desde messages.properties, tipos desde un enum, base URI desde configuración (spec §11.2)
@RestControllerAdvice
class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private final ProblemDetailFactory problemas;   // arma type + title + detail (MessageSource) + instance

    @ExceptionHandler(ClienteNoEncontradoException.class)
    ProblemDetail noEncontrado(ClienteNoEncontradoException ex, HttpServletRequest request) {
        return problemas.crear(TipoError.CLIENTE_NO_ENCONTRADO, request, ex.clienteId());
    }

    // Trampa B5 (spec §12.1): @Pattern en @PathVariable lanza HandlerMethodValidationException
    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(
            HandlerMethodValidationException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        // mapear a TipoError.PARAMETRO_INVALIDO con el valor rechazado
    }
}

// TipoError.java
public enum TipoError {
    PARAMETRO_INVALIDO(400, "parametro-invalido"), CLIENTE_NO_ENCONTRADO(404, "cliente-no-encontrado"),
    SERVICIO_NO_DISPONIBLE(503, "servicio-no-disponible"), ERROR_INTERNO(500, "error-interno");
    // slug → type = app.errores.base-uri + slug ; claves error.<slug>.titulo / error.<slug>.detalle
}
```

```yaml
spring.mvc.problemdetails.enabled: true   # errores propios de Spring (400, 405…) también en formato ProblemDetail
```

Respuesta (`Content-Type: application/problem+json`):
```json
{ "type": "https://mitelco.dev/errores/cliente-no-encontrado", "title": "Cliente no encontrado",
  "status": 404, "detail": "No existe el cliente 99" }
```

> Verificado en el paso 0: un `ProblemDetail` devuelto desde un `@ExceptionHandler` propio **no** trae `instance`
> automáticamente. Si lo quieres, agrégalo: `pd.setInstance(URI.create(request.getRequestURI()))`
> (recibiendo `HttpServletRequest request` como parámetro del handler).

## 5. BFF: `RestClient` con timeouts

```java
// infrastructure/config/ServiciosRemotosProperties.java — configuración tipada (nada de @Value disperso)
@Validated
@ConfigurationProperties(prefix = "app.servicios")
public record ServiciosRemotosProperties(@NotNull URI msClientesUrl, @NotNull URI msLineasUrl, @NotNull Duration timeout) {}

// infrastructure/config/RestClientConfig.java
@Bean
RestClient lineasRestClient(RestClient.Builder builder, ServiciosRemotosProperties props) {
    var factory = new JdkClientHttpRequestFactory();
    factory.setReadTimeout(props.timeout());                 // defensa a nivel HTTP (HTTP_TIMEOUT)
    return builder.clone().baseUrl(props.msLineasUrl().toString()).requestFactory(factory).build();
}
```

```java
// infrastructure/adapter/out/rest/LineasRestAdapter.java  (implementa LineasPort)
class LineasRestAdapter implements LineasPort {
    private final RestClient client;
    private final CircuitBreaker cb;   // org.springframework.cloud.client.circuitbreaker.CircuitBreaker

    LineasRestAdapter(RestClient client, CircuitBreakerFactory<?, ?> factory) {
        this.client = client;
        this.cb = factory.create("lineas");
    }

    @Override
    public ResultadoLineas obtenerLineas(String clienteId) {
        return cb.run(
            () -> new ResultadoLineas.Disponibles(
                    client.get().uri("/clientes/{id}/lineas", clienteId)
                          .retrieve()
                          .body(new ParameterizedTypeReference<List<LineaDto>>() {})
                          .stream().map(LineaDto::toDomain).toList()),
            error -> {
                log.warn("ms-lineas no disponible para {}: {}", clienteId, error.toString());
                return new ResultadoLineas.NoDisponibles(error.getClass().getSimpleName());
            });
    }
}
```

## 6. Resilience4j (vía Spring Cloud CircuitBreaker)

```yaml
resilience4j:
  timelimiter:
    instances:
      lineas:
        timeout-duration: ${LINEAS_TIMEOUT:2s}   # requisito: timeout de 2 s
        cancel-running-future: true
  circuitbreaker:
    instances:
      lineas:
        sliding-window-type: COUNT_BASED
        sliding-window-size: 10                # mira las últimas 10 llamadas
        minimum-number-of-calls: 5
        failure-rate-threshold: 50             # ≥50 % fallan → OPEN
        slow-call-duration-threshold: 2s
        slow-call-rate-threshold: 50           # ≥50 % lentas → OPEN
        wait-duration-in-open-state: 10s       # luego pasa a HALF_OPEN
        permitted-number-of-calls-in-half-open-state: 3
        register-health-indicator: true        # visible en /actuator/health…
        allow-health-indicator-to-fail: false  # …sin poner el BFF en DOWN cuando el circuito está abierto
```

**Qué hace cada pieza:**

| Patrón | Problema que resuelve | En el proyecto |
|---|---|---|
| **Timeout** | No esperar para siempre; liberar recursos | 2 s (TimeLimiter + read timeout HTTP) |
| **Circuit breaker** | Dejar de golpear a un servicio que ya está fallando; fallar rápido | Abre al 50 % de fallos/lentitud |
| **Fallback** | Dar *algo útil* en vez de un error | `consumoDisponible: false` |
| **Retry** (no lo usamos aquí) | Fallos transitorios | **No** con un servicio lento: multiplicaría la espera. Solo en operaciones idempotentes y con backoff |
| **Bulkhead** (mención) | Aislar pools para que un servicio lento no agote todo | Opcional |

> ✅ **Medido en el paso 0** con un ms-lineas falso: respuesta de 3,5 s → fallback a los **2001 ms**; tras 5 llamadas
> lentas el circuito pasó a **OPEN** (80 % de fallos); con el circuito abierto el fallback respondió en **0 ms**
> (`CallNotPermittedException`). Las propiedades `resilience4j.*.instances.lineas.*` sí aplican a `factory.create("lineas")`.

> ¿Por qué dos timeouts? El `TimeLimiter` corta la **espera** del BFF a los 2 s, pero la petición HTTP podría seguir
> viva en otro hilo. El `readTimeout` del cliente HTTP la **cancela de verdad**. Defensa en profundidad.

> Alternativa a mencionar: Spring Framework 7 trae resiliencia nativa (`@Retryable`, `@ConcurrencyLimit`), pero no
> tiene circuit breaker; por eso Resilience4j sigue siendo la opción estándar.

## 7. OpenAPI con springdoc

```kotlin
implementation("org.springdoc:springdoc-openapi-starter-webmvc-ui:3.3.0")
```

- Swagger UI: `http://localhost:<puerto>/swagger-ui.html` · Spec: `/v3/api-docs` (JSON) y `/v3/api-docs.yaml`.
- Documenta con `@Tag`, `@Operation`, `@ApiResponse(responseCode = "404", content = @Content(schema = @Schema(implementation = ProblemDetail.class)))`.
- Enfoque usado: **code-first** (la spec se genera del código). Mención: *contract-first* = escribir primero el YAML
  y generar código con `openapi-generator`; mejor cuando varios equipos negocian la API antes de implementar.

## 8. Configuración (`application.yml` del BFF)

> 📌 Reglas obligatorias de configuración, mensajes (`messages.properties`), datos semilla en JSON y logs: ver
> [12 §11](12-especificacion.md#11-configuración-mensajes-y-buenas-prácticas-obligatorio). El ejemplo de abajo es ilustrativo.

```yaml
server.port: ${SERVER_PORT:8081}
spring:
  application.name: bff-consumo
  threads.virtual.enabled: true
  mvc.problemdetails.enabled: true
  messages.basename: messages
app:
  servicios:
    ms-clientes-url: ${MS_CLIENTES_URL:http://localhost:9001}
    ms-lineas-url:   ${MS_LINEAS_URL:http://localhost:9002}
    timeout:         ${HTTP_TIMEOUT:2s}
  cors.origenes-permitidos: ${CORS_ORIGENES_PERMITIDOS:http://localhost:4200,http://localhost:4201}
  errores.base-uri: https://mitelco.dev/errores/
management:
  endpoints.web.exposure.include: health,info,metrics,circuitbreakers
  health.circuitbreakers.enabled: true          # trampa B7: viene en false por defecto
```

Las URLs por variable de entorno permiten que en docker-compose apunten a `http://ms-lineas:9002`.

## 9. Pruebas backend mínimas

| Prueba | Qué valida |
|---|---|
| `LineaConsumoTest` | `%` correcto, redondeo, división por cero, tope 100 |
| `ConsultarConsumoServiceTest` | Con fake `NoDisponibles` → respuesta degradada |
| `ConsumoControllerTest` (`@WebMvcTest`) | JSON y códigos HTTP (200, 404, 503) |
| `LineasRestAdapterTest` | Stub que tarda 3 s → `NoDisponibles` |
| `ClientesRestAdapterContractTest` | Contra el **stub generado** de ms-clientes (Stub Runner) |

Correr: `./gradlew build` desde `backend/` (todos) o `./gradlew :<servicio>:test` (uno).
