package com.mitelco.mslineas.infrastructure.adapter.in.web;

import com.mitelco.mslineas.infrastructure.config.ErroresProperties;
import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.MessageSource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** Traduce las excepciones a {@link ProblemDetail} (RFC 9457) con textos de {@code messages.properties}. */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);
    private static final Locale IDIOMA = Locale.of("es");

    private final MessageSource mensajes;
    private final ErroresProperties errores;

    public GlobalExceptionHandler(MessageSource mensajes, ErroresProperties errores) {
        this.mensajes = mensajes;
        this.errores = errores;
    }

    /** Trampa B5: la validación de {@code @PathVariable} lanza esta excepción y no un 400 con detalle propio. */
    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(HandlerMethodValidationException ex,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        Object valorRechazado = ex.getParameterValidationResults().stream()
                .map(resultado -> resultado.getArgument())
                .findFirst()
                .orElse("");
        ProblemDetail problema = crear(TipoError.PARAMETRO_INVALIDO, rutaDe(request), valorRechazado);
        return handleExceptionInternal(ex, problema, headers, status, request);
    }

    @ExceptionHandler(Exception.class)
    ProblemDetail errorInterno(Exception ex, HttpServletRequest request) {
        log.error("Error no controlado ruta={}", request.getRequestURI(), ex);
        return crear(TipoError.ERROR_INTERNO, request.getRequestURI());
    }

    private ProblemDetail crear(TipoError tipo, String ruta, Object... argumentos) {
        ProblemDetail problema = ProblemDetail.forStatus(tipo.estado());
        problema.setType(URI.create(errores.baseUri() + tipo.slug()));
        problema.setTitle(mensajes.getMessage(tipo.claveTitulo(), null, IDIOMA));
        problema.setDetail(mensajes.getMessage(tipo.claveDetalle(), argumentos, IDIOMA));
        problema.setInstance(URI.create(ruta));
        return problema;
    }

    private static String rutaDe(WebRequest request) {
        return ((ServletWebRequest) request).getRequest().getRequestURI();
    }
}
