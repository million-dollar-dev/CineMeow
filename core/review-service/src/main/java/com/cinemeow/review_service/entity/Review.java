package com.cinemeow.review_service.entity;

import com.cinemeow.review_service.enums.ReviewStatus;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Table(
        name = "reviews",
        uniqueConstraints = @UniqueConstraint(name = "uq_reviews_user_movie", columnNames = {"user_id", "movie_id"})
)
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @Column(name = "movie_id", nullable = false, length = 36)
    String movieId;

    @Column(name = "user_id", nullable = false, length = 36)
    String userId;

    @Column(name = "reviewer_name", nullable = false, length = 150)
    String reviewerName;

    @Column(name = "reviewer_avatar", length = 500)
    String reviewerAvatar;

    @Column(name = "rating", nullable = false, precision = 3, scale = 1)
    BigDecimal rating;

    @Column(name = "title", length = 255)
    String title;

    @Column(name = "content", nullable = false, columnDefinition = "TEXT")
    String content;

    @Builder.Default
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "review_tags", joinColumns = @JoinColumn(name = "review_id"))
    @Column(name = "tag", nullable = false, length = 100)
    List<String> tags = new ArrayList<>();

    @Builder.Default
    @Column(name = "verified_ticket", nullable = false)
    boolean verifiedTicket = false;

    @Builder.Default
    @Column(name = "likes_count", nullable = false)
    int likesCount = 0;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    ReviewStatus status = ReviewStatus.PENDING;

    @Column(name = "moderation_note", length = 500)
    String moderationNote;

    @Column(name = "moderated_by", length = 36)
    String moderatedBy;

    @Column(name = "moderated_at")
    LocalDateTime moderatedAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    LocalDateTime updatedAt;
}
