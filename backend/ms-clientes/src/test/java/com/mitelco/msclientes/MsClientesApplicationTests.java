package com.mitelco.msclientes;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class MsClientesApplicationTests {

    @Autowired
    MockMvc mockMvc;

    @Test
    void contextLoadsYSirveLosDatosSemilla() throws Exception {
        mockMvc.perform(get("/clientes/4"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Carlos Rojas"))
                .andExpect(jsonPath("$.documento").value("08765432"));
    }

    @Test
    void publicaLaDocumentacionOpenApi() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.info.title").value("MiTelco · ms-clientes"))
                .andExpect(jsonPath("$.info.version").value("0.1.0"))
                .andExpect(content().string(containsString("/clientes/{id}")));
    }

    @Test
    void exponeElHealthDeActuator() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }
}
