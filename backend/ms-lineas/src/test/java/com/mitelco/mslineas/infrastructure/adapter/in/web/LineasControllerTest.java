package com.mitelco.mslineas.infrastructure.adapter.in.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.mitelco.mslineas.infrastructure.config.WebConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(LineasController.class)
@ActiveProfiles("test")
@Import({FakesWeb.class, WebConfig.class})
class LineasControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void devuelve200ConLasLineasDelCliente() throws Exception {
        mockMvc.perform(get("/clientes/1/lineas"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].numero").value("987654321"))
                .andExpect(jsonPath("$[0].tipo").value("POSTPAGO"))
                .andExpect(jsonPath("$[0].plan").value("Postpago Ilimitado 69.90"))
                .andExpect(jsonPath("$[0].datosUsadosGB").value(18.5))
                .andExpect(jsonPath("$[0].datosTotalesGB").value(40.0))
                .andExpect(jsonPath("$[0].minutosUsados").value(320))
                .andExpect(jsonPath("$[0].clienteId").doesNotExist());
    }

    @Test
    void devuelveListaVaciaSiNoHayLineas() throws Exception {
        mockMvc.perform(get("/clientes/3/lineas"))
                .andExpect(status().isOk())
                .andExpect(content().json("[]"));
    }

    @Test
    void devuelve400ConProblemDetailSiElIdNoEsNumerico() throws Exception {
        mockMvc.perform(get("/clientes/abc/lineas"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.type").value("https://mitelco.dev/errores/parametro-invalido"))
                .andExpect(jsonPath("$.title").value("Parámetro inválido"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value("El id 'abc' no es válido: debe ser numérico"))
                .andExpect(jsonPath("$.instance").value("/clientes/abc/lineas"));
    }

    @Test
    void devuelve400SiElIdTieneMasDeDiezDigitos() throws Exception {
        mockMvc.perform(get("/clientes/12345678901/lineas"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.type").value("https://mitelco.dev/errores/parametro-invalido"))
                .andExpect(jsonPath("$.detail").value("El id '12345678901' no es válido: debe ser numérico"));
    }

    @Test
    void propagaElIdDeCorrelacionEnLaRespuesta() throws Exception {
        mockMvc.perform(get("/clientes/1/lineas").header("X-Correlation-Id", "corr-42"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Correlation-Id", "corr-42"));
    }

    @Test
    void generaUnIdDeCorrelacionSiNoLlega() throws Exception {
        mockMvc.perform(get("/clientes/1/lineas"))
                .andExpect(header().exists("X-Correlation-Id"));
    }

    @Test
    void elErrorTambienLlevaElIdDeCorrelacion() throws Exception {
        mockMvc.perform(get("/clientes/abc/lineas").header("X-Correlation-Id", "corr-99"))
                .andExpect(status().isBadRequest())
                .andExpect(header().string("X-Correlation-Id", "corr-99"));
    }
}
