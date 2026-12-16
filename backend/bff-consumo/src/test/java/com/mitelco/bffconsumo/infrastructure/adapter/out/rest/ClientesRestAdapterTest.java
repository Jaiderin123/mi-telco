package com.mitelco.bffconsumo.infrastructure.adapter.out.rest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.mitelco.bffconsumo.domain.exception.ClienteNoEncontradoException;
import com.mitelco.bffconsumo.domain.exception.ServicioNoDisponibleException;
import com.mitelco.bffconsumo.infrastructure.config.RestClientConfig;
import com.mitelco.bffconsumo.infrastructure.config.ServiciosRemotosProperties;
import com.mitelco.bffconsumo.testsupport.ServidorFalso;
import java.net.URI;
import java.time.Duration;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;

class ClientesRestAdapterTest {

    private static ServidorFalso servidor;
    private static ClientesRestAdapter adaptador;

    @BeforeAll
    static void arrancar() {
        servidor = new ServidorFalso();
        var propiedades = new ServiciosRemotosProperties(URI.create(servidor.url()), URI.create(servidor.url()),
                Duration.ofMillis(500));
        var cliente = new RestClientConfig().clientesRestClient(RestClient.builder(), propiedades);
        adaptador = new ClientesRestAdapter(cliente);
    }

    @AfterAll
    static void detener() {
        servidor.close();
    }

    @BeforeEach
    void reiniciar() {
        servidor.reiniciar();
    }

    @Test
    void traduceLaRespuestaAlDominioSinElEmail() {
        servidor.responde(200, """
                {"id":"1","nombre":"Ana Quispe","documento":"45879632","email":"ana.quispe@mitelco.dev"}""");

        var cliente = adaptador.obtenerCliente("1");

        assertThat(cliente.id()).isEqualTo("1");
        assertThat(cliente.nombre()).isEqualTo("Ana Quispe");
        assertThat(cliente.documentoEnmascarado()).isEqualTo("****9632");
        assertThat(servidor.peticiones()).extracting(ServidorFalso.PeticionRecibida::ruta)
                .containsExactly("/clientes/1");
    }

    @Test
    void respuesta404SeTraduceAClienteNoEncontrado() {
        servidor.responde(404, "{}");

        assertThatThrownBy(() -> adaptador.obtenerCliente("99"))
                .isInstanceOfSatisfying(ClienteNoEncontradoException.class,
                        e -> assertThat(e.clienteId()).isEqualTo("99"));
    }

    @Test
    void respuesta5xxSeTraduceAServicioNoDisponible() {
        servidor.responde(500, "{}");

        assertThatThrownBy(() -> adaptador.obtenerCliente("1")).isInstanceOf(ServicioNoDisponibleException.class);
    }

    @Test
    void lentitudMayorAlTimeoutSeTraduceAServicioNoDisponible() {
        servidor.responde(200, "{}").conRetrasoMs(2000);

        var inicio = System.nanoTime();
        assertThatThrownBy(() -> adaptador.obtenerCliente("1")).isInstanceOf(ServicioNoDisponibleException.class);
        var transcurrido = Duration.ofNanos(System.nanoTime() - inicio);

        assertThat(transcurrido).isBetween(Duration.ofMillis(400), Duration.ofMillis(1500));
    }

    @Test
    void servicioCaidoSeTraduceAServicioNoDisponible() {
        var propiedades = new ServiciosRemotosProperties(URI.create("http://127.0.0.1:1"),
                URI.create("http://127.0.0.1:1"), Duration.ofMillis(500));
        var caido = new ClientesRestAdapter(new RestClientConfig().clientesRestClient(RestClient.builder(), propiedades));

        assertThatThrownBy(() -> caido.obtenerCliente("1")).isInstanceOf(ServicioNoDisponibleException.class);
    }
}
