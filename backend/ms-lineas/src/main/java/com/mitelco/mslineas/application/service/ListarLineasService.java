package com.mitelco.mslineas.application.service;

import com.mitelco.mslineas.application.port.in.ListarLineasUseCase;
import com.mitelco.mslineas.application.port.out.LineaRepositoryPort;
import com.mitelco.mslineas.domain.model.Linea;
import java.util.List;

/** Implementa la consulta de líneas sin validar la existencia del cliente. */
public class ListarLineasService implements ListarLineasUseCase {

    private final LineaRepositoryPort repositorio;

    public ListarLineasService(LineaRepositoryPort repositorio) {
        this.repositorio = repositorio;
    }

    @Override
    public List<Linea> listarPorCliente(String clienteId) {
        return repositorio.buscarPorCliente(clienteId);
    }
}
