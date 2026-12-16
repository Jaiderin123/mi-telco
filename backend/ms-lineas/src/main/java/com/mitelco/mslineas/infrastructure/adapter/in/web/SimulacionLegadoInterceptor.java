package com.mitelco.mslineas.infrastructure.adapter.in.web;

import com.mitelco.mslineas.infrastructure.config.SimulacionLineasProperties;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import java.util.random.RandomGenerator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * Simula un sistema legado lento e inestable: retrasa cada llamada entre 0 y el máximo configurado y, con la
 * probabilidad configurada, la hace fallar. Es infraestructura de entrada, no regla de negocio.
 */
public class SimulacionLegadoInterceptor implements HandlerInterceptor {

    private static final Logger log = LoggerFactory.getLogger(SimulacionLegadoInterceptor.class);

    private final SimulacionLineasProperties propiedades;
    private final RandomGenerator aleatorio;

    public SimulacionLegadoInterceptor(SimulacionLineasProperties propiedades, RandomGenerator aleatorio) {
        this.propiedades = propiedades;
        this.aleatorio = aleatorio;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws InterruptedException {
        Duration retraso = calcularRetraso();
        if (!retraso.isZero()) {
            Thread.sleep(retraso);
        }
        if (aleatorio.nextDouble() < propiedades.tasaFallo()) {
            log.warn("Fallo simulado del sistema legado ruta={} retrasoMs={}", request.getRequestURI(),
                    retraso.toMillis());
            throw new FalloLegadoSimuladoException("Fallo simulado del sistema legado");
        }
        return true;
    }

    /** Retraso uniforme entre 0 y el máximo configurado, ambos inclusive (milisegundos). */
    Duration calcularRetraso() {
        long maximoMs = propiedades.retrasoMaximo().toMillis();
        return Duration.ofMillis(aleatorio.nextLong(maximoMs + 1));
    }
}
