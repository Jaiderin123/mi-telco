package com.mitelco.bffconsumo.infrastructure.adapter.out.rest;

import com.mitelco.bffconsumo.application.port.out.LineasPort;
import com.mitelco.bffconsumo.application.port.out.ResultadoLineas;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.cloud.client.circuitbreaker.CircuitBreaker;
import org.springframework.cloud.client.circuitbreaker.CircuitBreakerFactory;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.web.client.RestClient;

/**
 * Adaptador de salida hacia ms-lineas (sistema legado, lento o inestable). Envuelve la llamada en el
 * circuit breaker {@code lineas}; cualquier fallo (error, timeout, circuito abierto) se traduce a
 * {@link ResultadoLineas.NoDisponibles}.
 */
public class LineasRestAdapter implements LineasPort {

    static final String CIRCUITO = "lineas";

    private static final Logger log = LoggerFactory.getLogger(LineasRestAdapter.class);
    private static final ParameterizedTypeReference<List<LineaDto>> LISTA_LINEAS = new ParameterizedTypeReference<>() {
    };

    private final RestClient client;
    private final CircuitBreaker circuitBreaker;

    public LineasRestAdapter(RestClient client, CircuitBreakerFactory<?, ?> factory) {
        this.client = client;
        this.circuitBreaker = factory.create(CIRCUITO);
    }

    @Override
    public ResultadoLineas obtenerLineas(String clienteId) {
        // El TimeLimiter ejecuta el supplier en otro hilo y el MDC no viaja: se captura aquí y se restaura allá
        var contextoMdc = MDC.getCopyOfContextMap();
        return circuitBreaker.run(
                () -> conMdc(contextoMdc, () -> consultar(clienteId)),
                error -> {
                    log.warn("ms-lineas no disponible clienteId={} causa={}", clienteId, error.toString());
                    return new ResultadoLineas.NoDisponibles(error.getClass().getSimpleName());
                });
    }

    private ResultadoLineas consultar(String clienteId) {
        var lineas = client.get()
                .uri("/clientes/{clienteId}/lineas", clienteId)
                .retrieve()
                .body(LISTA_LINEAS);
        if (lineas == null) {
            throw new IllegalStateException("ms-lineas devolvió un cuerpo vacío");
        }
        return new ResultadoLineas.Disponibles(lineas.stream().map(LineaDto::toDomain).toList());
    }

    /** Ejecuta la acción con el MDC indicado y deja el del hilo tal como estaba. */
    private static <T> T conMdc(Map<String, String> contexto, Supplier<T> accion) {
        var contextoPrevio = MDC.getCopyOfContextMap();
        if (contexto != null) {
            MDC.setContextMap(contexto);
        }
        try {
            return accion.get();
        }
        finally {
            if (contextoPrevio != null) {
                MDC.setContextMap(contextoPrevio);
            }
            else {
                MDC.clear();
            }
        }
    }
}
