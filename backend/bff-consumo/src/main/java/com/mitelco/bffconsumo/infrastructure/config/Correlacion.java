package com.mitelco.bffconsumo.infrastructure.config;

/** Constantes de la correlación de peticiones entre servicios. */
public final class Correlacion {

    /** Cabecera HTTP que viaja entre navegador, BFF y microservicios. */
    public static final String CABECERA = "X-Correlation-Id";

    /** Clave del MDC (visible en los logs). */
    public static final String CLAVE_MDC = "correlationId";

    private Correlacion() {
    }
}
