package com.mitelco.bffconsumo.infrastructure.adapter.in.web;

import com.mitelco.bffconsumo.application.port.in.ConsultarConsumoUseCase;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Pattern;
import org.springframework.context.MessageSource;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Adaptador de entrada HTTP de la pantalla "Mi consumo". */
@RestController
@RequestMapping("/bff/consumo")
@Tag(name = "Consumo")
public class ConsumoController {

    static final String FORMATO_ID = "^[0-9]{1,10}$";
    static final String CLAVE_NO_DISPONIBLE = "consumo.no-disponible";

    private final ConsultarConsumoUseCase consultarConsumo;
    private final MessageSource mensajes;

    public ConsumoController(ConsultarConsumoUseCase consultarConsumo, MessageSource mensajes) {
        this.consultarConsumo = consultarConsumo;
        this.mensajes = mensajes;
    }

    @GetMapping("/{clienteId}")
    @Operation(summary = "Consumo del mes de un cliente",
            description = "Compone los datos del cliente y el consumo de sus líneas. Si el consumo no está "
                    + "disponible responde 200 degradado (consumoDisponible=false).")
    @ApiResponse(responseCode = "200", description = "Consumo (normal o degradado)")
    @ApiResponse(responseCode = "400", description = "Parámetro inválido",
            content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Cliente no encontrado",
            content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "503", description = "Servicio de clientes no disponible",
            content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "500", description = "Error interno",
            content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    ConsumoResponse consultar(@PathVariable @Pattern(regexp = FORMATO_ID) String clienteId) {
        var consumo = consultarConsumo.consultar(clienteId);
        var mensaje = mensajes.getMessage(CLAVE_NO_DISPONIBLE, null, LocaleContextHolder.getLocale());
        return ConsumoResponse.desde(consumo, mensaje);
    }
}
