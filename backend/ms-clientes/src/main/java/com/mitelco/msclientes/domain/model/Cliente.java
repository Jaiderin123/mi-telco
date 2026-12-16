package com.mitelco.msclientes.domain.model;

/**
 * Titular del servicio. El documento es un DNI de 8 dígitos.
 */
public record Cliente(String id, String nombre, String documento, String email) {
}
