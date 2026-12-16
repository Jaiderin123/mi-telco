package com.mitelco.bffconsumo.infrastructure.adapter.in.web;

import com.mitelco.bffconsumo.domain.model.ConsumoCliente;
import com.mitelco.bffconsumo.domain.model.LineaConsumo;
import com.mitelco.bffconsumo.domain.model.TipoLinea;
import java.util.List;

/** Respuesta JSON de {@code GET /bff/consumo/{clienteId}} (spec §5.3). */
public record ConsumoResponse(ClienteResponse cliente, boolean consumoDisponible, String mensaje,
        List<LineaResponse> lineas) {

    public record ClienteResponse(String id, String nombre, String documentoEnmascarado) {
    }

    public record LineaResponse(String numero, TipoLinea tipo, String plan, double datosUsadosGB,
            double datosTotalesGB, double porcentajeDatosUsados, int minutosUsados) {

        static LineaResponse desde(LineaConsumo linea) {
            return new LineaResponse(linea.numero(), linea.tipo(), linea.plan(), linea.datosUsadosGB(),
                    linea.datosTotalesGB(), linea.porcentajeDatosUsados(), linea.minutosUsados());
        }
    }

    /** {@code mensaje} solo se informa en el caso degradado; lo resuelve el controlador (presentación). */
    static ConsumoResponse desde(ConsumoCliente consumo, String mensaje) {
        var cliente = consumo.cliente();
        return new ConsumoResponse(
                new ClienteResponse(cliente.id(), cliente.nombre(), cliente.documentoEnmascarado()),
                consumo.consumoDisponible(),
                consumo.consumoDisponible() ? null : mensaje,
                consumo.lineas().stream().map(LineaResponse::desde).toList());
    }
}
