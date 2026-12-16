package com.mitelco.bffconsumo.domain.exception;

/** Una dependencia crítica (ms-clientes) no está disponible; no existe respuesta degradada posible. */
public class ServicioNoDisponibleException extends RuntimeException {

    public ServicioNoDisponibleException(String mensaje, Throwable causa) {
        super(mensaje, causa);
    }
}
