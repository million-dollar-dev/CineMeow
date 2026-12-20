package com.cinemeow.review_service.repository;

import com.cinemeow.review_service.entity.Review;
import com.cinemeow.review_service.enums.ReviewStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface ReviewRepository extends JpaRepository<Review, String>, JpaSpecificationExecutor<Review> {

    boolean existsByUserIdAndMovieId(String userId, String movieId);

    Optional<Review> findByUserIdAndMovieId(String userId, String movieId);

    List<Review> findByMovieIdAndStatus(String movieId, ReviewStatus status);

    List<Review> findByStatusOrderByCreatedAtDesc(ReviewStatus status);

    long countByStatus(ReviewStatus status);

    long countByVerifiedTicketTrue();

    long countByStatusAndVerifiedTicketTrue(ReviewStatus status);

    @Query("SELECT COALESCE(AVG(r.rating), 0) FROM Review r WHERE r.status = :status")
    Double findAverageRatingByStatus(@Param("status") ReviewStatus status);

    @Query("SELECT COUNT(DISTINCT r.movieId) FROM Review r WHERE r.status = :status")
    long countDistinctMovieIdByStatus(@Param("status") ReviewStatus status);

    @Query("SELECT r FROM Review r WHERE r.movieId IN :movieIds AND r.status = :status ORDER BY r.likesCount DESC, r.createdAt DESC")
    List<Review> findTopApprovedByMovieIds(@Param("movieIds") Collection<String> movieIds, @Param("status") ReviewStatus status);

    @Modifying
    @Query("UPDATE Review r SET r.likesCount = r.likesCount + 1 WHERE r.id = :reviewId")
    int incrementLikesCount(@Param("reviewId") String reviewId);

    @Modifying
    @Query("UPDATE Review r SET r.likesCount = CASE WHEN r.likesCount > 0 THEN r.likesCount - 1 ELSE 0 END WHERE r.id = :reviewId")
    int decrementLikesCount(@Param("reviewId") String reviewId);
}
