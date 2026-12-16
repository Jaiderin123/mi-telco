package com.mitelco.bffconsumo.infrastructure.config;

import com.mitelco.bffconsumo.application.port.in.ConsultarConsumoUseCase;
import com.mitelco.bffconsumo.application.port.out.ClientesPort;
import com.mitelco.bffconsumo.application.port.out.LineasPort;
import com.mitelco.bffconsumo.application.service.ConsultarConsumoService;
import com.mitelco.bffconsumo.infrastructure.adapter.out.rest.ClientesRestAdapter;
import com.mitelco.bffconsumo.infrastructure.adapter.out.rest.LineasRestAdapter;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.cloud.client.circuitbreaker.CircuitBreakerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

/** Ensambla puertos, adaptadores y casos de uso (el núcleo no conoce Spring). */
@Configuration
public class ApplicationConfig {

    @Bean
    ClientesPort clientesPort(@Qualifier("clientesRestClient") RestClient client) {
        return new ClientesRestAdapter(client);
    }

    @Bean
    LineasPort lineasPort(@Qualifier("lineasRestClient") RestClient client, CircuitBreakerFactory<?, ?> factory) {
        return new LineasRestAdapter(client, factory);
    }

    @Bean
    ConsultarConsumoUseCase consultarConsumoUseCase(ClientesPort clientesPort, LineasPort lineasPort) {
        return new ConsultarConsumoService(clientesPort, lineasPort);
    }
}
