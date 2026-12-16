package com.mitelco.mslineas.infrastructure.adapter.in.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.mitelco.mslineas.infrastructure.config.SimulacionLineasProperties;
import java.time.Duration;
import java.util.random.RandomGenerator;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class SimulacionLegadoInterceptorTest {

    /** Generador determinista: devuelve siempre el valor indicado y registra la cota pedida. */
    private static final class AleatorioFijo implements RandomGenerator {
        private final double real;
        private final boolean elegirMaximo;
        long cotaSolicitada = -1;

        AleatorioFijo(double real, boolean elegirMaximo) {
            this.real = real;
            this.elegirMaximo = elegirMaximo;
        }

        @Override
        public long nextLong() {
            return 0;
        }

        @Override
        public long nextLong(long cota) {
            cotaSolicitada = cota;
            return elegirMaximo ? cota - 1 : 0;
        }

        @Override
        public double nextDouble() {
            return real;
        }
    }

    private static SimulacionLegadoInterceptor interceptor(String retraso, double tasaFallo, RandomGenerator azar) {
        var propiedades = new SimulacionLineasProperties(Duration.parse(retraso), tasaFallo);
        return new SimulacionLegadoInterceptor(propiedades, azar);
    }

    private static boolean ejecutar(SimulacionLegadoInterceptor interceptor) throws Exception {
        return interceptor.preHandle(new MockHttpServletRequest(), new MockHttpServletResponse(), new Object());
    }

    @Test
    void elRetrasoPedidoIncluyeElMaximoConfigurado() {
        var azar = new AleatorioFijo(0.99, true);

        Duration retraso = interceptor("PT4S", 0.0, azar).calcularRetraso();

        assertThat(azar.cotaSolicitada).isEqualTo(4001);
        assertThat(retraso).isEqualTo(Duration.ofSeconds(4));
    }

    @Test
    void conRetrasoMaximoCeroNoEspera() {
        var azar = new AleatorioFijo(0.99, true);

        assertThat(interceptor("PT0S", 0.0, azar).calcularRetraso()).isZero();
    }

    @Test
    void dormiraElRetrasoCalculadoSinSuperarElMaximo() throws Exception {
        var maximo = Duration.ofMillis(200);
        var interceptor = interceptor("PT0.2S", 0.0, new AleatorioFijo(0.99, true));

        long inicio = System.nanoTime();
        boolean continua = ejecutar(interceptor);
        Duration transcurrido = Duration.ofNanos(System.nanoTime() - inicio);

        assertThat(continua).isTrue();
        assertThat(transcurrido).isGreaterThanOrEqualTo(maximo.minusMillis(5));
        assertThat(transcurrido).isLessThan(maximo.plusSeconds(1));
    }

    @Test
    void conAleatorioRealElRetrasoNuncaSuperaElMaximo() {
        var interceptor = interceptor("PT0.05S", 0.0, RandomGenerator.getDefault());

        for (int i = 0; i < 500; i++) {
            assertThat(interceptor.calcularRetraso()).isBetween(Duration.ZERO, Duration.ofMillis(50));
        }
    }

    @Test
    void conTasaDeFalloUnoSiempreFalla() {
        var interceptor = interceptor("PT0S", 1.0, new AleatorioFijo(0.9999, false));

        assertThatThrownBy(() -> ejecutar(interceptor)).isInstanceOf(FalloLegadoSimuladoException.class);
    }

    @Test
    void conTasaDeFalloCeroNuncaFalla() throws Exception {
        var interceptor = interceptor("PT0S", 0.0, new AleatorioFijo(0.0, false));

        assertThat(ejecutar(interceptor)).isTrue();
    }

    @Test
    void falloSegunElSorteoFrenteALaTasa() throws Exception {
        assertThat(ejecutar(interceptor("PT0S", 0.5, new AleatorioFijo(0.5, false)))).isTrue();
        assertThatThrownBy(() -> ejecutar(interceptor("PT0S", 0.5, new AleatorioFijo(0.49, false))))
                .isInstanceOf(FalloLegadoSimuladoException.class);
    }
}
