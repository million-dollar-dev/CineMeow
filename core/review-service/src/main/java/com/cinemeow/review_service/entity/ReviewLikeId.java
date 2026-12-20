package com.cinemeow.review_service.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.*;

import java.io.Serializable;

@Embeddable
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode
public class ReviewLikeId implements Serializable {

    @Column(name = "review_id", nullable = false, length = 36)
    private String reviewId;

    @Column(name = "user_id", nullable = false, length = 36)
    private String userId;
}
