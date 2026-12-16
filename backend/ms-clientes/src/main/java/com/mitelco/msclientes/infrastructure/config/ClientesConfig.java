package com.mitelco.msclientes.infrastructure.config;

import com.mitelco.msclientes.application.port.in.ObtenerClienteUseCase;
import com.mitelco.msclientes.application.port.out.ClienteRepositoryPort;
import com.mitelco.msclientes.application.service.ObtenerClienteService;
import com.mitelco.msclientes.infrastructure.adapter.out.memory.InMemoryClienteRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tools.jackson.databind.json.JsonMapper;

/**
 * Ensambla el hexágono: el núcleo no usa anotaciones de Spring, sus piezas se registran aquí.
 */
@Configuration
class ClientesConfig {

    @Bean
    ClienteRepositoryPort clienteRepositoryPort(JsonMapper jsonMapper, ClientesProperties propiedades) {
        return new InMemoryClienteRepository(jsonMapper, propiedades.datosSemilla());
    }

    @Bean
    ObtenerClienteUseCase obtenerClienteUseCase(ClienteRepositoryPort clienteRepository) {
        return new ObtenerClienteService(clienteRepository);
    }
}
