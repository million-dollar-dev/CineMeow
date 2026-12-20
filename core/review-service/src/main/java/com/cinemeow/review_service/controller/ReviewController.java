package com.cinemeow.review_service.controller;

import com.cinemeow.common.dto.response.BaseResponse;
import com.cinemeow.review_service.dto.request.CreateReviewRequest;
import com.cinemeow.review_service.dto.request.UpdateReviewRequest;
import com.cinemeow.review_service.dto.response.*;
import com.cinemeow.review_service.service.ReviewService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequestMapping("/reviews")
@Tag(name = "Movie Reviews", description = "Public and Client APIs for movie reviews and ratings")
public class ReviewController {

    ReviewService reviewService;

    @Operation(summary = "Get approved reviews for a movie")
    @GetMapping("/movies/{movieId}")
    public BaseResponse<PagedReviewResponse<?>> getMovieReviews(
            @PathVariable String movieId,
            @RequestParam(defaultValue = "newest") String sortBy,
            @RequestParam(required = false) Boolean verifiedOnly,
            @RequestParam(required = false) BigDecimal minRating,
            @RequestHeader(value = "X-User-Id", required = false) String headerUserId,
            @RequestParam(required = false) String userId,
            @RequestParam(defaultValue = "0") int pageNo,
            @RequestParam(defaultValue = "10") int pageSize
    ) {
        String effectiveUserId = (headerUserId != null && !headerUserId.isBlank()) ? headerUserId : userId;
        return BaseResponse.<PagedReviewResponse<?>>builder()
                .data(reviewService.getMovieReviews(movieId, sortBy, verifiedOnly, minRating, effectiveUserId, pageNo, pageSize))
                .build();
    }

    @Operation(summary = "Get rating summary and distribution for a movie")
    @GetMapping("/movies/{movieId}/summary")
    public BaseResponse<MovieRatingSummaryResponse> getMovieRatingSummary(@PathVariable String movieId) {
        return BaseResponse.<MovieRatingSummaryResponse>builder()
                .data(reviewService.getMovieRatingSummary(movieId))
                .build();
    }

    @Operation(summary = "Get community review highlights and stats")
    @GetMapping("/highlights")
    public BaseResponse<ReviewHighlightsResponse> getCommunityHighlights(
            @RequestParam(defaultValue = "all") String category,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int pageNo,
            @RequestParam(defaultValue = "12") int pageSize
    ) {
        return BaseResponse.<ReviewHighlightsResponse>builder()
                .data(reviewService.getCommunityHighlights(category, keyword, pageNo, pageSize))
                .build();
    }

    @Operation(summary = "Create a movie review (1 user - 1 review per movie)")
    @PostMapping
    public BaseResponse<ReviewResponse> createReview(
            @RequestHeader(value = "X-User-Id", required = false) String headerUserId,
            @Valid @RequestBody CreateReviewRequest request
    ) {
        if ((request.getUserId() == null || request.getUserId().isBlank()) && headerUserId != null) {
            request.setUserId(headerUserId);
        }
        return BaseResponse.<ReviewResponse>builder()
                .data(reviewService.createReview(request))
                .build();
    }

    @Operation(summary = "Update own movie review")
    @PutMapping("/{reviewId}")
    public BaseResponse<ReviewResponse> updateReview(
            @PathVariable String reviewId,
            @RequestHeader(value = "X-User-Id", required = false) String headerUserId,
            @Valid @RequestBody UpdateReviewRequest request
    ) {
        return BaseResponse.<ReviewResponse>builder()
                .data(reviewService.updateReview(reviewId, headerUserId, request))
                .build();
    }

    @Operation(summary = "Delete own movie review")
    @DeleteMapping("/{reviewId}")
    public BaseResponse<Void> deleteReview(
            @PathVariable String reviewId,
            @RequestHeader(value = "X-User-Id", required = false) String headerUserId,
            @RequestParam(required = false) String userId
    ) {
        String effectiveUserId = (headerUserId != null && !headerUserId.isBlank()) ? headerUserId : userId;
        reviewService.deleteReview(reviewId, effectiveUserId);
        return BaseResponse.<Void>builder()
                .message("Deleted review successfully")
                .build();
    }

    @Operation(summary = "Toggle like/unlike on a review")
    @PostMapping("/{reviewId}/like")
    public BaseResponse<ToggleLikeResponse> toggleLike(
            @PathVariable String reviewId,
            @RequestHeader(value = "X-User-Id", required = false) String headerUserId,
            @RequestParam(required = false) String userId
    ) {
        String effectiveUserId = (headerUserId != null && !headerUserId.isBlank()) ? headerUserId : userId;
        return BaseResponse.<ToggleLikeResponse>builder()
                .data(reviewService.toggleLike(reviewId, effectiveUserId))
                .build();
    }
}
