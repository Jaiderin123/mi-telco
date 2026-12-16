package com.mitelco.mslineas.infrastructure.config;

import com.mitelco.mslineas.infrastructure.adapter.in.web.SimulacionLegadoInterceptor;
import java.util.random.RandomGenerator;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Registra la simulación del sistema legado solo sobre la API de clientes (no sobre actuator ni Swagger). */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    private static final String RUTAS_SIMULADAS = "/clientes/**";

    private final SimulacionLineasProperties propiedades;
    private final RandomGenerator aleatorio;

    public WebConfig(SimulacionLineasProperties propiedades, RandomGenerator aleatorio) {
        this.propiedades = propiedades;
        this.aleatorio = aleatorio;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registro) {
        registro.addInterceptor(new SimulacionLegadoInterceptor(propiedades, aleatorio))
                .addPathPatterns(RUTAS_SIMULADAS);
    }
}
