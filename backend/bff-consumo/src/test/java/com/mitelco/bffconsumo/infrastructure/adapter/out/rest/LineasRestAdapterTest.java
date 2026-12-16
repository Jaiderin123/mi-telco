package com.mitelco.bffconsumo.infrastructure.adapter.out.rest;

import static org.assertj.core.api.Assertions.assertThat;

import com.mitelco.bffconsumo.application.port.out.LineasPort;
import com.mitelco.bffconsumo.application.port.out.ResultadoLineas;
import com.mitelco.bffconsumo.domain.model.TipoLinea;
import com.mitelco.bffconsumo.testsupport.IntegracionBase;
import com.mitelco.bffconsumo.testsupport.ServidorFalso;
import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import java.time.Duration;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.beans.factory.annotation.Autowired;

/** Adaptador de líneas con la configuración real (application.yml) contra un ms-lineas falso. */
class LineasRestAdapterTest extends IntegracionBase {

    @Autowired
    private LineasPort lineasPort;

    @Autowired
    private CircuitBreakerRegistry registro;

    @BeforeEach
    void reiniciar() {
        LINEAS.reiniciar();
        registro.circuitBreaker("lineas").reset();
        MDC.clear();
    }

    @Test
    void devuelveLasLineasDisponibles() {
        LINEAS.responde(200, LINEAS_ANA);

        var resultado = lineasPort.obtenerLineas("1");

        assertThat(resultado).isInstanceOfSatisfying(ResultadoLineas.Disponibles.class, d -> {
            assertThat(d.lineas()).hasSize(1);
            var linea = d.lineas().getFirst();
            assertThat(linea.tipo()).isEqualTo(TipoLinea.POSTPAGO);
            assertThat(linea.datosUsadosGB()).isEqualTo(18.5);
            assertThat(linea.porcentajeDatosUsados()).isEqualTo(46.3);
        });
    }

    @Test
    void clienteSinLineasEsDisponibleYVacio() {
        LINEAS.responde(200, "[]");

        assertThat(lineasPort.obtenerLineas("3"))
                .isInstanceOfSatisfying(ResultadoLineas.Disponibles.class, d -> assertThat(d.lineas()).isEmpty());
    }

    @Test
    void errorDelServicioSeDegrada() {
        LINEAS.responde(500, "{}");

        assertThat(lineasPort.obtenerLineas("1")).isInstanceOf(ResultadoLineas.NoDisponibles.class);
    }

    @Test
    void respuestaLentaSeDegradaAProximadamenteDosSegundos() {
        LINEAS.responde(200, LINEAS_ANA).conRetrasoMs(3500);

        var inicio = System.nanoTime();
        var resultado = lineasPort.obtenerLineas("1");
        var transcurrido = Duration.ofNanos(System.nanoTime() - inicio);

        assertThat(resultado).isInstanceOf(ResultadoLineas.NoDisponibles.class);
        assertThat(transcurrido).isBetween(Duration.ofMillis(1800), Duration.ofMillis(3000));
    }

    @Test
    void circuitoAbiertoDegradaDeInmediatoSinLlamarAlServicio() {
        LINEAS.responde(500, "{}");
        for (var i = 0; i < 5; i++) {
            lineasPort.obtenerLineas("1");
        }
        assertThat(registro.circuitBreaker("lineas").getState()).isEqualTo(CircuitBreaker.State.OPEN);
        var llamadasPrevias = LINEAS.totalPeticiones();

        var inicio = System.nanoTime();
        var resultado = lineasPort.obtenerLineas("1");
        var transcurrido = Duration.ofNanos(System.nanoTime() - inicio);

        assertThat(resultado).isInstanceOfSatisfying(ResultadoLineas.NoDisponibles.class,
                n -> assertThat(n.motivo()).isEqualTo("CallNotPermittedException"));
        assertThat(transcurrido).isLessThan(Duration.ofMillis(200));
        assertThat(LINEAS.totalPeticiones()).isEqualTo(llamadasPrevias);
    }

    @Test
    void propagaElIdDeCorrelacionAunqueLaLlamadaCorraEnOtroHilo() {
        LINEAS.responde(200, LINEAS_ANA);
        MDC.put("correlationId", "corr-lineas-1");

        lineasPort.obtenerLineas("1");

        assertThat(LINEAS.peticiones()).extracting(ServidorFalso.PeticionRecibida::correlationId)
                .containsExactly("corr-lineas-1");
    }

    @Test
    void noDejaElMdcDelHiloLlamanteAlterado() {
        LINEAS.responde(200, LINEAS_ANA);
        MDC.put("correlationId", "corr-lineas-2");

        lineasPort.obtenerLineas("1");

        assertThat(MDC.get("correlationId")).isEqualTo("corr-lineas-2");
    }
}
