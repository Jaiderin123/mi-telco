package com.mitelco.bffconsumo.testsupport;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/**
 * Base de las pruebas de integración: arranca la aplicación apuntando a servidores falsos de
 * ms-clientes y ms-lineas. Comparte contexto y servidores entre las clases hijas.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
public abstract class IntegracionBase {

    protected static final ServidorFalso CLIENTES = new ServidorFalso();
    protected static final ServidorFalso LINEAS = new ServidorFalso();

    protected static final String CLIENTE_ANA = """
            {"id":"1","nombre":"Ana Quispe","documento":"45879632","email":"ana.quispe@mitelco.dev"}""";
    protected static final String LINEAS_ANA = """
            [{"numero":"987654321","tipo":"POSTPAGO","plan":"Postpago Ilimitado 69.90",
            "datosUsadosGB":18.5,"datosTotalesGB":40.0,"minutosUsados":320}]""";

    @DynamicPropertySource
    static void urlsDeServiciosFalsos(DynamicPropertyRegistry registro) {
        registro.add("app.servicios.ms-clientes-url", CLIENTES::url);
        registro.add("app.servicios.ms-lineas-url", LINEAS::url);
    }
}
