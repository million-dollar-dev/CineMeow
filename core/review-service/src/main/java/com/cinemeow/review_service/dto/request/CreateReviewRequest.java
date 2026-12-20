package com.cinemeow.review_service.dto.request;

import jakarta.validation.constraints.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class CreateReviewRequest {

    @NotBlank(message = "Movie ID is required")
    String movieId;

    String userId;

    @NotBlank(message = "Reviewer name is required")
    @Size(max = 150, message = "Reviewer name must not exceed 150 characters")
    String reviewerName;

    @Size(max = 500, message = "Avatar URL must not exceed 500 characters")
    String reviewerAvatar;

    @NotNull(message = "Rating is required")
    @DecimalMin(value = "1.0", message = "Rating must be at least 1.0")
    @DecimalMax(value = "10.0", message = "Rating must not exceed 10.0")
    BigDecimal rating;

    @Size(max = 255, message = "Title must not exceed 255 characters")
    String title;

    @NotBlank(message = "Review content is required")
    @Size(min = 10, max = 5000, message = "Review content must be between 10 and 5000 characters")
    String content;

    List<String> tags;
}
