# 07 · Contratos y calidad

## 1. OpenAPI vs prueba de contrato (no son lo mismo)

| | OpenAPI | Prueba de contrato |
|---|---|---|
| ¿Qué es? | **Descripción** de la API (endpoints, esquemas, códigos) | **Verificación automática** de que productor y consumidor siguen de acuerdo |
| ¿Cuándo falla? | Nunca "falla": es documentación | En CI, si el productor rompe lo que el consumidor espera |
| Herramienta | springdoc-openapi (Swagger UI) | Spring Cloud Contract (o Pact) |
| Analogía | El plano de la casa | El inspector que revisa que la casa respete el plano |

> En resumen: **OpenAPI publica el contrato; la prueba de contrato lo hace cumplir en el pipeline.**

## 2. Spring Cloud Contract: cómo funciona

```mermaid
flowchart LR
    subgraph PROD["ms-clientes (PRODUCTOR)"]
        Y["contracts/*.yml"] --> G["Plugin Gradle genera<br/>pruebas JUnit"]
        G --> V["Verifica que el<br/>controller real cumple"]
        Y --> S["Genera STUBS<br/>(WireMock) → stubs.jar"]
    end
    S -- "publishToMavenLocal<br/>(~/.m2 local)" --> R
    subgraph CONS["bff-consumo (CONSUMIDOR)"]
        R["@AutoConfigureStubRunner<br/>levanta el stub"] --> T["Prueba del<br/>ClientesRestAdapter"]
    end
```

1. El **productor** escribe el contrato (YAML).
2. El plugin genera **pruebas** que corren contra su API real → si el productor cambia el JSON, *su propio build falla*.
3. El plugin genera un **stub** (servidor WireMock) empaquetado como `*-stubs.jar`.
4. El **consumidor** usa ese stub en sus pruebas con **Stub Runner** → prueba contra lo que el productor *de verdad* devuelve.

### Contrato (productor `ms-clientes`)

```yaml
# ms-clientes/src/contractTest/resources/contracts/clientes/obtener_cliente_existente.yml
description: Devuelve un cliente existente
request:
  method: GET
  url: /clientes/1
response:
  status: 200
  headers:
    Content-Type: application/json
  body:
    id: "1"
    nombre: "Ana Quispe"
    documento: "45879632"
    email: "ana.quispe@mitelco.dev"
  matchers:
    body:
      - path: $.documento
        type: by_regex
        value: "[0-9]{8}"
```

```yaml
# .../contracts/clientes/obtener_cliente_inexistente.yml
request:  { method: GET, url: /clientes/99 }
response:
  status: 404
  headers: { Content-Type: application/problem+json }
  body: { status: 404, title: "Cliente no encontrado" }
```

### Configuración del productor (`ms-clientes/build.gradle.kts`)

```kotlin
import org.springframework.cloud.contract.verifier.config.TestFramework

plugins {
    java
    `maven-publish`                                         // para publicar el jar de stubs
    id("org.springframework.boot") version "4.2.0"
    id("io.spring.dependency-management") version "1.1.7"
    id("org.springframework.cloud.contract") version "5.0.3" // ⚠️ fuera del release train; ver 01-stack
}

dependencyManagement {
    imports { mavenBom("org.springframework.cloud:spring-cloud-contract-dependencies:5.0.3") }
}

dependencies {
    testImplementation("org.springframework.cloud:spring-cloud-starter-contract-verifier")
}

contracts {
    testFramework = TestFramework.JUNIT5
    baseClassForTests = "com.mitelco.msclientes.ContractBaseTest"
    // por defecto lee los contratos de src/contractTest/resources/contracts
}

// Desde la 3.0 el plugin no publica los stubs solo: hay que incluir verifierStubsJar en una publicación
publishing {
    publications {
        create<MavenPublication>("mavenJava") {
            from(components["java"])
            artifact(tasks.named("verifierStubsJar"))      // genera ms-clientes-<versión>-stubs.jar
        }
    }
}
```

Tareas que agrega el plugin:

| Tarea | Qué hace |
|---|---|
| `generateContractTests` | Convierte los YAML en clases de prueba JUnit |
| `contractTest` | Corre esas pruebas contra el controller (forma parte de `check`/`build`) |
| `verifierStubsJar` | Empaqueta los stubs WireMock en `*-stubs.jar` |
| `publishToMavenLocal` | (de `maven-publish`) instala jar + stubs en `~/.m2` para que el consumidor los encuentre |

> ✅ Verificado en el paso 0: con el plugin de Gradle los contratos van en **`src/contractTest/resources/contracts/`**
> (no en `src/test/...` como en Maven) y la clase base en **`src/contractTest/java/`**. Si se rompe el contrato
> (p. ej. renombrar `nombre`), `contractTest` falla.

```java
// src/contractTest/java/com/mitelco/msclientes/ContractBaseTest.java
// Contexto web real (@WebMvcTest): así el contrato verifica también el @RestControllerAdvice, los mensajes de
// messages.properties y la validación del id (400). El caso de uso se reemplaza por un fake/mock.
@WebMvcTest(ClienteController.class)
@Import({ /* config del advice, ProblemDetailFactory, properties necesarias */ })
public abstract class ContractBaseTest {
    @Autowired MockMvc mockMvc;
    @MockitoBean ObtenerClienteUseCase obtenerCliente;   // Boot 4: @MockitoBean (no @MockBean)

    @BeforeEach
    void setup() {
        given(obtenerCliente.obtener("1")).willReturn(
            new Cliente("1", "Ana Quispe", "45879632", "ana.quispe@mitelco.dev"));
        given(obtenerCliente.obtener("99")).willThrow(new ClienteNoEncontradoException("99"));
        RestAssuredMockMvc.mockMvc(mockMvc);
    }
}
```

> Contratos del productor (spec §8): **200** (id `1`), **404** (id `99`) y **400** (id `abc`).

### Consumidor (`bff-consumo`)

> ⚠️ Sin los dos ajustes marcados abajo, el contexto de Spring de la prueba **no arranca**. Diagnóstico completo en
> [10 · Hallazgos](10-hallazgos-paso-0.md).

```kotlin
// bff-consumo/build.gradle.kts
dependencyManagement {
    imports {
        mavenBom("org.springframework.cloud:spring-cloud-dependencies:2026.0.0")
        mavenBom("org.springframework.cloud:spring-cloud-contract-dependencies:5.0.3")
    }
    // ⚠️ Spring Cloud 2026.0.0 sube test-support a 5.1.0 (Maven Resolver 2.x) y rompe Stub Runner 5.0.3
    dependencies { dependency("org.springframework.cloud:spring-cloud-test-support:5.0.2") }
}

dependencies {
    testImplementation("org.springframework.cloud:spring-cloud-starter-contract-stub-runner")
    testRuntimeOnly("io.projectreactor:reactor-core") // ⚠️ Stub Runner lo necesita aunque la app no sea reactiva
}

// Antes de probar el consumidor, el productor publica sus stubs en ~/.m2
tasks.test {
    dependsOn(":ms-clientes:publishToMavenLocal")
}
```

```java
@SpringBootTest
@AutoConfigureStubRunner(
    ids = "com.mitelco:ms-clientes:+:stubs:9101",      // groupId:artifactId:versión:clasificador:puerto
    stubsMode = StubRunnerProperties.StubsMode.LOCAL)  // lo busca en ~/.m2
@TestPropertySource(properties = "app.servicios.ms-clientes-url=http://localhost:9101")
class ClientesRestAdapterContractTest {
    @Autowired ClientesPort clientesPort;

    @Test void obtieneClienteSegunContrato() {
        assertThat(clientesPort.obtenerCliente("1").nombre()).isEqualTo("Ana Quispe");
    }
    @Test void clienteInexistenteLanzaExcepcion() {
        assertThatThrownBy(() -> clientesPort.obtenerCliente("99"))
            .isInstanceOf(ClienteNoEncontradoException.class);
    }
}
```

**Orden en CI:** `ms-clientes` publica sus stubs (`publishToMavenLocal` → `~/.m2`) **antes** de que corran las pruebas
de `bff-consumo`. Gracias al `dependsOn`, un simple `./gradlew build` respeta ese orden solo.
En una empresa real los stubs se publican en Nexus/Artifactory/CodeArtifact (`stubsMode = REMOTE`).

### Consumer-driven vs producer-driven

- **Consumer-driven** (la idea original): el consumidor propone el contrato (PR al repo del productor), el productor lo cumple.
- En este proyecto el contrato vive en el productor por simplicidad, pero lo ideal es que lo escriba/acuerde el equipo del BFF.
- **Pact** es la alternativa más usada cuando hay muchos lenguajes (el consumidor genera el "pact" y un *broker* lo comparte).

## 3. Pirámide de pruebas del proyecto

```
            ▲   E2E (no en el alcance; mención: Playwright)
           ▲▲▲  Contrato (Spring Cloud Contract)  ← integración entre equipos
         ▲▲▲▲▲  Slice / componente (@WebMvcTest, TestBed + Vitest)
       ▲▲▲▲▲▲▲  Unitarias (dominio, servicios con fakes)
```

## 4. Checklist de code review

- [ ] ¿El dominio importa algo de Spring? (no debería)
- [ ] ¿Las llamadas remotas tienen timeout?
- [ ] ¿Se distingue dependencia crítica vs no crítica?
- [ ] ¿Errores en formato `ProblemDetail`, sin stacktraces expuestos?
- [ ] ¿El endpoint está documentado en OpenAPI (incluidos errores)?
- [ ] ¿Hay prueba para el caso feliz **y** para el degradado?
- [ ] Frontend: ¿`@for` tiene `track`? ¿se maneja el estado de carga y error?
- [ ] ¿Logs útiles (qué falló y para qué cliente) sin datos sensibles (email, documento completo)?
