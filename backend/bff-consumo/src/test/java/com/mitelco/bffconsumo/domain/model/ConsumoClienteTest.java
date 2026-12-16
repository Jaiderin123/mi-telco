package com.mitelco.bffconsumo.domain.model;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class ConsumoClienteTest {

    private final ClienteResumen cliente = new ClienteResumen("1", "Ana Quispe", "45879632");

    @Test
    void completoMarcaConsumoDisponible() {
        var linea = new LineaConsumo("987654321", TipoLinea.POSTPAGO, "Plan", 18.5, 40.0, 320);
        var consumo = ConsumoCliente.completo(cliente, List.of(linea));
        assertThat(consumo.consumoDisponible()).isTrue();
        assertThat(consumo.lineas()).containsExactly(linea);
    }

    @Test
    void completoPermiteClienteSinLineas() {
        var consumo = ConsumoCliente.completo(cliente, List.of());
        assertThat(consumo.consumoDisponible()).isTrue();
        assertThat(consumo.lineas()).isEmpty();
    }

    @Test
    void degradadoNoTieneLineas() {
        var consumo = ConsumoCliente.degradado(cliente);
        assertThat(consumo.consumoDisponible()).isFalse();
        assertThat(consumo.lineas()).isEmpty();
        assertThat(consumo.cliente()).isEqualTo(cliente);
    }
}
