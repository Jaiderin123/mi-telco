package com.mitelco.bffconsumo.infrastructure.config;

import jakarta.validation.constraints.NotEmpty;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/** Orígenes autorizados a llamar al BFF desde el navegador (variable CORS_ORIGENES_PERMITIDOS). */
@Validated
@ConfigurationProperties(prefix = "app.cors")
public record CorsProperties(@NotEmpty List<String> origenesPermitidos) {
}
