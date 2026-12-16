package com.mitelco.msclientes.infrastructure.adapter.in.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.concurrent.atomic.AtomicReference;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class CorrelacionFilterTest {

    private final CorrelacionFilter filtro = new CorrelacionFilter();

    @Test
    void usaElIdRecibidoLoPublicaEnElMdcYLoDevuelve() throws Exception {
        var request = new MockHttpServletRequest("GET", "/clientes/1");
        request.addHeader(CorrelacionFilter.CABECERA, "abc-123");
        var response = new MockHttpServletResponse();
        var visto = new AtomicReference<String>();

        filtro.doFilter(request, response, new MockFilterChain(new jakarta.servlet.http.HttpServlet() {
            @Override
            protected void service(jakarta.servlet.http.HttpServletRequest req,
                                   jakarta.servlet.http.HttpServletResponse res) {
                visto.set(MDC.get(CorrelacionFilter.CLAVE_MDC));
            }
        }));

        assertThat(visto.get()).isEqualTo("abc-123");
        assertThat(response.getHeader(CorrelacionFilter.CABECERA)).isEqualTo("abc-123");
    }

    @Test
    void generaUnUuidCuandoNoViene() throws Exception {
        var response = new MockHttpServletResponse();

        filtro.doFilter(new MockHttpServletRequest("GET", "/clientes/1"), response, new MockFilterChain());

        assertThat(UUID.fromString(response.getHeader(CorrelacionFilter.CABECERA))).isNotNull();
    }

    @Test
    void limpiaElMdcAlTerminar() throws Exception {
        var request = new MockHttpServletRequest("GET", "/clientes/1");
        request.addHeader(CorrelacionFilter.CABECERA, "abc-123");

        filtro.doFilter(request, new MockHttpServletResponse(), new MockFilterChain());

        assertThat(MDC.get(CorrelacionFilter.CLAVE_MDC)).isNull();
    }
}
