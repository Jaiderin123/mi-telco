package com.mitelco.msclientes.infrastructure.adapter.in.web;

import org.springframework.http.HttpStatus;

/**
 * Catálogo de errores del servicio. El slug forma el {@code type} del ProblemDetail
 * (base URI configurable + slug) y las claves {@code error.<slug>.titulo|detalle} de messages.properties.
 */
public enum TipoError {

    PARAMETRO_INVALIDO(HttpStatus.BAD_REQUEST, "parametro-invalido"),
    CLIENTE_NO_ENCONTRADO(HttpStatus.NOT_FOUND, "cliente-no-encontrado"),
    ERROR_INTERNO(HttpStatus.INTERNAL_SERVER_ERROR, "error-interno");

    private final HttpStatus estado;
    private final String slug;

    TipoError(HttpStatus estado, String slug) {
        this.estado = estado;
        this.slug = slug;
    }

    public HttpStatus estado() {
        return estado;
    }

    public String slug() {
        return slug;
    }

    String claveTitulo() {
        return "error." + slug + ".titulo";
    }

    String claveDetalle() {
        return "error." + slug + ".detalle";
    }
}
