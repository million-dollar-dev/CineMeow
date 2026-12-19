package com.cinemeow.review_service.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class MovieRatingSummaryResponse implements Serializable {
    String movieId;
    BigDecimal averageRating;
    int totalReviews;
    int verifiedReviewsCount;
    Map<Integer, Long> scoreDistribution;
    LocalDateTime updatedAt;
}
