package com.mitelco.bffconsumo.infrastructure.config;

import java.net.URI;
import java.net.http.HttpClient;
import java.time.Duration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

/** Clientes HTTP hacia los microservicios, con timeout y propagación del id de correlación. */
@Configuration
public class RestClientConfig {

    @Bean
    public RestClient clientesRestClient(RestClient.Builder builder, ServiciosRemotosProperties props) {
        return crear(builder, props.msClientesUrl(), props.timeout());
    }

    @Bean
    public RestClient lineasRestClient(RestClient.Builder builder, ServiciosRemotosProperties props) {
        return crear(builder, props.msLineasUrl(), props.timeout());
    }

    private static RestClient crear(RestClient.Builder builder, URI baseUrl, Duration timeout) {
        var httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(timeout)
                .build();
        var factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(timeout);
        return builder.clone()
                .baseUrl(baseUrl.toString())
                .requestFactory(factory)
                .requestInterceptor(new CorrelacionRestClientInterceptor())
                .build();
    }
}
