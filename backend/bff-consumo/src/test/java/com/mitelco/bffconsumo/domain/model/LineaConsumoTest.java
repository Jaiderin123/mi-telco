package com.mitelco.bffconsumo.domain.model;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class LineaConsumoTest {

    private static LineaConsumo linea(double usados, double totales) {
        return new LineaConsumo("987654321", TipoLinea.POSTPAGO, "Plan", usados, totales, 0);
    }

    @ParameterizedTest
    @CsvSource({"18.5, 40.0, 46.3", "2.1, 3.0, 70.0", "9.5, 10.0, 95.0", "0.0, 0.0, 0.0", "0.0, 10.0, 0.0",
            "1.0, 3.0, 33.3", "2.0, 3.0, 66.7"})
    void calculaPorcentajeConUnDecimal(double usados, double totales, double esperado) {
        assertThat(linea(usados, totales).porcentajeDatosUsados()).isEqualTo(esperado);
    }

    @Test
    void aplicaTopeDeCien() {
        assertThat(linea(12.0, 10.0).porcentajeDatosUsados()).isEqualTo(100.0);
    }

    @Test
    void devuelveCeroSinDatosIncluidosAunqueHayaUso() {
        assertThat(linea(1.0, 0.0).porcentajeDatosUsados()).isZero();
    }

    @Test
    void redondeaHalfUp() {
        // 1.25 / 10 * 100 = 12.5 exacto; 0.05 / 40 * 100 = 0.125 -> 0.1; 18.5 / 40 = 46.25 -> 46.3
        assertThat(linea(0.05, 40.0).porcentajeDatosUsados()).isEqualTo(0.1);
        assertThat(linea(18.5, 40.0).porcentajeDatosUsados()).isEqualTo(46.3);
    }
}
