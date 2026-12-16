package com.mitelco.bffconsumo.infrastructure.config;

import jakarta.validation.constraints.NotNull;
import java.net.URI;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/** URLs de los microservicios y timeout HTTP (variables MS_CLIENTES_URL, MS_LINEAS_URL, HTTP_TIMEOUT). */
@Validated
@ConfigurationProperties(prefix = "app.servicios")
public record ServiciosRemotosProperties(@NotNull URI msClientesUrl, @NotNull URI msLineasUrl,
        @NotNull Duration timeout) {
}
