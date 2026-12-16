package com.mitelco.mslineas.infrastructure.config;

import com.mitelco.mslineas.application.port.in.ListarLineasUseCase;
import com.mitelco.mslineas.application.port.out.LineaRepositoryPort;
import com.mitelco.mslineas.application.service.ListarLineasService;
import com.mitelco.mslineas.infrastructure.adapter.out.memory.InMemoryLineaRepository;
import java.util.random.RandomGenerator;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import tools.jackson.databind.json.JsonMapper;

/** Ensambla el hexágono: el núcleo no conoce Spring, aquí se registran sus piezas. */
@Configuration
public class LineasConfig {

    private static final String RECURSO_SEMILLA = "data/lineas.json";

    @Bean
    LineaRepositoryPort lineaRepository(JsonMapper jsonMapper) {
        return new InMemoryLineaRepository(new ClassPathResource(RECURSO_SEMILLA), jsonMapper);
    }

    @Bean
    ListarLineasUseCase listarLineasUseCase(LineaRepositoryPort repositorio) {
        return new ListarLineasService(repositorio);
    }

    /** Fuente de aleatoriedad inyectable para que la simulación sea determinista en pruebas. */
    @Bean
    RandomGenerator generadorAleatorio() {
        return RandomGenerator.getDefault();
    }
}
