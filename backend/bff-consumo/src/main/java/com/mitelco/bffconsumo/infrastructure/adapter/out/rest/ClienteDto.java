package com.mitelco.bffconsumo.infrastructure.adapter.out.rest;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.mitelco.bffconsumo.domain.model.ClienteResumen;

/** Respuesta de ms-clientes. Ignora campos que el BFF no usa (p. ej. el email). */
@JsonIgnoreProperties(ignoreUnknown = true)
record ClienteDto(String id, String nombre, String documento) {

    ClienteResumen toDomain() {
        return new ClienteResumen(id, nombre, documento);
    }
}
