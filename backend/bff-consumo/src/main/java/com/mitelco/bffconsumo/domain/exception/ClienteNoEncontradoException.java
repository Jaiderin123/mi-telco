package com.mitelco.bffconsumo.domain.exception;

/** El cliente solicitado no existe. */
public class ClienteNoEncontradoException extends RuntimeException {

    private final String clienteId;

    public ClienteNoEncontradoException(String clienteId) {
        super("No existe el cliente " + clienteId);
        this.clienteId = clienteId;
    }

    public String clienteId() {
        return clienteId;
    }
}
