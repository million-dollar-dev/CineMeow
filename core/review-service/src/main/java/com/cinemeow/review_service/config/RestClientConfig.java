package com.cinemeow.review_service.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

@Configuration
public class RestClientConfig {

    @Bean
    public RestClient bookingRestClient(
            @Value("${app.services.booking-service:http://localhost:8085/booking}") String bookingServiceUrl
    ) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(1500);
        requestFactory.setReadTimeout(1500);

        return RestClient.builder()
                .baseUrl(bookingServiceUrl)
                .requestFactory(requestFactory)
                .build();
    }
}
