package com.mitelco.msclientes.infrastructure.adapter.in.web;

import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.mitelco.msclientes.application.port.in.ObtenerClienteUseCase;
import com.mitelco.msclientes.application.service.ObtenerClienteService;
import com.mitelco.msclientes.domain.model.Cliente;
import com.mitelco.msclientes.infrastructure.config.ErroresProperties;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(ClienteController.class)
@Import({ProblemDetailFactory.class, ClienteControllerTest.CasoDeUsoDePrueba.class})
class ClienteControllerTest {

    private static final String BASE = "https://mitelco.dev/errores/";

    @Autowired
    MockMvc mockMvc;

    @Test
    void devuelve200ConElCliente() throws Exception {
        mockMvc.perform(get("/clientes/1"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.id").value("1"))
                .andExpect(jsonPath("$.nombre").value("Ana Quispe"))
                .andExpect(jsonPath("$.documento").value("45879632"))
                .andExpect(jsonPath("$.email").value("ana.quispe@mitelco.dev"));
    }

    @Test
    void devuelve404ConProblemDetailSiNoExiste() throws Exception {
        mockMvc.perform(get("/clientes/99"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.type").value(BASE + "cliente-no-encontrado"))
                .andExpect(jsonPath("$.title").value("Cliente no encontrado"))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("No existe el cliente 99"))
                .andExpect(jsonPath("$.instance").value("/clientes/99"));
    }

    @Test
    void devuelve400ConProblemDetailSiElIdNoEsNumerico() throws Exception {
        mockMvc.perform(get("/clientes/abc"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.type").value(BASE + "parametro-invalido"))
                .andExpect(jsonPath("$.title").value("Parámetro inválido"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value("El id 'abc' no es válido: debe ser numérico"))
                .andExpect(jsonPath("$.instance").value("/clientes/abc"));
    }

    @Test
    void devuelve400SiElIdTieneMasDeDiezDigitos() throws Exception {
        mockMvc.perform(get("/clientes/12345678901"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.type").value(BASE + "parametro-invalido"))
                .andExpect(jsonPath("$.detail").value("El id '12345678901' no es válido: debe ser numérico"));
    }

    @Test
    void devuelve500SinStacktraceEnErroresInesperados() throws Exception {
        mockMvc.perform(get("/clientes/500"))
                .andExpect(status().isInternalServerError())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.type").value(BASE + "error-interno"))
                .andExpect(jsonPath("$.title").value("Error interno"))
                .andExpect(jsonPath("$.detail").value("Ocurrió un error inesperado."))
                .andExpect(jsonPath("$.instance").value("/clientes/500"))
                .andExpect(content().string(not(containsString("fallo simulado"))));
    }

    @Test
    void devuelveProblemDetailEnErroresPropiosDeSpring() throws Exception {
        mockMvc.perform(post("/clientes/1"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(405))
                .andExpect(jsonPath("$.instance").value("/clientes/1"));
    }

    @Test
    void devuelveElIdDeCorrelacionRecibido() throws Exception {
        mockMvc.perform(get("/clientes/1").header("X-Correlation-Id", "corr-42"))
                .andExpect(header().string("X-Correlation-Id", "corr-42"));
    }

    @Test
    void generaElIdDeCorrelacionSiNoViene() throws Exception {
        mockMvc.perform(get("/clientes/1"))
                .andExpect(header().exists("X-Correlation-Id"));
    }

    @TestConfiguration
    @EnableConfigurationProperties(ErroresProperties.class)
    static class CasoDeUsoDePrueba {

        @Bean
        ObtenerClienteUseCase obtenerClienteUseCase() {
            var ana = new Cliente("1", "Ana Quispe", "45879632", "ana.quispe@mitelco.dev");
            return new ObtenerClienteService(id -> {
                if ("500".equals(id)) {
                    throw new IllegalStateException("fallo simulado");
                }
                return "1".equals(id) ? Optional.of(ana) : Optional.empty();
            });
        }
    }
}
