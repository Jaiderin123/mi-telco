package com.mitelco.msclientes.infrastructure.config;

import jakarta.validation.constraints.NotNull;
import java.net.URI;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * URI base con la que se construye el {@code type} de cada ProblemDetail.
 */
@Validated
@ConfigurationProperties(prefix = "app.errores")
public record ErroresProperties(@NotNull URI baseUri) {
}
