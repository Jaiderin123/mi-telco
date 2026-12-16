package com.mitelco.bffconsumo.infrastructure.adapter.out.rest;

import com.mitelco.bffconsumo.application.port.out.ClientesPort;
import com.mitelco.bffconsumo.domain.exception.ClienteNoEncontradoException;
import com.mitelco.bffconsumo.domain.exception.ServicioNoDisponibleException;
import com.mitelco.bffconsumo.domain.model.ClienteResumen;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Adaptador de salida hacia ms-clientes. Dependencia crítica: sin fallback, traduce el fallo
 * técnico a una excepción del dominio.
 */
public class ClientesRestAdapter implements ClientesPort {

    private static final Logger log = LoggerFactory.getLogger(ClientesRestAdapter.class);

    private final RestClient client;

    public ClientesRestAdapter(RestClient client) {
        this.client = client;
    }

    @Override
    public ClienteResumen obtenerCliente(String clienteId) {
        try {
            var dto = client.get()
                    .uri("/clientes/{id}", clienteId)
                    .retrieve()
                    .onStatus(estado -> estado.isSameCodeAs(HttpStatus.NOT_FOUND), (peticion, respuesta) -> {
                        throw new ClienteNoEncontradoException(clienteId);
                    })
                    .body(ClienteDto.class);
            if (dto == null) {
                throw new ServicioNoDisponibleException("ms-clientes devolvió un cuerpo vacío", null);
            }
            return dto.toDomain();
        }
        catch (RestClientException e) {
            log.warn("ms-clientes no disponible clienteId={} causa={}", clienteId, e.toString());
            throw new ServicioNoDisponibleException("ms-clientes no disponible", e);
        }
    }
}
