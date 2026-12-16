package com.mitelco.bffconsumo.domain.model;

/**
 * Datos del cliente que el portal puede mostrar. No incluye el email: el BFF no lo expone.
 */
public record ClienteResumen(String id, String nombre, String documento) {

    private static final String MASCARA = "****";
    private static final int DIGITOS_VISIBLES = 4;

    /** Documento enmascarado: {@code "****"} seguido de los últimos 4 caracteres. */
    public String documentoEnmascarado() {
        if (documento == null || documento.isBlank()) {
            return MASCARA;
        }
        var inicio = Math.max(0, documento.length() - DIGITOS_VISIBLES);
        return MASCARA + documento.substring(inicio);
    }
}
