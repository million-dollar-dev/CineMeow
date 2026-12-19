package com.cinemeow.review_service.client;

import com.cinemeow.common.dto.response.BaseResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
@RequiredArgsConstructor
@Slf4j
public class BookingVerificationClient {

    private final RestClient bookingRestClient;

    /**
     * Checks whether the user has a PAID booking for the specified movie.
     * Degrades safely to false if booking-service is unavailable or times out.
     */
    public boolean hasWatchedMovie(String userId, String movieId) {
        if (userId == null || userId.isBlank() || movieId == null || movieId.isBlank()) {
            return false;
        }
        try {
            BaseResponse<Boolean> response = bookingRestClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/bookings/internal/has-watched")
                            .queryParam("userId", userId)
                            .queryParam("movieId", movieId)
                            .build())
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});
            return response != null && Boolean.TRUE.equals(response.getData());
        } catch (Exception ex) {
            log.warn("Booking verification fallback to false (userId={}, movieId={}): {}",
                    userId, movieId, ex.getMessage());
            return false;
        }
    }
}
