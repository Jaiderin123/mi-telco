package com.mitelco.bffconsumo.infrastructure.adapter.out.rest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.mitelco.bffconsumo.application.port.out.ClientesPort;
import com.mitelco.bffconsumo.domain.exception.ClienteNoEncontradoException;
import com.mitelco.bffconsumo.domain.exception.ServicioNoDisponibleException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cloud.contract.stubrunner.spring.AutoConfigureStubRunner;
import org.springframework.cloud.contract.stubrunner.spring.StubRunnerProperties;
import org.springframework.test.context.TestPropertySource;

/**
 * Prueba de contrato del consumidor: el adaptador de ms-clientes se ejecuta contra los stubs que
 * publica el productor (generados desde sus contratos), no contra un servidor escrito a mano.
 * Si ms-clientes cambia el contrato, esta prueba falla antes de desplegar.
 */
@SpringBootTest
@AutoConfigureStubRunner(
        ids = "com.mitelco:ms-clientes:+:stubs:" + ClientesRestAdapterContractTest.PUERTO_STUB,
        stubsMode = StubRunnerProperties.StubsMode.LOCAL)
@TestPropertySource(properties = "app.servicios.ms-clientes-url=http://localhost:"
        + ClientesRestAdapterContractTest.PUERTO_STUB)
class ClientesRestAdapterContractTest {

    static final int PUERTO_STUB = 9101;

    @Autowired
    private ClientesPort clientesPort;

    @Test
    void obtieneAlClienteExistenteSegunElContrato() {
        var cliente = clientesPort.obtenerCliente("1");

        assertThat(cliente.id()).isEqualTo("1");
        assertThat(cliente.nombre()).isEqualTo("Ana Quispe");
        assertThat(cliente.documentoEnmascarado()).isEqualTo("****9632");
    }

    @Test
    void elClienteInexistenteSeTraduceAExcepcionDeDominio() {
        assertThatThrownBy(() -> clientesPort.obtenerCliente("99"))
                .isInstanceOfSatisfying(ClienteNoEncontradoException.class,
                        e -> assertThat(e.clienteId()).isEqualTo("99"));
    }

    @Test
    void unIdInvalidoRechazadoPorElProductorSeTrataComoServicioNoDisponible() {
        assertThatThrownBy(() -> clientesPort.obtenerCliente("abc"))
                .isInstanceOf(ServicioNoDisponibleException.class);
    }
}
