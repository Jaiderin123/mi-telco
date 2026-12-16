package com.mitelco.bffconsumo.infrastructure.adapter.in.web;

import com.mitelco.bffconsumo.infrastructure.config.Correlacion;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.UUID;
import java.util.regex.Pattern;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Lee (o genera) el {@code X-Correlation-Id}, lo pone en el MDC, lo devuelve en la respuesta y lo limpia
 * al terminar. Un valor entrante con formato no seguro se reemplaza por un UUID (evita falsear logs).
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class CorrelationIdFilter extends OncePerRequestFilter {

    private static final Pattern FORMATO_SEGURO = Pattern.compile("^[A-Za-z0-9._-]{1,64}$");

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        var entrante = request.getHeader(Correlacion.CABECERA);
        var correlationId = entrante != null && FORMATO_SEGURO.matcher(entrante).matches()
                ? entrante : UUID.randomUUID().toString();
        MDC.put(Correlacion.CLAVE_MDC, correlationId);
        response.setHeader(Correlacion.CABECERA, correlationId);
        try {
            chain.doFilter(request, response);
        }
        finally {
            MDC.remove(Correlacion.CLAVE_MDC);
        }
    }
}
