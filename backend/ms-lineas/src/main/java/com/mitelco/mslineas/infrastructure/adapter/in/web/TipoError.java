package com.mitelco.mslineas.infrastructure.adapter.in.web;

import org.springframework.http.HttpStatus;

/** Catálogo de errores de la API; el slug forma el {@code type} y las claves de mensajes. */
public enum TipoError {
    PARAMETRO_INVALIDO(HttpStatus.BAD_REQUEST, "parametro-invalido"),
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

    public String claveTitulo() {
        return "error." + slug + ".titulo";
    }

    public String claveDetalle() {
        return "error." + slug + ".detalle";
    }
}
