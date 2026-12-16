package com.mitelco.bffconsumo.infrastructure.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Metadatos de la documentación OpenAPI (Swagger UI en /swagger-ui.html). */
@Configuration
public class OpenApiConfig {

    @Bean
    OpenAPI openApi() {
        return new OpenAPI().info(new Info()
                .title("MiTelco · bff-consumo")
                .version("0.1.0")
                .description("BFF de la pantalla Mi consumo: compone cliente y líneas, y degrada si el consumo no está disponible."));
    }
}
