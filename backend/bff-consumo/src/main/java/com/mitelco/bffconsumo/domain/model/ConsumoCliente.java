package com.mitelco.bffconsumo.domain.model;

import java.util.List;

/**
 * Composición para la pantalla "Mi consumo". No lleva textos: el mensaje del caso degradado
 * lo resuelve el adaptador de entrada.
 */
public record ConsumoCliente(ClienteResumen cliente, boolean consumoDisponible, List<LineaConsumo> lineas) {

    public ConsumoCliente {
        lineas = List.copyOf(lineas);
    }

    /** Respuesta con el consumo disponible (puede no tener líneas). */
    public static ConsumoCliente completo(ClienteResumen cliente, List<LineaConsumo> lineas) {
        return new ConsumoCliente(cliente, true, lineas);
    }

    /** Respuesta degradada: datos del cliente sin consumo. */
    public static ConsumoCliente degradado(ClienteResumen cliente) {
        return new ConsumoCliente(cliente, false, List.of());
    }
}
