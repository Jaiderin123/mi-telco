package com.mitelco.msclientes.infrastructure.adapter.out.memory;

import com.mitelco.msclientes.application.port.out.ClienteRepositoryPort;
import com.mitelco.msclientes.domain.model.Cliente;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.core.io.Resource;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/**
 * Repositorio en memoria: carga los clientes de un archivo JSON al construirse.
 */
public class InMemoryClienteRepository implements ClienteRepositoryPort {

    private static final TypeReference<List<Cliente>> TIPO_LISTA = new TypeReference<>() {
    };

    private final Map<String, Cliente> clientesPorId;

    public InMemoryClienteRepository(JsonMapper jsonMapper, Resource datosSemilla) {
        this.clientesPorId = cargar(jsonMapper, datosSemilla).stream()
                .collect(Collectors.toUnmodifiableMap(Cliente::id, Function.identity()));
    }

    @Override
    public Optional<Cliente> buscarPorId(String id) {
        return Optional.ofNullable(clientesPorId.get(id));
    }

    private static List<Cliente> cargar(JsonMapper jsonMapper, Resource datosSemilla) {
        try (InputStream entrada = datosSemilla.getInputStream()) {
            return jsonMapper.readValue(entrada, TIPO_LISTA);
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudieron leer los datos semilla de clientes: " + datosSemilla, e);
        }
    }
}
