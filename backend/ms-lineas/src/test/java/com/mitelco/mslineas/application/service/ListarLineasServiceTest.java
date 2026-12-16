package com.mitelco.mslineas.application.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.mitelco.mslineas.application.port.out.LineaRepositoryPort;
import com.mitelco.mslineas.domain.model.Linea;
import com.mitelco.mslineas.domain.model.TipoLinea;
import java.util.List;
import org.junit.jupiter.api.Test;

class ListarLineasServiceTest {

    private static final Linea LINEA = new Linea("1", "987654321", TipoLinea.POSTPAGO,
            "Postpago Ilimitado 69.90", 18.5, 40.0, 320);

    private final LineaRepositoryPort repositorioFalso =
            clienteId -> "1".equals(clienteId) ? List.of(LINEA) : List.of();

    private final ListarLineasService servicio = new ListarLineasService(repositorioFalso);

    @Test
    void devuelveLasLineasDelCliente() {
        assertThat(servicio.listarPorCliente("1")).containsExactly(LINEA);
    }

    @Test
    void devuelveListaVaciaSiElClienteNoTieneLineas() {
        assertThat(servicio.listarPorCliente("3")).isEmpty();
    }

    @Test
    void devuelveListaVaciaSiElClienteEsDesconocido() {
        assertThat(servicio.listarPorCliente("99")).isEmpty();
    }
}
