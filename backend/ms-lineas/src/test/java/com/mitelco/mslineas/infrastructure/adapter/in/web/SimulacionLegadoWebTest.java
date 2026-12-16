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
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

/** Con tasa de fallo 1.0 toda llamada a la API de clientes responde 500 error-interno. */
@WebMvcTest(LineasController.class)
@ActiveProfiles("test")
@TestPropertySource(properties = "app.lineas.tasa-fallo=1.0")
@Import({FakesWeb.class, WebConfig.class})
class SimulacionLegadoWebTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void respondeConProblemDetailError500SinStacktrace() throws Exception {
        mockMvc.perform(get("/clientes/1/lineas"))
                .andExpect(status().isInternalServerError())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.type").value("https://mitelco.dev/errores/error-interno"))
                .andExpect(jsonPath("$.title").value("Error interno"))
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.detail").value("Ocurrió un error inesperado."))
                .andExpect(jsonPath("$.instance").value("/clientes/1/lineas"))
                .andExpect(jsonPath("$.trace").doesNotExist());
    }

    @Test
    void elErrorSimuladoTambienLlevaElIdDeCorrelacion() throws Exception {
        mockMvc.perform(get("/clientes/1/lineas").header("X-Correlation-Id", "corr-7"))
                .andExpect(status().isInternalServerError())
                .andExpect(header().string("X-Correlation-Id", "corr-7"));
    }
}
