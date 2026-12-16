package com.mitelco.bffconsumo.infrastructure.adapter.in.web;

import com.mitelco.bffconsumo.domain.exception.ClienteNoEncontradoException;
import com.mitelco.bffconsumo.domain.exception.ServicioNoDisponibleException;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** Traduce excepciones a {@link ProblemDetail} (RFC 9457) con el catálogo de errores de la spec. */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private final ProblemDetailFactory problemas;

    public GlobalExceptionHandler(ProblemDetailFactory problemas) {
        this.problemas = problemas;
    }

    @ExceptionHandler(ClienteNoEncontradoException.class)
    ResponseEntity<ProblemDetail> clienteNoEncontrado(ClienteNoEncontradoException ex, HttpServletRequest request) {
        return respuesta(problemas.crear(TipoError.CLIENTE_NO_ENCONTRADO, request.getRequestURI(), ex.clienteId()));
    }

    @ExceptionHandler(ServicioNoDisponibleException.class)
    ResponseEntity<ProblemDetail> servicioNoDisponible(ServicioNoDisponibleException ex, HttpServletRequest request) {
        return respuesta(problemas.crear(TipoError.SERVICIO_NO_DISPONIBLE, request.getRequestURI()));
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ProblemDetail> errorInterno(Exception ex, HttpServletRequest request) {
        log.error("Error no controlado en {}", request.getRequestURI(), ex);
        return respuesta(problemas.crear(TipoError.ERROR_INTERNO, request.getRequestURI()));
    }

    /** Trampa B5: {@code @Pattern} sobre {@code @PathVariable} lanza esta excepción, no ConstraintViolation. */
    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(HandlerMethodValidationException ex,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        var valorRechazado = ex.getParameterValidationResults().stream()
                .map(resultado -> resultado.getArgument())
                .findFirst()
                .orElse("");
        var ruta = ((ServletWebRequest) request).getRequest().getRequestURI();
        var problema = problemas.crear(TipoError.PARAMETRO_INVALIDO, ruta, valorRechazado);
        return handleExceptionInternal(ex, problema, headers, HttpStatusCode.valueOf(problema.getStatus()), request);
    }

    private static ResponseEntity<ProblemDetail> respuesta(ProblemDetail problema) {
        return ResponseEntity.status(problema.getStatus())
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(problema);
    }
}
