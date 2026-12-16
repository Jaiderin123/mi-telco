package com.mitelco.mslineas.infrastructure.adapter.out.memory;

import com.mitelco.mslineas.application.port.out.LineaRepositoryPort;
import com.mitelco.mslineas.domain.model.Linea;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.core.io.Resource;
import tools.jackson.databind.json.JsonMapper;

/** Repositorio en memoria que carga las líneas semilla desde un recurso JSON al construirse. */
public class InMemoryLineaRepository implements LineaRepositoryPort {

    private final Map<String, List<Linea>> lineasPorCliente;

    public InMemoryLineaRepository(Resource datosSemilla, JsonMapper jsonMapper) {
        this.lineasPorCliente = cargar(datosSemilla, jsonMapper);
    }

    @Override
    public List<Linea> buscarPorCliente(String clienteId) {
        return lineasPorCliente.getOrDefault(clienteId, List.of());
    }

    private static Map<String, List<Linea>> cargar(Resource datosSemilla, JsonMapper jsonMapper) {
        try (InputStream entrada = datosSemilla.getInputStream()) {
            return Arrays.stream(jsonMapper.readValue(entrada, Linea[].class))
                    .collect(Collectors.groupingBy(Linea::clienteId));
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo leer el recurso semilla " + datosSemilla, e);
        }
    }
}
