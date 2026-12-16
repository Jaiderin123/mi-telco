package com.mitelco.mslineas.infrastructure.config;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Configuración del catálogo de errores.
 *
 * @param baseUri URI base de los {@code type} de los errores (termina en {@code /})
 */
@Validated
@ConfigurationProperties(prefix = "app.errores")
public record ErroresProperties(@NotBlank String baseUri) {
}
