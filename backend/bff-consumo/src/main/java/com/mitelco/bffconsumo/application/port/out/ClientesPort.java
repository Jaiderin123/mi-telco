package com.mitelco.bffconsumo.application.port.out;

import com.mitelco.bffconsumo.domain.model.ClienteResumen;

/** Obtiene los datos del cliente. Dependencia crítica: ante fallo lanza excepción, no degrada. */
public interface ClientesPort {

    /**
     * @throws com.mitelco.bffconsumo.domain.exception.ClienteNoEncontradoException si el cliente no existe
     * @throws com.mitelco.bffconsumo.domain.exception.ServicioNoDisponibleException si el servicio falla
     */
    ClienteResumen obtenerCliente(String clienteId);
}
