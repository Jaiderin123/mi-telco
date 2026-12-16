package com.mitelco.mslineas.application.port.in;

import com.mitelco.mslineas.domain.model.Linea;
import java.util.List;

/** Caso de uso: consultar las líneas de un cliente. */
public interface ListarLineasUseCase {

    /**
     * Devuelve las líneas del cliente; lista vacía si no tiene o si el cliente es desconocido.
     */
    List<Linea> listarPorCliente(String clienteId);
}
