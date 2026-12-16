package com.mitelco.bffconsumo.application.port.in;

import com.mitelco.bffconsumo.domain.model.ConsumoCliente;

/** Caso de uso: consultar el consumo del mes de un cliente. */
public interface ConsultarConsumoUseCase {

    ConsumoCliente consultar(String clienteId);
}
