package com.mitelco.mslineas;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class MsLineasApplication {

    public static void main(String[] args) {
        SpringApplication.run(MsLineasApplication.class, args);
    }

}
