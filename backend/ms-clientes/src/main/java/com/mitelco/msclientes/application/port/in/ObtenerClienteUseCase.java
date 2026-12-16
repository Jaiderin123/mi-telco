package com.mitelco.msclientes.application.port.in;

import com.mitelco.msclientes.domain.model.Cliente;

public interface ObtenerClienteUseCase {

    /**
     * Devuelve el cliente con el id indicado.
     *
     * @throws com.mitelco.msclientes.domain.exception.ClienteNoEncontradoException si no existe
     */
    Cliente obtener(String id);
}
