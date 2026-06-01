package com.ecommerce.order.config;

import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import io.github.resilience4j.reactor.circuitbreaker.operator.CircuitBreakerOperator;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class WebClientConfig {

    @Value("${services.product.url}")
    private String productServiceUrl;

    @Value("${services.payment.url}")
    private String paymentServiceUrl;

    @Bean
    public WebClient productServiceClient(WebClient.Builder builder) {
        return builder.baseUrl(productServiceUrl)
                .defaultHeader("Content-Type", "application/json")
                .build();
    }

    @Bean
    public WebClient paymentServiceClient(WebClient.Builder builder) {
        return builder.baseUrl(paymentServiceUrl)
                .defaultHeader("Content-Type", "application/json")
                .build();
    }
}
