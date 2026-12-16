package com.mitelco.mslineas.infrastructure.adapter.in.web;

import com.mitelco.mslineas.domain.model.Linea;
import com.mitelco.mslineas.domain.model.TipoLinea;

/** Representación JSON de una línea (contrato spec §5.2). */
public record LineaResponse(
        String numero,
        TipoLinea tipo,
        String plan,
        double datosUsadosGB,
        double datosTotalesGB,
        int minutosUsados) {

    public static LineaResponse desde(Linea linea) {
        return new LineaResponse(linea.numero(), linea.tipo(), linea.plan(),
                linea.datosUsadosGB(), linea.datosTotalesGB(), linea.minutosUsados());
    }
}
