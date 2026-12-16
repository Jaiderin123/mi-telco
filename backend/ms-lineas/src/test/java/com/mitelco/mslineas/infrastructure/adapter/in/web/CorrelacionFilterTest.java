package com.mitelco.mslineas.infrastructure.adapter.in.web;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.servlet.FilterChain;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class CorrelacionFilterTest {

    private final CorrelacionFilter filtro = new CorrelacionFilter();

    @Test
    void reutilizaElIdRecibidoLoPoneEnElMdcYLoDevuelve() throws Exception {
        var peticion = new MockHttpServletRequest();
        peticion.addHeader(CorrelacionFilter.CABECERA, "abc-123");
        var respuesta = new MockHttpServletResponse();
        var idEnMdc = new AtomicReference<String>();
        FilterChain cadena = (req, res) -> idEnMdc.set(MDC.get(CorrelacionFilter.CLAVE_MDC));

        filtro.doFilter(peticion, respuesta, cadena);

        assertThat(idEnMdc.get()).isEqualTo("abc-123");
        assertThat(respuesta.getHeader(CorrelacionFilter.CABECERA)).isEqualTo("abc-123");
        assertThat(MDC.get(CorrelacionFilter.CLAVE_MDC)).isNull();
    }

    @Test
    void generaUnUuidSiNoLlegaLaCabecera() throws Exception {
        var respuesta = new MockHttpServletResponse();
        var idEnMdc = new AtomicReference<String>();
        FilterChain cadena = (req, res) -> idEnMdc.set(MDC.get(CorrelacionFilter.CLAVE_MDC));

        filtro.doFilter(new MockHttpServletRequest(), respuesta, cadena);

        assertThat(idEnMdc.get()).isNotBlank();
        assertThat(respuesta.getHeader(CorrelacionFilter.CABECERA)).isEqualTo(idEnMdc.get());
        assertThat(java.util.UUID.fromString(idEnMdc.get())).isNotNull();
        assertThat(MDC.get(CorrelacionFilter.CLAVE_MDC)).isNull();
    }

    @Test
    void limpiaElMdcAunqueLaCadenaFalle() {
        var peticion = new MockHttpServletRequest();
        FilterChain cadena = (req, res) -> {
            throw new IllegalStateException("fallo");
        };

        try {
            filtro.doFilter(peticion, new MockHttpServletResponse(), cadena);
        } catch (Exception esperada) {
            assertThat(esperada).isInstanceOf(IllegalStateException.class);
        }

        assertThat(MDC.get(CorrelacionFilter.CLAVE_MDC)).isNull();
    }
}
