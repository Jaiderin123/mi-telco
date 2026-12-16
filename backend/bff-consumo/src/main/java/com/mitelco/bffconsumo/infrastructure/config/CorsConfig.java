package com.mitelco.bffconsumo.infrastructure.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** CORS: solo lectura (GET) desde los orígenes configurados. */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    private final CorsProperties propiedades;

    public CorsConfig(CorsProperties propiedades) {
        this.propiedades = propiedades;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/bff/**")
                .allowedOrigins(propiedades.origenesPermitidos().toArray(String[]::new))
                .allowedMethods("GET")
                .exposedHeaders(Correlacion.CABECERA);
    }
}
