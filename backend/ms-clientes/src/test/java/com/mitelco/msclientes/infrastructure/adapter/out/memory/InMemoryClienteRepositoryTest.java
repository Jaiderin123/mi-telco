package com.mitelco.msclientes.infrastructure.adapter.out.memory;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.mitelco.msclientes.domain.model.Cliente;
import java.io.UncheckedIOException;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import tools.jackson.databind.json.JsonMapper;

class InMemoryClienteRepositoryTest {

    private final JsonMapper jsonMapper = JsonMapper.builder().build();

    @Test
    void cargaLosCuatroClientesSemilla() {
        var repositorio = new InMemoryClienteRepository(jsonMapper, new ClassPathResource("data/clientes.json"));

        assertThat(repositorio.buscarPorId("1")).contains(
                new Cliente("1", "Ana Quispe", "45879632", "ana.quispe@mitelco.dev"));
        assertThat(repositorio.buscarPorId("2")).map(Cliente::nombre).contains("Luis Mamani");
        assertThat(repositorio.buscarPorId("3")).map(Cliente::nombre).contains("Rosa Huamán");
        assertThat(repositorio.buscarPorId("4")).map(Cliente::documento).contains("08765432");
    }

    @Test
    void devuelveVacioParaUnIdInexistente() {
        var repositorio = new InMemoryClienteRepository(jsonMapper, new ClassPathResource("data/clientes.json"));

        assertThat(repositorio.buscarPorId("99")).isEmpty();
    }

    @Test
    void fallaSiNoExisteElArchivoSemilla() {
        assertThatThrownBy(() -> new InMemoryClienteRepository(jsonMapper, new ClassPathResource("data/no-existe.json")))
                .isInstanceOf(UncheckedIOException.class);
    }
}
