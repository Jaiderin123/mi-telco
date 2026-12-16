package com.mitelco.msclientes;

import com.mitelco.msclientes.application.port.in.ObtenerClienteUseCase;
import com.mitelco.msclientes.application.service.ObtenerClienteService;
import com.mitelco.msclientes.domain.model.Cliente;
import com.mitelco.msclientes.infrastructure.config.ErroresProperties;
import com.mitelco.msclientes.infrastructure.adapter.in.web.ClienteController;
import com.mitelco.msclientes.infrastructure.adapter.in.web.ProblemDetailFactory;
import io.restassured.module.mockmvc.RestAssuredMockMvc;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Base de las pruebas de contrato generadas. Usa el contexto web real (@WebMvcTest): se verifican también
 * el @RestControllerAdvice, messages.properties y la validación del id. El caso de uso usa un repositorio falso.
 */
@WebMvcTest(ClienteController.class)
@Import({ProblemDetailFactory.class, ContractBaseTest.CasoDeUsoDePrueba.class})
public abstract class ContractBaseTest {

    @Autowired
    MockMvc mockMvc;

    @BeforeEach
    void configurar() {
        RestAssuredMockMvc.mockMvc(mockMvc);
    }

    @TestConfiguration
    @EnableConfigurationProperties(ErroresProperties.class)
    static class CasoDeUsoDePrueba {

        @Bean
        ObtenerClienteUseCase obtenerClienteUseCase() {
            var clientes = Map.of("1", new Cliente("1", "Ana Quispe", "45879632", "ana.quispe@mitelco.dev"));
            return new ObtenerClienteService(id -> Optional.ofNullable(clientes.get(id)));
        }
    }
}
