package com.mitelco.mslineas.infrastructure.config;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Metadatos de la documentación OpenAPI.
 *
 * @param titulo  título mostrado en Swagger UI
 * @param version versión de la API
 */
@Validated
@ConfigurationProperties(prefix = "app.api")
public record ApiDocsProperties(@NotBlank String titulo, @NotBlank String version) {
}
