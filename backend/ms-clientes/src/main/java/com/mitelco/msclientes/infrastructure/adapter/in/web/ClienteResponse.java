package com.mitelco.msclientes.infrastructure.adapter.in.web;

import com.mitelco.msclientes.domain.model.Cliente;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Datos del cliente")
public record ClienteResponse(
        @Schema(example = "1") String id,
        @Schema(example = "Ana Quispe") String nombre,
        @Schema(description = "DNI de 8 dígitos", example = "45879632") String documento,
        @Schema(example = "ana.quispe@mitelco.dev") String email) {

    static ClienteResponse desde(Cliente cliente) {
        return new ClienteResponse(cliente.id(), cliente.nombre(), cliente.documento(), cliente.email());
    }
}
