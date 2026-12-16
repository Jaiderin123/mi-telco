package com.mitelco.msclientes.infrastructure.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class OpenApiConfig {

    @Bean
    OpenAPI openApi(DocumentacionProperties propiedades) {
        return new OpenAPI().info(new Info()
                .title(propiedades.titulo())
                .version(propiedades.version())
                .description(propiedades.descripcion()));
    }
}
