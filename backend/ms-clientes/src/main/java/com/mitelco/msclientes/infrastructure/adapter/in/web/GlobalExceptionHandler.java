package com.mitelco.msclientes.infrastructure.adapter.in.web;

import com.mitelco.msclientes.domain.exception.ClienteNoEncontradoException;
import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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

/**
 * Traduce las excepciones a ProblemDetail con el catálogo de errores de la especificación.
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private final ProblemDetailFactory problemas;

    public GlobalExceptionHandler(ProblemDetailFactory problemas) {
        this.problemas = problemas;
    }

    @ExceptionHandler(ClienteNoEncontradoException.class)
    ProblemDetail clienteNoEncontrado(ClienteNoEncontradoException ex, HttpServletRequest request) {
        return problemas.crear(TipoError.CLIENTE_NO_ENCONTRADO, request.getRequestURI(), ex.clienteId());
    }

    @ExceptionHandler(Exception.class)
    ProblemDetail errorInesperado(Exception ex, HttpServletRequest request) {
        log.error("Error no controlado ruta={}", request.getRequestURI(), ex);
        return problemas.crear(TipoError.ERROR_INTERNO, request.getRequestURI());
    }

    /**
     * La validación de {@code @PathVariable} con {@code @Pattern} lanza esta excepción (spec §12.1, B5);
     * por defecto produciría un 400 genérico.
     */
    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(
            HandlerMethodValidationException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        var valorRechazado = ex.getParameterValidationResults().stream()
                .findFirst()
                .map(resultado -> resultado.getArgument())
                .orElse("");
        var ruta = ((ServletWebRequest) request).getRequest().getRequestURI();
        var problema = problemas.crear(TipoError.PARAMETRO_INVALIDO, ruta, valorRechazado);
        return handleExceptionInternal(ex, problema, headers, TipoError.PARAMETRO_INVALIDO.estado(), request);
    }

    /**
     * Los errores propios de Spring (405, 404 de ruta, etc.) no traen {@code instance}: se completa con la ruta.
     */
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception ex, Object body, HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {
        var respuesta = super.handleExceptionInternal(ex, body, headers, statusCode, request);
        if (respuesta != null && respuesta.getBody() instanceof ProblemDetail problema
                && problema.getInstance() == null && request instanceof ServletWebRequest servletRequest) {
            problema.setInstance(URI.create(servletRequest.getRequest().getRequestURI()));
        }
        return respuesta;
    }
}
