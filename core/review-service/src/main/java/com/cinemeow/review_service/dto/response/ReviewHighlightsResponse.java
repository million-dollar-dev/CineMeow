package com.cinemeow.review_service.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ReviewHighlightsResponse {
    CommunityStats stats;
    List<MovieHighlightItem> items;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @FieldDefaults(level = AccessLevel.PRIVATE)
    public static class CommunityStats {
        BigDecimal averageRating;
        long totalMovies;
        long totalApprovedReviews;
        long verifiedReviewers;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @FieldDefaults(level = AccessLevel.PRIVATE)
    public static class MovieHighlightItem {
        String movieId;
        String title;
        String subtitle;
        String posterPath;
        String backdropPath;
        List<String> genres;
        Integer duration;
        String releaseYear;
        String movieStatus;
        BigDecimal averageRating;
        int totalReviews;
        int verifiedReviewsCount;
        ReviewResponse featuredReview;
        List<ReviewResponse> recentReviews;
    }
}
