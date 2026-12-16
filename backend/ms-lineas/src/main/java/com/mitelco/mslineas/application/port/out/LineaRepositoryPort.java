package com.mitelco.mslineas.application.port.out;

import com.mitelco.mslineas.domain.model.Linea;
import java.util.List;

/** Puerto de salida: origen de datos de las líneas. */
public interface LineaRepositoryPort {

    List<Linea> buscarPorCliente(String clienteId);
}
