package com.cinemeow.review_service.repository;

import com.cinemeow.review_service.entity.MovieRatingSummary;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface MovieRatingSummaryRepository extends JpaRepository<MovieRatingSummary, String> {

    List<MovieRatingSummary> findByMovieIdIn(Collection<String> movieIds);
}
