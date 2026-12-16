package com.mitelco.mslineas.domain.model;

/**
 * Línea móvil de un cliente con el consumo del ciclo actual.
 *
 * @param clienteId      identificador del titular
 * @param numero         número móvil de 9 dígitos
 * @param tipo           modalidad de la línea
 * @param plan           nombre comercial del plan
 * @param datosUsadosGB  datos consumidos en el ciclo (GB)
 * @param datosTotalesGB datos incluidos en el plan (GB)
 * @param minutosUsados  minutos consumidos en el ciclo
 */
public record Linea(
        String clienteId,
        String numero,
        TipoLinea tipo,
        String plan,
        double datosUsadosGB,
        double datosTotalesGB,
        int minutosUsados) {
}
