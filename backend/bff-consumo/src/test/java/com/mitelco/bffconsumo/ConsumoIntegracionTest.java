package com.mitelco.bffconsumo;

import static org.assertj.core.api.Assertions.assertThat;

import com.mitelco.bffconsumo.testsupport.IntegracionBase;
import com.mitelco.bffconsumo.testsupport.ServidorFalso;
import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Recorrido completo por HTTP real: BFF contra ms-clientes y ms-lineas falsos. */
class ConsumoIntegracionTest extends IntegracionBase {

    private static final String CORRELACION = "corr-integracion-1";

    @LocalServerPort
    private int puerto;

    @Autowired
    private CircuitBreakerRegistry registro;

    private final HttpClient http = HttpClient.newHttpClient();
    private final JsonMapper json = JsonMapper.builder().build();

    @BeforeEach
    void reiniciar() {
        CLIENTES.reiniciar();
        LINEAS.reiniciar();
        registro.circuitBreaker("lineas").reset();
    }

    private HttpResponse<String> get(String ruta, String correlationId) throws Exception {
        var peticion = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + puerto + ruta)).GET();
        if (correlationId != null) {
            peticion.header("X-Correlation-Id", correlationId);
        }
        return http.send(peticion.build(), HttpResponse.BodyHandlers.ofString());
    }

    @Test
    void respuestaNormalCompuestaConElIdDeCorrelacionEnAmbosServicios() throws Exception {
        CLIENTES.responde(200, CLIENTE_ANA);
        LINEAS.responde(200, LINEAS_ANA);

        var respuesta = get("/bff/consumo/1", CORRELACION);

        assertThat(respuesta.statusCode()).isEqualTo(200);
        assertThat(respuesta.headers().firstValue("X-Correlation-Id")).contains(CORRELACION);
        JsonNode cuerpo = json.readTree(respuesta.body());
        assertThat(cuerpo.path("cliente").path("documentoEnmascarado").asString()).isEqualTo("****9632");
        assertThat(cuerpo.path("cliente").has("email")).isFalse();
        assertThat(cuerpo.path("consumoDisponible").asBoolean()).isTrue();
        assertThat(cuerpo.path("lineas").get(0).path("porcentajeDatosUsados").asDouble()).isEqualTo(46.3);
        assertThat(CLIENTES.peticiones()).extracting(ServidorFalso.PeticionRecibida::correlationId)
                .containsExactly(CORRELACION);
        assertThat(LINEAS.peticiones()).extracting(ServidorFalso.PeticionRecibida::correlationId)
                .containsExactly(CORRELACION);
    }

    @Test
    void generaIdDeCorrelacionSiNoVieneYLoPropaga() throws Exception {
        CLIENTES.responde(200, CLIENTE_ANA);
        LINEAS.responde(200, LINEAS_ANA);

        var respuesta = get("/bff/consumo/1", null);

        var generado = respuesta.headers().firstValue("X-Correlation-Id").orElseThrow();
        assertThat(generado).hasSize(36);
        assertThat(CLIENTES.peticiones().getFirst().correlationId()).isEqualTo(generado);
        assertThat(LINEAS.peticiones().getFirst().correlationId()).isEqualTo(generado);
    }

    @Test
    void respuestaDegradadaSiMsLineasFalla() throws Exception {
        CLIENTES.responde(200, CLIENTE_ANA);
        LINEAS.responde(500, "{}");

        var respuesta = get("/bff/consumo/1", CORRELACION);

        assertThat(respuesta.statusCode()).isEqualTo(200);
        var cuerpo = json.readTree(respuesta.body());
        assertThat(cuerpo.path("consumoDisponible").asBoolean()).isFalse();
        assertThat(cuerpo.path("mensaje").asString())
                .isEqualTo("Tu consumo no está disponible en este momento. Inténtalo en unos minutos.");
        assertThat(cuerpo.path("lineas")).isEmpty();
        assertThat(cuerpo.path("cliente").path("nombre").asString()).isEqualTo("Ana Quispe");
    }

    @Test
    void clienteInexistenteDevuelve404() throws Exception {
        CLIENTES.responde(404, "{}");

        var respuesta = get("/bff/consumo/99", null);

        assertThat(respuesta.statusCode()).isEqualTo(404);
        assertThat(respuesta.headers().firstValue("Content-Type").orElse("")).contains("application/problem+json");
        assertThat(json.readTree(respuesta.body()).path("detail").asString()).isEqualTo("No existe el cliente 99");
        assertThat(LINEAS.totalPeticiones()).isZero();
    }

    @Test
    void msClientesCaidoDevuelve503() throws Exception {
        CLIENTES.responde(500, "{}");

        var respuesta = get("/bff/consumo/1", null);

        assertThat(respuesta.statusCode()).isEqualTo(503);
        assertThat(json.readTree(respuesta.body()).path("type").asString())
                .isEqualTo("https://mitelco.dev/errores/servicio-no-disponible");
        assertThat(LINEAS.totalPeticiones()).isZero();
    }

    @Test
    void idInvalidoDevuelve400SinLlamarANadie() throws Exception {
        var respuesta = get("/bff/consumo/abc", null);

        assertThat(respuesta.statusCode()).isEqualTo(400);
        assertThat(CLIENTES.totalPeticiones()).isZero();
        assertThat(LINEAS.totalPeticiones()).isZero();
    }

    @Test
    void saludUpAunqueElCircuitoDeLineasEsteAbierto() throws Exception {
        CLIENTES.responde(200, CLIENTE_ANA);
        LINEAS.responde(500, "{}");
        for (var i = 0; i < 5; i++) {
            get("/bff/consumo/1", null);
        }
        assertThat(registro.circuitBreaker("lineas").getState()).isEqualTo(CircuitBreaker.State.OPEN);

        var respuesta = get("/actuator/health", null);

        assertThat(respuesta.statusCode()).isEqualTo(200);
        var salud = json.readTree(respuesta.body());
        assertThat(salud.path("status").asString()).isEqualTo("UP");
        assertThat(salud.path("components").has("circuitBreakers")).isTrue();
        assertThat(salud.path("components").path("circuitBreakers").path("details").path("lineas")
                .path("details").path("state").asString()).isEqualTo("OPEN");
    }

    @Test
    void swaggerExponeElTituloDelServicio() throws Exception {
        var respuesta = get("/v3/api-docs", null);

        assertThat(respuesta.statusCode()).isEqualTo(200);
        var info = json.readTree(respuesta.body()).path("info");
        assertThat(info.path("title").asString()).isEqualTo("MiTelco · bff-consumo");
        assertThat(info.path("version").asString()).isEqualTo("0.1.0");
    }
}
