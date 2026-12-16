package com.mitelco.bffconsumo.infrastructure.config;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/** Configuración del catálogo de errores (RFC 9457). */
@Validated
@ConfigurationProperties(prefix = "app.errores")
public record ErroresProperties(@NotBlank String baseUri) {
}
