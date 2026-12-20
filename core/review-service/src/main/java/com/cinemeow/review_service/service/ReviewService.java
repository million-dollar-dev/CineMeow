package com.cinemeow.review_service.service;

import com.cinemeow.review_service.dto.request.CreateReviewRequest;
import com.cinemeow.review_service.dto.request.ModerateReviewRequest;
import com.cinemeow.review_service.dto.request.UpdateReviewRequest;
import com.cinemeow.review_service.dto.response.*;
import com.cinemeow.review_service.enums.ReviewStatus;

import java.math.BigDecimal;

public interface ReviewService {

    ReviewResponse createReview(CreateReviewRequest request);

    ReviewResponse updateReview(String reviewId, String currentUserId, UpdateReviewRequest request);

    void deleteReview(String reviewId, String currentUserId);

    ToggleLikeResponse toggleLike(String reviewId, String currentUserId);

    PagedReviewResponse<?> getMovieReviews(
            String movieId,
            String sortBy,
            Boolean verifiedOnly,
            BigDecimal minRating,
            String currentUserId,
            int pageNo,
            int pageSize
    );

    MovieRatingSummaryResponse getMovieRatingSummary(String movieId);

    ReviewHighlightsResponse getCommunityHighlights(String category, String keyword, int pageNo, int pageSize);

    PagedReviewResponse<?> searchAdminReviews(
            ReviewStatus status,
            String movieId,
            Boolean verifiedTicket,
            String keyword,
            BigDecimal minRating,
            BigDecimal maxRating,
            int pageNo,
            int pageSize
    );

    ReviewResponse moderateReview(String reviewId, ModerateReviewRequest request);

    void adminDeleteReview(String reviewId);

    AdminReviewStatsResponse getAdminReviewStats();
}
