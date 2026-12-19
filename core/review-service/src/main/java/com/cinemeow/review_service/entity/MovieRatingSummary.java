package com.cinemeow.review_service.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Table(name = "movie_rating_summaries")
public class MovieRatingSummary {

    @Id
    @Column(name = "movie_id", length = 36)
    String movieId;

    @Builder.Default
    @Column(name = "average_rating", nullable = false, precision = 3, scale = 1)
    BigDecimal averageRating = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "total_reviews", nullable = false)
    int totalReviews = 0;

    @Builder.Default
    @Column(name = "verified_reviews_count", nullable = false)
    int verifiedReviewsCount = 0;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    LocalDateTime updatedAt;
}
