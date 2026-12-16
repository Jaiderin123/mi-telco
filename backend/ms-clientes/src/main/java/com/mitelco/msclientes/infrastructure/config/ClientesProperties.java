package com.mitelco.msclientes.infrastructure.config;

import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.core.io.Resource;
import org.springframework.validation.annotation.Validated;

/**
 * Configuración del repositorio de clientes en memoria.
 */
@Validated
@ConfigurationProperties(prefix = "app.clientes")
public record ClientesProperties(@NotNull Resource datosSemilla) {
}
