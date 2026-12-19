package com.cinemeow.review_service.repository;

import com.cinemeow.review_service.entity.ReviewLike;
import com.cinemeow.review_service.entity.ReviewLikeId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.Set;

@Repository
public interface ReviewLikeRepository extends JpaRepository<ReviewLike, ReviewLikeId> {

    @Query("SELECT rl.id.reviewId FROM ReviewLike rl WHERE rl.id.userId = :userId AND rl.id.reviewId IN :reviewIds")
    Set<String> findLikedReviewIds(@Param("userId") String userId, @Param("reviewIds") Collection<String> reviewIds);
}
