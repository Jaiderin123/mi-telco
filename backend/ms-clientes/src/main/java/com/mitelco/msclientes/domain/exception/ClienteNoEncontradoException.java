package com.mitelco.msclientes.domain.exception;

/**
 * Se lanza cuando no existe un cliente con el id solicitado.
 */
public class ClienteNoEncontradoException extends RuntimeException {

    private final String clienteId;

    public ClienteNoEncontradoException(String clienteId) {
        super("Cliente no encontrado: " + clienteId);
        this.clienteId = clienteId;
    }

    public String clienteId() {
        return clienteId;
    }
}
