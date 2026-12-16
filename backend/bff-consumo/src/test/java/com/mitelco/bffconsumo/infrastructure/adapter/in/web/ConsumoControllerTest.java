package com.mitelco.bffconsumo.infrastructure.adapter.in.web;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.mitelco.bffconsumo.application.port.in.ConsultarConsumoUseCase;
import com.mitelco.bffconsumo.domain.exception.ClienteNoEncontradoException;
import com.mitelco.bffconsumo.domain.exception.ServicioNoDisponibleException;
import com.mitelco.bffconsumo.domain.model.ClienteResumen;
import com.mitelco.bffconsumo.domain.model.ConsumoCliente;
import com.mitelco.bffconsumo.domain.model.LineaConsumo;
import com.mitelco.bffconsumo.domain.model.TipoLinea;
import com.mitelco.bffconsumo.infrastructure.config.CorsConfig;
import com.mitelco.bffconsumo.infrastructure.config.CorsProperties;
import com.mitelco.bffconsumo.infrastructure.config.ErroresProperties;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(ConsumoController.class)
@Import({ProblemDetailFactory.class, CorrelationIdFilter.class, CorsConfig.class,
        ConsumoControllerTest.PropiedadesDePrueba.class})
class ConsumoControllerTest {

    /** Los slices web no escanean {@code @ConfigurationProperties}: se registran las que usa la capa web. */
    @TestConfiguration
    @EnableConfigurationProperties({ErroresProperties.class, CorsProperties.class})
    static class PropiedadesDePrueba {
    }

    private static final ClienteResumen ANA = new ClienteResumen("1", "Ana Quispe", "45879632");

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private ConsultarConsumoUseCase useCase;

    @Test
    void devuelveConsumoNormalConPorcentajeYDocumentoEnmascarado() throws Exception {
        var linea = new LineaConsumo("987654321", TipoLinea.POSTPAGO, "Postpago Ilimitado 69.90", 18.5, 40.0, 320);
        when(useCase.consultar("1")).thenReturn(ConsumoCliente.completo(ANA, List.of(linea)));

        mvc.perform(get("/bff/consumo/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cliente.id").value("1"))
                .andExpect(jsonPath("$.cliente.nombre").value("Ana Quispe"))
                .andExpect(jsonPath("$.cliente.documentoEnmascarado").value("****9632"))
                .andExpect(jsonPath("$.cliente.email").doesNotExist())
                .andExpect(jsonPath("$.cliente.documento").doesNotExist())
                .andExpect(jsonPath("$.consumoDisponible").value(true))
                .andExpect(jsonPath("$.mensaje").isEmpty())
                .andExpect(jsonPath("$.lineas[0].numero").value("987654321"))
                .andExpect(jsonPath("$.lineas[0].tipo").value("POSTPAGO"))
                .andExpect(jsonPath("$.lineas[0].datosUsadosGB").value(18.5))
                .andExpect(jsonPath("$.lineas[0].datosTotalesGB").value(40.0))
                .andExpect(jsonPath("$.lineas[0].porcentajeDatosUsados").value(46.3))
                .andExpect(jsonPath("$.lineas[0].minutosUsados").value(320));
    }

    @Test
    void devuelveRespuestaDegradadaConMensajeDeMessagesProperties() throws Exception {
        when(useCase.consultar("1")).thenReturn(ConsumoCliente.degradado(ANA));

        mvc.perform(get("/bff/consumo/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.consumoDisponible").value(false))
                .andExpect(jsonPath("$.mensaje")
                        .value("Tu consumo no está disponible en este momento. Inténtalo en unos minutos."))
                .andExpect(jsonPath("$.lineas").isEmpty());
    }

    @Test
    void clienteSinLineasEsDisponibleSinMensaje() throws Exception {
        when(useCase.consultar("3")).thenReturn(ConsumoCliente.completo(ANA, List.of()));

        mvc.perform(get("/bff/consumo/3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.consumoDisponible").value(true))
                .andExpect(jsonPath("$.mensaje").isEmpty())
                .andExpect(jsonPath("$.lineas").isEmpty());
    }

    @Test
    void devuelve404ProblemDetailSiElClienteNoExiste() throws Exception {
        when(useCase.consultar("99")).thenThrow(new ClienteNoEncontradoException("99"));

        mvc.perform(get("/bff/consumo/99"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.type").value("https://mitelco.dev/errores/cliente-no-encontrado"))
                .andExpect(jsonPath("$.title").value("Cliente no encontrado"))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("No existe el cliente 99"))
                .andExpect(jsonPath("$.instance").value("/bff/consumo/99"));
    }

    @Test
    void devuelve503ProblemDetailSiClientesNoEstaDisponible() throws Exception {
        when(useCase.consultar("1")).thenThrow(new ServicioNoDisponibleException("caído", null));

        mvc.perform(get("/bff/consumo/1"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.type").value("https://mitelco.dev/errores/servicio-no-disponible"))
                .andExpect(jsonPath("$.title").value("Servicio no disponible"))
                .andExpect(jsonPath("$.status").value(503))
                .andExpect(jsonPath("$.detail").value("No pudimos obtener los datos del cliente. Inténtalo más tarde."))
                .andExpect(jsonPath("$.instance").value("/bff/consumo/1"));
    }

    @Test
    void devuelve400SinLlamarAlCasoDeUsoSiElIdNoEsNumerico() throws Exception {
        mvc.perform(get("/bff/consumo/abc"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.type").value("https://mitelco.dev/errores/parametro-invalido"))
                .andExpect(jsonPath("$.title").value("Parámetro inválido"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value("El id 'abc' no es válido: debe ser numérico"))
                .andExpect(jsonPath("$.instance").value("/bff/consumo/abc"));

        verify(useCase, never()).consultar(anyString());
    }

    @Test
    void rechazaIdsConMasDeDiezDigitos() throws Exception {
        mvc.perform(get("/bff/consumo/12345678901"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.type").value("https://mitelco.dev/errores/parametro-invalido"));

        verify(useCase, never()).consultar(anyString());
    }

    @Test
    void devuelve500SinStacktraceParaErroresNoControlados() throws Exception {
        when(useCase.consultar("1")).thenThrow(new IllegalStateException("fallo interno con detalles"));

        mvc.perform(get("/bff/consumo/1"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.type").value("https://mitelco.dev/errores/error-interno"))
                .andExpect(jsonPath("$.title").value("Error interno"))
                .andExpect(jsonPath("$.detail").value("Ocurrió un error inesperado."))
                .andExpect(jsonPath("$.trace").doesNotExist());
    }

    @Test
    void generaYDevuelveElIdDeCorrelacion() throws Exception {
        when(useCase.consultar("1")).thenReturn(ConsumoCliente.degradado(ANA));

        mvc.perform(get("/bff/consumo/1"))
                .andExpect(header().exists("X-Correlation-Id"));
        mvc.perform(get("/bff/consumo/1").header("X-Correlation-Id", "abc-123"))
                .andExpect(header().string("X-Correlation-Id", "abc-123"));
    }

    @Test
    void reemplazaIdsDeCorrelacionConFormatoInseguro() throws Exception {
        when(useCase.consultar("1")).thenReturn(ConsumoCliente.degradado(ANA));

        var respuesta = mvc.perform(get("/bff/consumo/1").header("X-Correlation-Id", "mal valor con espacios"))
                .andExpect(status().isOk())
                .andReturn().getResponse();

        org.assertj.core.api.Assertions.assertThat(respuesta.getHeader("X-Correlation-Id"))
                .isNotEqualTo("mal valor con espacios")
                .hasSize(36);
    }

    @Test
    void permiteCorsDesdeLosOrigenesConfigurados() throws Exception {
        mvc.perform(options("/bff/consumo/1")
                        .header("Origin", "http://localhost:4201")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:4201"));

        mvc.perform(options("/bff/consumo/1")
                        .header("Origin", "http://otro-sitio.example")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden());
    }
}
