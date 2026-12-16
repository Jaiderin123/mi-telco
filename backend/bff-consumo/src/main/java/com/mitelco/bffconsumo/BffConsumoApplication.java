package com.mitelco.bffconsumo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class BffConsumoApplication {

    public static void main(String[] args) {
        SpringApplication.run(BffConsumoApplication.class, args);
    }

}
