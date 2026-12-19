package com.cinemeow.review_service.dto.response;

import com.cinemeow.review_service.enums.ReviewStatus;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ReviewResponse {
    String id;
    String movieId;
    String movieTitle;
    String moviePoster;
    String userId;
    String reviewerName;
    String reviewerAvatar;
    BigDecimal rating;
    String title;
    String content;
    List<String> tags;
    boolean verifiedTicket;
    int likesCount;
    boolean likedByCurrentUser;
    ReviewStatus status;
    String moderationNote;
    String moderatedBy;
    LocalDateTime moderatedAt;
    LocalDateTime createdAt;
    LocalDateTime updatedAt;
}
