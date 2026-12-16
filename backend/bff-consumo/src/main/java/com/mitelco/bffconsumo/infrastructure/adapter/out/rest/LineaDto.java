package com.mitelco.bffconsumo.infrastructure.adapter.out.rest;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.mitelco.bffconsumo.domain.model.LineaConsumo;
import com.mitelco.bffconsumo.domain.model.TipoLinea;

/** Elemento de la respuesta de ms-lineas. */
@JsonIgnoreProperties(ignoreUnknown = true)
record LineaDto(String numero, TipoLinea tipo, String plan, double datosUsadosGB, double datosTotalesGB,
        int minutosUsados) {

    LineaConsumo toDomain() {
        return new LineaConsumo(numero, tipo, plan, datosUsadosGB, datosTotalesGB, minutosUsados);
    }
}
