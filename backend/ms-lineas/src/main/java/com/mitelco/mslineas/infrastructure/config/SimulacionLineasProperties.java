package com.mitelco.mslineas.infrastructure.config;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Parámetros de la simulación del sistema legado.
 *
 * @param retrasoMaximo retraso aleatorio máximo por llamada
 * @param tasaFallo     probabilidad (0 a 1) de responder 500
 */
@Validated
@ConfigurationProperties(prefix = "app.lineas")
public record SimulacionLineasProperties(
        @NotNull Duration retrasoMaximo,
        @DecimalMin("0.0") @DecimalMax("1.0") double tasaFallo) {
}
