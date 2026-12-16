package com.mitelco.msclientes.infrastructure.adapter.in.web;

import com.mitelco.msclientes.application.port.in.ObtenerClienteUseCase;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Pattern;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/clientes")
@Tag(name = "Clientes")
public class ClienteController {

    /** Formato válido de un id: entre 1 y 10 dígitos (spec §5). */
    static final String PATRON_ID = "^[0-9]{1,10}$";

    private final ObtenerClienteUseCase obtenerCliente;

    public ClienteController(ObtenerClienteUseCase obtenerCliente) {
        this.obtenerCliente = obtenerCliente;
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene un cliente por id")
    @ApiResponse(responseCode = "200", description = "Cliente encontrado")
    @ApiResponse(responseCode = "400", description = "El id no cumple el formato (parametro-invalido)",
            content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE,
                    schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "El cliente no existe (cliente-no-encontrado)",
            content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE,
                    schema = @Schema(implementation = ProblemDetail.class)))
    public ClienteResponse obtener(@PathVariable @Pattern(regexp = PATRON_ID) String id) {
        return ClienteResponse.desde(obtenerCliente.obtener(id));
    }
}
