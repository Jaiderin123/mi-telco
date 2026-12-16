package com.mitelco.msclientes.application.service;

import com.mitelco.msclientes.application.port.in.ObtenerClienteUseCase;
import com.mitelco.msclientes.application.port.out.ClienteRepositoryPort;
import com.mitelco.msclientes.domain.exception.ClienteNoEncontradoException;
import com.mitelco.msclientes.domain.model.Cliente;

public class ObtenerClienteService implements ObtenerClienteUseCase {

    private final ClienteRepositoryPort clienteRepository;

    public ObtenerClienteService(ClienteRepositoryPort clienteRepository) {
        this.clienteRepository = clienteRepository;
    }

    @Override
    public Cliente obtener(String id) {
        return clienteRepository.buscarPorId(id)
                .orElseThrow(() -> new ClienteNoEncontradoException(id));
    }
}
