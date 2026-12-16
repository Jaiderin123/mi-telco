package com.mitelco.bffconsumo.domain.model;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class ClienteResumenTest {

    @Test
    void enmascaraTodoExceptoLosUltimosCuatroDigitos() {
        assertThat(new ClienteResumen("1", "Ana Quispe", "45879632").documentoEnmascarado()).isEqualTo("****9632");
        assertThat(new ClienteResumen("4", "Carlos Rojas", "08765432").documentoEnmascarado()).isEqualTo("****5432");
    }

    @Test
    void toleraDocumentoCortoOAusente() {
        assertThat(new ClienteResumen("1", "Ana", "12").documentoEnmascarado()).isEqualTo("****12");
        assertThat(new ClienteResumen("1", "Ana", null).documentoEnmascarado()).isEqualTo("****");
    }
}
