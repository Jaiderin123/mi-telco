package com.mitelco.bffconsumo.domain.model;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Consumo del ciclo actual de una línea móvil. */
public record LineaConsumo(String numero, TipoLinea tipo, String plan, double datosUsadosGB,
        double datosTotalesGB, int minutosUsados) {

    private static final BigDecimal CIEN = BigDecimal.valueOf(100);
    private static final int DECIMALES = 1;

    /**
     * Porcentaje de datos usados: redondeo HALF_UP a 1 decimal, acotado entre 0 y 100.
     * Si el plan no incluye datos (total 0) el porcentaje es 0.
     */
    public double porcentajeDatosUsados() {
        if (datosTotalesGB <= 0 || datosUsadosGB <= 0) {
            return 0.0;
        }
        var porcentaje = BigDecimal.valueOf(datosUsadosGB)
                .multiply(CIEN)
                .divide(BigDecimal.valueOf(datosTotalesGB), DECIMALES, RoundingMode.HALF_UP);
        return porcentaje.min(CIEN).doubleValue();
    }
}
