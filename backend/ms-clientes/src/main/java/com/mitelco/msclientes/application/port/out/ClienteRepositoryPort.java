package com.mitelco.msclientes.application.port.out;

import com.mitelco.msclientes.domain.model.Cliente;
import java.util.Optional;

public interface ClienteRepositoryPort {

    Optional<Cliente> buscarPorId(String id);
}
