package com.cinemeow.review_service.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminReviewStatsResponse {
    long totalReviews;
    long pendingCount;
    long approvedCount;
    long rejectedCount;
    long hiddenCount;
    long verifiedCount;
    BigDecimal averageRating;
}
