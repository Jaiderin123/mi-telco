# 04 · Arquitectura hexagonal (puertos y adaptadores)

## La idea en una frase

> **El dominio (reglas de negocio) está en el centro y no depende de nada externo.** Todo lo de afuera
> (HTTP, base de datos, otros servicios, Spring) se conecta a través de **puertos** (interfaces) que implementan
> **adaptadores**.

```mermaid
flowchart LR
    subgraph IN["Adaptadores de ENTRADA (driving)"]
        WEB["REST Controller"]
        TEST["Pruebas"]
    end
    subgraph CORE["Hexágono (sin Spring)"]
        PIN(["Puerto de entrada<br/>caso de uso"])
        APP["Servicio de aplicación"]
        DOM["Dominio<br/>records + reglas"]
        POUT(["Puerto de salida<br/>interfaz"])
        PIN --> APP --> DOM
        APP --> POUT
    end
    subgraph OUT["Adaptadores de SALIDA (driven)"]
        MEM["Repositorio en memoria"]
        REST["Cliente REST (RestClient)<br/>+ Resilience4j"]
    end
    WEB --> PIN
    TEST --> PIN
    POUT -.implementa.- MEM
    POUT -.implementa.- REST
```

**Regla de dependencias:** las flechas siempre apuntan **hacia adentro**. `infrastructure` → `application` → `domain`.
El dominio nunca importa `org.springframework.*`.

## Vocabulario

| Término | Qué es | Ejemplo en el proyecto |
|---|---|---|
| **Dominio** | Modelos y reglas puras | `Linea`, `porcentajeDatosUsados()` |
| **Puerto de entrada** (*use case*) | Interfaz que dice *qué puede hacer* la app | `ConsultarConsumoUseCase` |
| **Servicio de aplicación** | Implementa el caso de uso; orquesta puertos de salida | `ConsultarConsumoService` |
| **Puerto de salida** | Interfaz que dice *qué necesita* la app del exterior | `LineasPort`, `ClientesPort` |
| **Adaptador de entrada** | Traduce el mundo exterior → caso de uso | `ConsumoController` (HTTP → use case) |
| **Adaptador de salida** | Implementa un puerto de salida con tecnología concreta | `LineasRestAdapter` (RestClient + CB) |
| **Configuración** | Ensambla todo (inyección de dependencias) | `@Configuration` que crea los `@Bean` |

## Estructura de paquetes (igual en los 3 servicios)

```
com.mitelco.<servicio>/
├── domain/
│   ├── model/              # records inmutables + reglas de negocio
│   └── exception/          # excepciones de dominio (ClienteNoEncontradoException)
├── application/
│   ├── port/
│   │   ├── in/             # casos de uso (interfaces)
│   │   └── out/            # lo que el caso de uso necesita (interfaces)
│   └── service/            # implementación de los casos de uso (sin anotaciones de Spring)
└── infrastructure/
    ├── adapter/
    │   ├── in/web/         # @RestController, DTOs de respuesta, @RestControllerAdvice
    │   └── out/
    │       ├── memory/     # repositorio en memoria (ms-clientes, ms-lineas)
    │       └── rest/       # clientes HTTP a otros servicios (bff-consumo)
    └── config/             # @Configuration: beans, RestClient, CircuitBreaker, OpenAPI, CORS
```

> Para no "contaminar" la capa `application` con `@Service`, los servicios se registran como `@Bean` en
> `infrastructure/config`. Idea central: *el núcleo no sabe que existe Spring*.
> (Usar `@Service` sería una concesión aceptable si se prioriza simplicidad.)

## Aplicado a cada servicio

### `ms-clientes`

| Elemento | Clase |
|---|---|
| Modelo | `record Cliente(String id, String nombre, String documento, String email)` |
| Puerto entrada | `ObtenerClienteUseCase { Cliente obtener(String id); }` |
| Puerto salida | `ClienteRepositoryPort { Optional<Cliente> buscarPorId(String id); }` |
| Servicio | `ObtenerClienteService` → lanza `ClienteNoEncontradoException` si vacío |
| Adaptador entrada | `ClienteController` → `GET /clientes/{id}` |
| Adaptador salida | `InMemoryClienteRepository` (un `Map` con la semilla) |

### `ms-lineas`

| Elemento | Clase |
|---|---|
| Modelo | `record Linea(String clienteId, String numero, TipoLinea tipo, String plan, double datosUsadosGB, double datosTotalesGB, int minutosUsados)` + `enum TipoLinea { POSTPAGO, PREPAGO }` |
| Puerto entrada | `ListarLineasUseCase { List<Linea> listarPorCliente(String clienteId); }` |
| Puerto salida | `LineaRepositoryPort` |
| Adaptador salida | `InMemoryLineaRepository` |
| Retraso 0–4 s | En el **adaptador de entrada o un filtro** (es una simulación de infraestructura, **no** regla de negocio) |

### `bff-consumo` (el más interesante)

En el BFF el "dominio" es la **composición para la pantalla**.

```java
// domain/model — sin textos: el mensaje para el usuario lo resuelve el adaptador web con MessageSource (spec §11.2)
public record ConsumoCliente(ClienteResumen cliente, boolean consumoDisponible, List<LineaConsumo> lineas) {

    public static ConsumoCliente completo(ClienteResumen c, List<LineaConsumo> l) { ... }
    public static ConsumoCliente degradado(ClienteResumen c) { ... }   // lineas = [], consumoDisponible = false
}

public record ClienteResumen(String id, String nombre, String documento) {
    public String documentoEnmascarado() { ... }    // regla: "****" + últimos 4 dígitos
}

public record LineaConsumo(String numero, TipoLinea tipo, String plan, double datosUsadosGB,
                           double datosTotalesGB, int minutosUsados) {
    public double porcentajeDatosUsados() { ... }   // regla: redondeo 1 decimal, 0..100, sin dividir por 0
}

// application/port/out — el puerto expresa que el resultado PUEDE no estar disponible
public sealed interface ResultadoLineas {
    record Disponibles(List<LineaConsumo> lineas) implements ResultadoLineas {}
    record NoDisponibles(String motivo)          implements ResultadoLineas {}
}

public interface LineasPort   { ResultadoLineas obtenerLineas(String clienteId); }
public interface ClientesPort { ClienteResumen obtenerCliente(String clienteId); } // lanza excepción: es crítica

// application/service
public ConsumoCliente consultar(String clienteId) {
    var cliente = clientesPort.obtenerCliente(clienteId);
    return switch (lineasPort.obtenerLineas(clienteId)) {          // pattern matching (Java 21+)
        case ResultadoLineas.Disponibles d   -> ConsumoCliente.completo(cliente, d.lineas());
        case ResultadoLineas.NoDisponibles n -> ConsumoCliente.degradado(cliente);
    };
}
```

**¿Dónde vive cada responsabilidad?**

| Responsabilidad | Capa | Por qué |
|---|---|---|
| Timeout 2 s, circuit breaker, reintentos | **Adaptador de salida** (`LineasRestAdapter`) | Son detalles técnicos de *cómo* se habla con otro servicio |
| Traducir el fallo técnico a `NoDisponibles` | **Adaptador de salida** (fallback) | El núcleo no debe ver `TimeoutException` ni `HttpServerErrorException` |
| Decidir que "sin líneas → respuesta degradada" | **Servicio de aplicación** | Es una decisión de negocio/producto |
| Calcular `%` de datos | **Dominio** | Regla pura, testeable con JUnit sin Spring |
| Convertir a JSON / códigos HTTP | **Adaptador de entrada** + `@RestControllerAdvice` | Detalle del protocolo |
| Texto `mensaje` del caso degradado | **Adaptador de entrada** (`MessageSource`, clave `consumo.no-disponible`) | Es presentación: el dominio solo sabe `consumoDisponible = false` |

## Pruebas por capa

| Capa | Tipo de prueba | Herramienta |
|---|---|---|
| Dominio | Unitaria pura (rápida) | JUnit 6 + AssertJ |
| Servicio de aplicación | Unitaria con **fakes** de los puertos (lambdas o clases simples) | JUnit (sin Mockito si se puede) |
| Adaptador de entrada | Slice web | `@WebMvcTest` + `MockMvc` |
| Adaptador de salida REST | Integración contra stub | Spring Cloud Contract Stub Runner / WireMock |
| Productor (ms-clientes) | Prueba de contrato generada | Spring Cloud Contract Verifier |

## Ventajas y costos

**Ventajas:** dominio testeable sin levantar Spring · cambiar memoria → Postgres o REST → mensajería sin tocar el núcleo ·
límites claros en code review ("¿por qué este controller tiene lógica de negocio?").

**Costos:** más archivos e interfaces · puede ser *sobreingeniería* en un CRUD pequeño.

> **Dónde aporta más:** en un microservicio tan pequeño como ms-clientes la hexagonal es casi ceremonial; donde más vale
> es en el BFF, porque aísla la decisión de degradar (negocio) de los timeouts y circuit breakers (infraestructura).
