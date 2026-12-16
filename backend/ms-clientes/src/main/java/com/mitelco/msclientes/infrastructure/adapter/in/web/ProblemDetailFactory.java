package com.mitelco.msclientes.infrastructure.adapter.in.web;

import com.mitelco.msclientes.infrastructure.config.ErroresProperties;
import java.net.URI;
import org.springframework.context.MessageSource;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.http.ProblemDetail;
import org.springframework.stereotype.Component;

/**
 * Construye los ProblemDetail (RFC 9457) con textos de messages.properties y la URI base configurable.
 */
@Component
public class ProblemDetailFactory {

    private final MessageSource mensajes;
    private final ErroresProperties propiedades;

    public ProblemDetailFactory(MessageSource mensajes, ErroresProperties propiedades) {
        this.mensajes = mensajes;
        this.propiedades = propiedades;
    }

    public ProblemDetail crear(TipoError tipo, String ruta, Object... argumentos) {
        var locale = LocaleContextHolder.getLocale();
        var problema = ProblemDetail.forStatusAndDetail(tipo.estado(),
                mensajes.getMessage(tipo.claveDetalle(), argumentos, locale));
        problema.setType(propiedades.baseUri().resolve(tipo.slug()));
        problema.setTitle(mensajes.getMessage(tipo.claveTitulo(), null, locale));
        problema.setInstance(URI.create(ruta));
        return problema;
    }
}
