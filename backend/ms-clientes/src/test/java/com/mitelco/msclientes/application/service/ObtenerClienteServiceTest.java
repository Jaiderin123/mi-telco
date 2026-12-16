package com.mitelco.msclientes.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.mitelco.msclientes.domain.exception.ClienteNoEncontradoException;
import com.mitelco.msclientes.domain.model.Cliente;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class ObtenerClienteServiceTest {

    private static final Cliente ANA = new Cliente("1", "Ana Quispe", "45879632", "ana.quispe@mitelco.dev");

    private final Map<String, Cliente> almacen = Map.of(ANA.id(), ANA);
    private final ObtenerClienteService servicio = new ObtenerClienteService(id -> Optional.ofNullable(almacen.get(id)));

    @Test
    void devuelveElClienteCuandoExiste() {
        assertThat(servicio.obtener("1")).isEqualTo(ANA);
    }

    @Test
    void lanzaClienteNoEncontradoCuandoNoExiste() {
        assertThatThrownBy(() -> servicio.obtener("99"))
                .isInstanceOfSatisfying(ClienteNoEncontradoException.class,
                        ex -> assertThat(ex.clienteId()).isEqualTo("99"));
    }
}
