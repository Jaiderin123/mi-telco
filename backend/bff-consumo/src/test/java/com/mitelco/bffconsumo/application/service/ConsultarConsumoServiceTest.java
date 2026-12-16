package com.mitelco.bffconsumo.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.mitelco.bffconsumo.application.port.out.ClientesPort;
import com.mitelco.bffconsumo.application.port.out.LineasPort;
import com.mitelco.bffconsumo.application.port.out.ResultadoLineas;
import com.mitelco.bffconsumo.domain.exception.ClienteNoEncontradoException;
import com.mitelco.bffconsumo.domain.exception.ServicioNoDisponibleException;
import com.mitelco.bffconsumo.domain.model.ClienteResumen;
import com.mitelco.bffconsumo.domain.model.LineaConsumo;
import com.mitelco.bffconsumo.domain.model.TipoLinea;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.Test;

class ConsultarConsumoServiceTest {

    private static final ClienteResumen ANA = new ClienteResumen("1", "Ana Quispe", "45879632");
    private static final LineaConsumo LINEA = new LineaConsumo("987654321", TipoLinea.POSTPAGO, "Plan", 18.5, 40.0, 320);

    private final ClientesPort clienteExistente = id -> ANA;

    @Test
    void componeRespuestaCompletaCuandoHayLineas() {
        var servicio = new ConsultarConsumoService(clienteExistente,
                id -> new ResultadoLineas.Disponibles(List.of(LINEA)));

        var consumo = servicio.consultar("1");

        assertThat(consumo.consumoDisponible()).isTrue();
        assertThat(consumo.cliente()).isEqualTo(ANA);
        assertThat(consumo.lineas()).containsExactly(LINEA);
    }

    @Test
    void clienteSinLineasEsRespuestaCompletaVacia() {
        var servicio = new ConsultarConsumoService(clienteExistente, id -> new ResultadoLineas.Disponibles(List.of()));

        var consumo = servicio.consultar("3");

        assertThat(consumo.consumoDisponible()).isTrue();
        assertThat(consumo.lineas()).isEmpty();
    }

    @Test
    void degradaCuandoLasLineasNoEstanDisponibles() {
        var servicio = new ConsultarConsumoService(clienteExistente, id -> new ResultadoLineas.NoDisponibles("Timeout"));

        var consumo = servicio.consultar("1");

        assertThat(consumo.consumoDisponible()).isFalse();
        assertThat(consumo.lineas()).isEmpty();
        assertThat(consumo.cliente()).isEqualTo(ANA);
    }

    @Test
    void propagaClienteNoEncontradoSinConsultarLineas() {
        var lineasConsultadas = new AtomicBoolean();
        ClientesPort sinCliente = id -> {
            throw new ClienteNoEncontradoException(id);
        };
        LineasPort lineas = id -> {
            lineasConsultadas.set(true);
            return new ResultadoLineas.Disponibles(List.of());
        };

        var servicio = new ConsultarConsumoService(sinCliente, lineas);

        assertThatThrownBy(() -> servicio.consultar("99")).isInstanceOf(ClienteNoEncontradoException.class);
        assertThat(lineasConsultadas).isFalse();
    }

    @Test
    void propagaServicioNoDisponibleDeClientes() {
        ClientesPort caido = id -> {
            throw new ServicioNoDisponibleException("ms-clientes no disponible", null);
        };
        var servicio = new ConsultarConsumoService(caido, id -> new ResultadoLineas.Disponibles(List.of()));

        assertThatThrownBy(() -> servicio.consultar("1")).isInstanceOf(ServicioNoDisponibleException.class);
    }
}
