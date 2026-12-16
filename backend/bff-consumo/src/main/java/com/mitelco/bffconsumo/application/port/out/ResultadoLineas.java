package com.mitelco.bffconsumo.application.port.out;

import com.mitelco.bffconsumo.domain.model.LineaConsumo;
import java.util.List;

/** Resultado de consultar las líneas: el consumo puede no estar disponible. */
public sealed interface ResultadoLineas {

    /** Líneas obtenidas (la lista puede estar vacía si el cliente no tiene líneas). */
    record Disponibles(List<LineaConsumo> lineas) implements ResultadoLineas {
    }

    /** El sistema de consumo no respondió a tiempo o falló; {@code motivo} es técnico, para logs. */
    record NoDisponibles(String motivo) implements ResultadoLineas {
    }
}
