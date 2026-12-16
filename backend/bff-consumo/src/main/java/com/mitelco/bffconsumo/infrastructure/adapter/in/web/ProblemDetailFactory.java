package com.mitelco.bffconsumo.infrastructure.adapter.in.web;

import com.mitelco.bffconsumo.infrastructure.config.ErroresProperties;
import java.net.URI;
import org.springframework.context.MessageSource;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.http.ProblemDetail;
import org.springframework.stereotype.Component;

/** Arma los {@link ProblemDetail} con textos de {@code messages.properties} y la URI base configurada. */
@Component
public class ProblemDetailFactory {

    private final MessageSource mensajes;
    private final ErroresProperties propiedades;

    public ProblemDetailFactory(MessageSource mensajes, ErroresProperties propiedades) {
        this.mensajes = mensajes;
        this.propiedades = propiedades;
    }

    public ProblemDetail crear(TipoError tipo, String rutaPeticion, Object... argumentos) {
        var locale = LocaleContextHolder.getLocale();
        var problema = ProblemDetail.forStatusAndDetail(tipo.estado(),
                mensajes.getMessage(tipo.claveDetalle(), argumentos, locale));
        problema.setType(URI.create(propiedades.baseUri() + tipo.slug()));
        problema.setTitle(mensajes.getMessage(tipo.claveTitulo(), null, locale));
        problema.setInstance(URI.create(rutaPeticion));
        return problema;
    }
}
