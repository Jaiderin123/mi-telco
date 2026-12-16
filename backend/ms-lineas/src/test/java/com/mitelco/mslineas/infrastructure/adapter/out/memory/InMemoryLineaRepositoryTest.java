package com.mitelco.mslineas.infrastructure.adapter.out.memory;

import static org.assertj.core.api.Assertions.assertThat;

import com.mitelco.mslineas.domain.model.Linea;
import com.mitelco.mslineas.domain.model.TipoLinea;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import tools.jackson.databind.json.JsonMapper;

class InMemoryLineaRepositoryTest {

    private final InMemoryLineaRepository repositorio =
            new InMemoryLineaRepository(new ClassPathResource("data/lineas.json"), JsonMapper.builder().build());

    @Test
    void cargaLasDosLineasDelCliente1() {
        assertThat(repositorio.buscarPorCliente("1"))
                .extracting(Linea::numero, Linea::tipo)
                .containsExactly(
                        org.assertj.core.groups.Tuple.tuple("987654321", TipoLinea.POSTPAGO),
                        org.assertj.core.groups.Tuple.tuple("912345678", TipoLinea.PREPAGO));
    }

    @Test
    void cargaTodosLosCamposDeLaLinea() {
        assertThat(repositorio.buscarPorCliente("2")).containsExactly(
                new Linea("2", "945612378", TipoLinea.POSTPAGO, "Postpago Plus 49.90", 9.5, 10.0, 120));
    }

    @Test
    void cargaLaLineaSoloVozSinDatosIncluidos() {
        assertThat(repositorio.buscarPorCliente("4")).singleElement().satisfies(linea -> {
            assertThat(linea.datosTotalesGB()).isZero();
            assertThat(linea.minutosUsados()).isEqualTo(410);
        });
    }

    @Test
    void clienteSinLineasOInexistenteDevuelveListaVacia() {
        assertThat(repositorio.buscarPorCliente("3")).isEmpty();
        assertThat(repositorio.buscarPorCliente("99")).isEmpty();
    }
}
