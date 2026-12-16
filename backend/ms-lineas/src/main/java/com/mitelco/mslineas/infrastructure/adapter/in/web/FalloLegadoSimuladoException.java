package com.mitelco.mslineas.infrastructure.adapter.in.web;

/** Fallo provocado a propósito por la simulación del sistema legado. */
public class FalloLegadoSimuladoException extends RuntimeException {

    public FalloLegadoSimuladoException(String mensaje) {
        super(mensaje);
    }
}
