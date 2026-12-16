package com.mitelco.bffconsumo.infrastructure.adapter.in.web;

import org.springframework.http.HttpStatus;

/** Catálogo de errores de la API (spec §5). El slug forma el {@code type} y las claves de mensajes. */
public enum TipoError {

    PARAMETRO_INVALIDO(HttpStatus.BAD_REQUEST, "parametro-invalido"),
    CLIENTE_NO_ENCONTRADO(HttpStatus.NOT_FOUND, "cliente-no-encontrado"),
    SERVICIO_NO_DISPONIBLE(HttpStatus.SERVICE_UNAVAILABLE, "servicio-no-disponible"),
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
