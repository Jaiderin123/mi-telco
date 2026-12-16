package com.mitelco.bffconsumo.application.port.out;

/** Obtiene las líneas del cliente. Dependencia no crítica: nunca lanza, informa si no está disponible. */
public interface LineasPort {

    ResultadoLineas obtenerLineas(String clienteId);
}
