package com.mitelco.mslineas.infrastructure.adapter.in.web;

import com.mitelco.mslineas.application.port.in.ListarLineasUseCase;
import com.mitelco.mslineas.domain.model.Linea;
import com.mitelco.mslineas.domain.model.TipoLinea;
import java.util.List;
import java.util.random.RandomGenerator;
import com.mitelco.mslineas.infrastructure.config.ErroresProperties;
import com.mitelco.mslineas.infrastructure.config.SimulacionLineasProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;

/** Fakes de los puertos y de la aleatoriedad para las pruebas de la capa web. */
@TestConfiguration
@EnableConfigurationProperties({ErroresProperties.class, SimulacionLineasProperties.class})
class FakesWeb {

    @Bean
    ListarLineasUseCase listarLineasUseCase() {
        return clienteId -> "1".equals(clienteId)
                ? List.of(new Linea("1", "987654321", TipoLinea.POSTPAGO, "Postpago Ilimitado 69.90",
                        18.5, 40.0, 320))
                : List.of();
    }

    @Bean
    RandomGenerator generadorAleatorio() {
        return RandomGenerator.getDefault();
    }
}
