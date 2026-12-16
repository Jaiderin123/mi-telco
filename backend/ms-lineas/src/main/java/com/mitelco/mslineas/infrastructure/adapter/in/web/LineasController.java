package com.mitelco.mslineas.infrastructure.adapter.in.web;

import com.mitelco.mslineas.application.port.in.ListarLineasUseCase;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Pattern;
import java.util.List;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/clientes")
@Tag(name = "Líneas")
public class LineasController {

    static final String FORMATO_ID = "^[0-9]{1,10}$";

    private final ListarLineasUseCase listarLineas;

    public LineasController(ListarLineasUseCase listarLineas) {
        this.listarLineas = listarLineas;
    }

    @GetMapping("/{clienteId}/lineas")
    @Operation(summary = "Lista las líneas de un cliente con su consumo del ciclo",
            description = "Devuelve una lista vacía si el cliente no tiene líneas o no existe. "
                    + "Simula un sistema legado: puede tardar y fallar de forma aleatoria.")
    @ApiResponse(responseCode = "200", description = "Líneas del cliente (posiblemente vacía)")
    @ApiResponse(responseCode = "400", description = "El id del cliente no cumple el formato",
            content = @Content(mediaType = "application/problem+json",
                    schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "500", description = "Fallo del sistema legado o error inesperado",
            content = @Content(mediaType = "application/problem+json",
                    schema = @Schema(implementation = ProblemDetail.class)))
    public List<LineaResponse> listar(@PathVariable @Pattern(regexp = FORMATO_ID) String clienteId) {
        return listarLineas.listarPorCliente(clienteId).stream().map(LineaResponse::desde).toList();
    }
}
