package com.mitelco.msclientes.infrastructure.config;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Metadatos de la documentación OpenAPI.
 */
@Validated
@ConfigurationProperties(prefix = "app.documentacion")
public record DocumentacionProperties(@NotBlank String titulo, @NotBlank String version, String descripcion) {
}
