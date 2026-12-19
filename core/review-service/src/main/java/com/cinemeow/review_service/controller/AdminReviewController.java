package com.cinemeow.review_service.controller;

import com.cinemeow.common.dto.response.BaseResponse;
import com.cinemeow.review_service.dto.request.ModerateReviewRequest;
import com.cinemeow.review_service.dto.response.AdminReviewStatsResponse;
import com.cinemeow.review_service.dto.response.PagedReviewResponse;
import com.cinemeow.review_service.dto.response.ReviewResponse;
import com.cinemeow.review_service.enums.ReviewStatus;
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
@RequestMapping("/admin/reviews")
@Tag(name = "Admin Review Moderation", description = "Admin APIs for moderating and managing movie reviews")
public class AdminReviewController {

    ReviewService reviewService;

    @Operation(summary = "Search and filter all reviews for Admin moderation")
    @GetMapping
    public BaseResponse<PagedReviewResponse<?>> searchReviews(
            @RequestParam(required = false) ReviewStatus status,
            @RequestParam(required = false) String movieId,
            @RequestParam(required = false) Boolean verifiedTicket,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) BigDecimal minRating,
            @RequestParam(required = false) BigDecimal maxRating,
            @RequestParam(defaultValue = "0") int pageNo,
            @RequestParam(defaultValue = "20") int pageSize
    ) {
        return BaseResponse.<PagedReviewResponse<?>>builder()
                .data(reviewService.searchAdminReviews(
                        status, movieId, verifiedTicket, keyword, minRating, maxRating, pageNo, pageSize))
                .build();
    }

    @Operation(summary = "Moderate a review (APPROVE, REJECT, HIDE, RESTORE)")
    @PatchMapping("/{reviewId}/moderate")
    public BaseResponse<ReviewResponse> moderateReview(
            @PathVariable String reviewId,
            @RequestHeader(value = "X-User-Id", required = false) String adminId,
            @Valid @RequestBody ModerateReviewRequest request
    ) {
        if ((request.getModeratedBy() == null || request.getModeratedBy().isBlank()) && adminId != null) {
            request.setModeratedBy(adminId);
        }
        return BaseResponse.<ReviewResponse>builder()
                .data(reviewService.moderateReview(reviewId, request))
                .build();
    }

    @Operation(summary = "Permanently delete a review")
    @DeleteMapping("/{reviewId}")
    public BaseResponse<Void> deleteReview(@PathVariable String reviewId) {
        reviewService.adminDeleteReview(reviewId);
        return BaseResponse.<Void>builder()
                .message("Deleted review successfully")
                .build();
    }

    @Operation(summary = "Get admin review moderation statistics")
    @GetMapping("/stats")
    public BaseResponse<AdminReviewStatsResponse> getStats() {
        return BaseResponse.<AdminReviewStatsResponse>builder()
                .data(reviewService.getAdminReviewStats())
                .build();
    }
}
