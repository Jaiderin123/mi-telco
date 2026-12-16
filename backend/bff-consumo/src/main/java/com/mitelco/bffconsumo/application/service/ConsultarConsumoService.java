package com.mitelco.bffconsumo.application.service;

import com.mitelco.bffconsumo.application.port.in.ConsultarConsumoUseCase;
import com.mitelco.bffconsumo.application.port.out.ClientesPort;
import com.mitelco.bffconsumo.application.port.out.LineasPort;
import com.mitelco.bffconsumo.application.port.out.ResultadoLineas;
import com.mitelco.bffconsumo.domain.model.ConsumoCliente;

/**
 * Orquesta la consulta: el cliente es crítico (si falla, falla todo) y las líneas son opcionales
 * (si no están disponibles se responde de forma degradada).
 */
public class ConsultarConsumoService implements ConsultarConsumoUseCase {

    private final ClientesPort clientesPort;
    private final LineasPort lineasPort;

    public ConsultarConsumoService(ClientesPort clientesPort, LineasPort lineasPort) {
        this.clientesPort = clientesPort;
        this.lineasPort = lineasPort;
    }

    @Override
    public ConsumoCliente consultar(String clienteId) {
        var cliente = clientesPort.obtenerCliente(clienteId);
        return switch (lineasPort.obtenerLineas(clienteId)) {
            case ResultadoLineas.Disponibles disponibles -> ConsumoCliente.completo(cliente, disponibles.lineas());
            case ResultadoLineas.NoDisponibles noDisponibles -> ConsumoCliente.degradado(cliente);
        };
    }
}
