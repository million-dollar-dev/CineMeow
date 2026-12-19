package com.cinemeow.review_service.service.impl;

import com.cinemeow.common.exception.AppException;
import com.cinemeow.common.exception.ErrorCode;
import com.cinemeow.movie_service.entity.Genre;
import com.cinemeow.movie_service.entity.Movie;
import com.cinemeow.movie_service.enums.Status;
import com.cinemeow.movie_service.repository.MovieRepository;
import com.cinemeow.review_service.client.BookingVerificationClient;
import com.cinemeow.review_service.dto.request.CreateReviewRequest;
import com.cinemeow.review_service.dto.request.ModerateReviewRequest;
import com.cinemeow.review_service.dto.request.UpdateReviewRequest;
import com.cinemeow.review_service.dto.response.*;
import com.cinemeow.review_service.entity.MovieRatingSummary;
import com.cinemeow.review_service.entity.Review;
import com.cinemeow.review_service.entity.ReviewLike;
import com.cinemeow.review_service.entity.ReviewLikeId;
import com.cinemeow.review_service.enums.ModerationAction;
import com.cinemeow.review_service.enums.ReviewStatus;
import com.cinemeow.review_service.mapper.ReviewMapper;
import com.cinemeow.review_service.repository.MovieRatingSummaryRepository;
import com.cinemeow.review_service.repository.ReviewLikeRepository;
import com.cinemeow.review_service.repository.ReviewRepository;
import com.cinemeow.review_service.service.ProfanityFilter;
import com.cinemeow.review_service.service.ReviewService;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReviewServiceImpl implements ReviewService {

    public static final String CACHE_MOVIE_RATING_SUMMARY = "movie_rating_summary";

    private final ReviewRepository reviewRepository;
    private final ReviewLikeRepository reviewLikeRepository;
    private final MovieRatingSummaryRepository movieRatingSummaryRepository;
    private final MovieRepository movieRepository;
    private final BookingVerificationClient bookingVerificationClient;
    private final ProfanityFilter profanityFilter;
    private final ReviewMapper reviewMapper;
    private final ObjectProvider<CacheManager> cacheManagerProvider;

    @Value("${app.review.auto-approve-clean:false}")
    private boolean autoApproveClean = false;

    void setAutoApproveClean(boolean autoApproveClean) {
        this.autoApproveClean = autoApproveClean;
    }

    @Override
    @Transactional
    public ReviewResponse createReview(CreateReviewRequest request) {
        if (request.getUserId() == null || request.getUserId().isBlank()) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }

        Movie movie = movieRepository.findById(request.getMovieId())
                .orElseThrow(() -> new AppException(ErrorCode.MOVIE_NOT_FOUND));

        if (reviewRepository.existsByUserIdAndMovieId(request.getUserId(), request.getMovieId())) {
            throw new AppException(ErrorCode.REVIEW_ALREADY_EXISTS);
        }

        boolean verifiedTicket = bookingVerificationClient.hasWatchedMovie(request.getUserId(), request.getMovieId());
        List<String> flaggedKeywords = profanityFilter.findFlaggedKeywords(request.getTitle(), request.getContent());

        boolean clean = flaggedKeywords.isEmpty();
        ReviewStatus initialStatus = (autoApproveClean && clean) ? ReviewStatus.APPROVED : ReviewStatus.PENDING;
        String autoNote = clean ? null : "Auto-flagged keywords: " + String.join(", ", flaggedKeywords);

        Review review = Review.builder()
                .movieId(request.getMovieId())
                .userId(request.getUserId().trim())
                .reviewerName(request.getReviewerName().trim())
                .reviewerAvatar(trimToNull(request.getReviewerAvatar()))
                .rating(normalizeRating(request.getRating()))
                .title(trimToNull(request.getTitle()))
                .content(request.getContent().trim())
                .tags(sanitizeTags(request.getTags()))
                .verifiedTicket(verifiedTicket)
                .likesCount(0)
                .status(initialStatus)
                .moderationNote(autoNote)
                .build();

        Review saved = reviewRepository.save(review);

        if (initialStatus == ReviewStatus.APPROVED) {
            recalculateSummaryAndEvict(saved.getMovieId());
        }

        return enrichSingleResponse(saved, movie, false);
    }

    @Override
    @Transactional
    public ReviewResponse updateReview(String reviewId, String currentUserId, UpdateReviewRequest request) {
        String effectiveUserId = resolveUserId(currentUserId, request.getUserId());
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new AppException(ErrorCode.REVIEW_NOT_EXISTED));

        if (!review.getUserId().equals(effectiveUserId)) {
            throw new AppException(ErrorCode.REVIEW_UNAUTHORIZED);
        }

        boolean wasApproved = review.getStatus() == ReviewStatus.APPROVED;
        List<String> flaggedKeywords = profanityFilter.findFlaggedKeywords(request.getTitle(), request.getContent());
        boolean clean = flaggedKeywords.isEmpty();

        review.setRating(normalizeRating(request.getRating()));
        review.setTitle(trimToNull(request.getTitle()));
        review.setContent(request.getContent().trim());
        review.setTags(sanitizeTags(request.getTags()));
        review.setStatus((autoApproveClean && clean) ? ReviewStatus.APPROVED : ReviewStatus.PENDING);
        review.setModerationNote(clean ? null : "Auto-flagged keywords on edit: " + String.join(", ", flaggedKeywords));
        review.setModeratedBy(null);
        review.setModeratedAt(null);

        Review saved = reviewRepository.save(review);

        if (wasApproved || saved.getStatus() == ReviewStatus.APPROVED) {
            recalculateSummaryAndEvict(saved.getMovieId());
        }

        Movie movie = movieRepository.findById(saved.getMovieId()).orElse(null);
        boolean liked = reviewLikeRepository.existsById(new ReviewLikeId(saved.getId(), effectiveUserId));
        return enrichSingleResponse(saved, movie, liked);
    }

    @Override
    @Transactional
    public void deleteReview(String reviewId, String currentUserId) {
        if (currentUserId == null || currentUserId.isBlank()) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new AppException(ErrorCode.REVIEW_NOT_EXISTED));

        if (!review.getUserId().equals(currentUserId)) {
            throw new AppException(ErrorCode.REVIEW_UNAUTHORIZED);
        }

        boolean wasApproved = review.getStatus() == ReviewStatus.APPROVED;
        String movieId = review.getMovieId();
        reviewRepository.delete(review);

        if (wasApproved) {
            recalculateSummaryAndEvict(movieId);
        }
    }

    @Override
    @Transactional
    public ToggleLikeResponse toggleLike(String reviewId, String currentUserId) {
        if (currentUserId == null || currentUserId.isBlank()) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new AppException(ErrorCode.REVIEW_NOT_EXISTED));

        ReviewLikeId likeId = new ReviewLikeId(reviewId, currentUserId);
        boolean alreadyLiked = reviewLikeRepository.existsById(likeId);

        int updatedLikes;
        boolean liked;
        if (alreadyLiked) {
            reviewLikeRepository.deleteById(likeId);
            reviewRepository.decrementLikesCount(reviewId);
            updatedLikes = Math.max(0, review.getLikesCount() - 1);
            liked = false;
        } else {
            reviewLikeRepository.save(ReviewLike.builder().id(likeId).build());
            reviewRepository.incrementLikesCount(reviewId);
            updatedLikes = review.getLikesCount() + 1;
            liked = true;
        }

        return ToggleLikeResponse.builder()
                .reviewId(reviewId)
                .liked(liked)
                .likesCount(updatedLikes)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PagedReviewResponse<?> getMovieReviews(
            String movieId,
            String sortBy,
            Boolean verifiedOnly,
            BigDecimal minRating,
            String currentUserId,
            int pageNo,
            int pageSize
    ) {
        Sort sort = resolveMovieReviewSort(sortBy);
        Pageable pageable = PageRequest.of(Math.max(0, pageNo), clampPageSize(pageSize), sort);

        Specification<Review> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("movieId"), movieId));
            predicates.add(cb.equal(root.get("status"), ReviewStatus.APPROVED));
            if (Boolean.TRUE.equals(verifiedOnly)) {
                predicates.add(cb.isTrue(root.get("verifiedTicket")));
            }
            if (minRating != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("rating"), minRating));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<Review> page = reviewRepository.findAll(spec, pageable);
        List<Review> reviews = page.getContent();

        Set<String> likedIds = resolveLikedIds(currentUserId, reviews);
        Movie movie = movieRepository.findById(movieId).orElse(null);

        List<ReviewResponse> items = reviews.stream()
                .map(r -> enrichSingleResponse(r, movie, likedIds.contains(r.getId())))
                .toList();

        return buildPagedResponse(items, page);
    }

    @Override
    @Cacheable(value = CACHE_MOVIE_RATING_SUMMARY, key = "#movieId")
    @Transactional(readOnly = true)
    public MovieRatingSummaryResponse getMovieRatingSummary(String movieId) {
        MovieRatingSummary summary = movieRatingSummaryRepository.findById(movieId)
                .orElseGet(() -> MovieRatingSummary.builder()
                        .movieId(movieId)
                        .averageRating(BigDecimal.ZERO.setScale(1, RoundingMode.HALF_UP))
                        .totalReviews(0)
                        .verifiedReviewsCount(0)
                        .build());

        List<Review> approvedReviews = reviewRepository.findByMovieIdAndStatus(movieId, ReviewStatus.APPROVED);
        Map<Integer, Long> distribution = new LinkedHashMap<>();
        for (int score = 10; score >= 1; score--) {
            distribution.put(score, 0L);
        }
        for (Review r : approvedReviews) {
            int bucket = Math.min(10, Math.max(1, r.getRating().setScale(0, RoundingMode.HALF_UP).intValue()));
            distribution.merge(bucket, 1L, Long::sum);
        }

        return MovieRatingSummaryResponse.builder()
                .movieId(movieId)
                .averageRating(summary.getAverageRating())
                .totalReviews(summary.getTotalReviews())
                .verifiedReviewsCount(summary.getVerifiedReviewsCount())
                .scoreDistribution(distribution)
                .updatedAt(summary.getUpdatedAt())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public ReviewHighlightsResponse getCommunityHighlights(String category, String keyword, int pageNo, int pageSize) {
        List<Movie> allMovies = movieRepository.findAll();
        Map<String, MovieRatingSummary> summaryByMovie = movieRatingSummaryRepository.findAll().stream()
                .collect(Collectors.toMap(MovieRatingSummary::getMovieId, Function.identity()));

        List<String> reviewedMovieIds = new ArrayList<>(summaryByMovie.keySet());
        Map<String, List<Review>> reviewsByMovie = reviewedMovieIds.isEmpty()
                ? Map.of()
                : reviewRepository.findTopApprovedByMovieIds(reviewedMovieIds, ReviewStatus.APPROVED)
                .stream()
                .collect(Collectors.groupingBy(Review::getMovieId, LinkedHashMap::new, Collectors.toList()));

        String normalizedCategory = category == null ? "all" : category.toLowerCase(Locale.ROOT).trim();
        String normalizedKeyword = keyword == null ? "" : keyword.toLowerCase(Locale.ROOT).trim();

        List<ReviewHighlightsResponse.MovieHighlightItem> items = allMovies.stream()
                .map(movie -> {
                    MovieRatingSummary summary = summaryByMovie.get(movie.getId());
                    List<Review> movieReviews = reviewsByMovie.getOrDefault(movie.getId(), List.of());
                    List<ReviewResponse> mappedReviews = movieReviews.stream()
                            .limit(3)
                            .map(r -> enrichSingleResponse(r, movie, false))
                            .toList();

                    ReviewResponse featured = mappedReviews.isEmpty() ? null : mappedReviews.getFirst();
                    List<ReviewResponse> recent = mappedReviews.size() > 1 ? mappedReviews.subList(1, mappedReviews.size()) : List.of();

                    return ReviewHighlightsResponse.MovieHighlightItem.builder()
                            .movieId(movie.getId())
                            .title(movie.getTitle())
                            .subtitle(movie.getSubtitle())
                            .posterPath(movie.getPosterPath())
                            .backdropPath(movie.getBackdropPath())
                            .genres(movie.getGenres() == null
                                    ? List.of()
                                    : movie.getGenres().stream().map(Genre::getName).toList())
                            .duration(movie.getDuration())
                            .releaseYear(movie.getReleaseDate() != null ? String.valueOf(movie.getReleaseDate().getYear()) : null)
                            .movieStatus(movie.getStatus() != null ? movie.getStatus().name() : null)
                            .averageRating(summary != null ? summary.getAverageRating() : BigDecimal.ZERO.setScale(1, RoundingMode.HALF_UP))
                            .totalReviews(summary != null ? summary.getTotalReviews() : 0)
                            .verifiedReviewsCount(summary != null ? summary.getVerifiedReviewsCount() : 0)
                            .featuredReview(featured)
                            .recentReviews(recent)
                            .build();
                })
                .filter(item -> matchesCategory(item, normalizedCategory))
                .filter(item -> matchesKeyword(item, normalizedKeyword))
                .sorted(Comparator
                        .comparingInt(ReviewHighlightsResponse.MovieHighlightItem::getTotalReviews).reversed()
                        .thenComparing(ReviewHighlightsResponse.MovieHighlightItem::getAverageRating, Comparator.reverseOrder()))
                .toList();

        int from = Math.min(Math.max(0, pageNo) * clampPageSize(pageSize), items.size());
        int to = Math.min(from + clampPageSize(pageSize), items.size());

        long approvedCount = reviewRepository.countByStatus(ReviewStatus.APPROVED);
        long moviesWithReviews = reviewRepository.countDistinctMovieIdByStatus(ReviewStatus.APPROVED);
        long verifiedCount = reviewRepository.countByStatusAndVerifiedTicketTrue(ReviewStatus.APPROVED);
        Double avg = reviewRepository.findAverageRatingByStatus(ReviewStatus.APPROVED);

        ReviewHighlightsResponse.CommunityStats stats = ReviewHighlightsResponse.CommunityStats.builder()
                .averageRating(BigDecimal.valueOf(avg != null ? avg : 0.0).setScale(1, RoundingMode.HALF_UP))
                .totalMovies(moviesWithReviews)
                .totalApprovedReviews(approvedCount)
                .verifiedReviewers(verifiedCount)
                .build();

        return ReviewHighlightsResponse.builder()
                .stats(stats)
                .items(items.subList(from, to))
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PagedReviewResponse<?> searchAdminReviews(
            ReviewStatus status,
            String movieId,
            Boolean verifiedTicket,
            String keyword,
            BigDecimal minRating,
            BigDecimal maxRating,
            int pageNo,
            int pageSize
    ) {
        Pageable pageable = PageRequest.of(
                Math.max(0, pageNo),
                clampPageSize(pageSize),
                Sort.by(Sort.Order.desc("createdAt"))
        );

        Specification<Review> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (movieId != null && !movieId.isBlank()) {
                predicates.add(cb.equal(root.get("movieId"), movieId.trim()));
            }
            if (verifiedTicket != null) {
                predicates.add(cb.equal(root.get("verifiedTicket"), verifiedTicket));
            }
            if (minRating != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("rating"), minRating));
            }
            if (maxRating != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("rating"), maxRating));
            }
            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("reviewerName")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("title"), "")), pattern),
                        cb.like(cb.lower(root.get("content")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<Review> page = reviewRepository.findAll(spec, pageable);
        List<Review> reviews = page.getContent();

        Set<String> movieIds = reviews.stream().map(Review::getMovieId).collect(Collectors.toSet());
        Map<String, Movie> movieMap = movieIds.isEmpty()
                ? Map.of()
                : movieRepository.findAllById(movieIds).stream()
                .collect(Collectors.toMap(Movie::getId, Function.identity()));

        List<ReviewResponse> items = reviews.stream()
                .map(r -> enrichSingleResponse(r, movieMap.get(r.getMovieId()), false))
                .toList();

        return buildPagedResponse(items, page);
    }

    @Override
    @Transactional
    public ReviewResponse moderateReview(String reviewId, ModerateReviewRequest request) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new AppException(ErrorCode.REVIEW_NOT_EXISTED));

        ReviewStatus currentStatus = review.getStatus();
        ReviewStatus targetStatus = resolveTargetStatus(currentStatus, request.getAction());

        review.setStatus(targetStatus);
        review.setModerationNote(trimToNull(request.getModerationNote()));
        review.setModeratedBy(trimToNull(request.getModeratedBy()));
        review.setModeratedAt(LocalDateTime.now());

        Review saved = reviewRepository.save(review);

        if (currentStatus == ReviewStatus.APPROVED || targetStatus == ReviewStatus.APPROVED) {
            recalculateSummaryAndEvict(saved.getMovieId());
        }

        Movie movie = movieRepository.findById(saved.getMovieId()).orElse(null);
        return enrichSingleResponse(saved, movie, false);
    }

    @Override
    @Transactional
    public void adminDeleteReview(String reviewId) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new AppException(ErrorCode.REVIEW_NOT_EXISTED));

        boolean wasApproved = review.getStatus() == ReviewStatus.APPROVED;
        String movieId = review.getMovieId();
        reviewRepository.delete(review);

        if (wasApproved) {
            recalculateSummaryAndEvict(movieId);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public AdminReviewStatsResponse getAdminReviewStats() {
        long total = reviewRepository.count();
        long pending = reviewRepository.countByStatus(ReviewStatus.PENDING);
        long approved = reviewRepository.countByStatus(ReviewStatus.APPROVED);
        long rejected = reviewRepository.countByStatus(ReviewStatus.REJECTED);
        long hidden = reviewRepository.countByStatus(ReviewStatus.HIDDEN);
        long verified = reviewRepository.countByVerifiedTicketTrue();
        Double avg = reviewRepository.findAverageRatingByStatus(ReviewStatus.APPROVED);

        return AdminReviewStatsResponse.builder()
                .totalReviews(total)
                .pendingCount(pending)
                .approvedCount(approved)
                .rejectedCount(rejected)
                .hiddenCount(hidden)
                .verifiedCount(verified)
                .averageRating(BigDecimal.valueOf(avg != null ? avg : 0.0).setScale(1, RoundingMode.HALF_UP))
                .build();
    }

    private ReviewStatus resolveTargetStatus(ReviewStatus currentStatus, ModerationAction action) {
        if (action == null) {
            throw new AppException(ErrorCode.REVIEW_INVALID_STATUS);
        }
        return switch (action) {
            case APPROVE -> {
                if (currentStatus != ReviewStatus.PENDING) {
                    throw new AppException(ErrorCode.REVIEW_INVALID_STATUS);
                }
                yield ReviewStatus.APPROVED;
            }
            case REJECT -> {
                if (currentStatus != ReviewStatus.PENDING) {
                    throw new AppException(ErrorCode.REVIEW_INVALID_STATUS);
                }
                yield ReviewStatus.REJECTED;
            }
            case HIDE -> {
                if (currentStatus != ReviewStatus.APPROVED) {
                    throw new AppException(ErrorCode.REVIEW_INVALID_STATUS);
                }
                yield ReviewStatus.HIDDEN;
            }
            case RESTORE -> {
                if (currentStatus != ReviewStatus.HIDDEN && currentStatus != ReviewStatus.REJECTED) {
                    throw new AppException(ErrorCode.REVIEW_INVALID_STATUS);
                }
                yield ReviewStatus.APPROVED;
            }
        };
    }

    private void recalculateSummaryAndEvict(String movieId) {
        List<Review> approvedReviews = reviewRepository.findByMovieIdAndStatus(movieId, ReviewStatus.APPROVED);
        int totalReviews = approvedReviews.size();
        int verifiedReviewsCount = (int) approvedReviews.stream().filter(Review::isVerifiedTicket).count();

        BigDecimal averageRating;
        if (totalReviews == 0) {
            averageRating = BigDecimal.ZERO.setScale(1, RoundingMode.HALF_UP);
        } else {
            BigDecimal sum = approvedReviews.stream()
                    .map(Review::getRating)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            averageRating = sum.divide(BigDecimal.valueOf(totalReviews), 1, RoundingMode.HALF_UP);
        }

        MovieRatingSummary summary = movieRatingSummaryRepository.findById(movieId)
                .orElseGet(() -> MovieRatingSummary.builder().movieId(movieId).build());
        summary.setAverageRating(averageRating);
        summary.setTotalReviews(totalReviews);
        summary.setVerifiedReviewsCount(verifiedReviewsCount);
        movieRatingSummaryRepository.save(summary);

        evictSummaryCache(movieId);
    }

    private void evictSummaryCache(String movieId) {
        cacheManagerProvider.ifAvailable(manager -> {
            Cache cache = manager.getCache(CACHE_MOVIE_RATING_SUMMARY);
            if (cache != null) {
                cache.evict(movieId);
            }
        });
    }

    private ReviewResponse enrichSingleResponse(Review review, Movie movie, boolean likedByCurrentUser) {
        ReviewResponse response = reviewMapper.toResponse(review);
        if (movie != null) {
            response.setMovieTitle(movie.getTitle());
            response.setMoviePoster(movie.getPosterPath());
        }
        response.setLikedByCurrentUser(likedByCurrentUser);
        return response;
    }

    private Set<String> resolveLikedIds(String currentUserId, List<Review> reviews) {
        if (currentUserId == null || currentUserId.isBlank() || reviews.isEmpty()) {
            return Set.of();
        }
        List<String> reviewIds = reviews.stream().map(Review::getId).toList();
        return reviewLikeRepository.findLikedReviewIds(currentUserId, reviewIds);
    }

    private Sort resolveMovieReviewSort(String sortBy) {
        if ("highest".equalsIgnoreCase(sortBy)) {
            return Sort.by(Sort.Order.desc("rating"), Sort.Order.desc("createdAt"));
        }
        if ("most_liked".equalsIgnoreCase(sortBy)) {
            return Sort.by(Sort.Order.desc("likesCount"), Sort.Order.desc("createdAt"));
        }
        return Sort.by(Sort.Order.desc("createdAt"));
    }

    private boolean matchesCategory(ReviewHighlightsResponse.MovieHighlightItem item, String category) {
        return switch (category) {
            case "now-playing" -> Status.NOW_PLAYING.name().equalsIgnoreCase(item.getMovieStatus());
            case "top-rated" -> item.getTotalReviews() > 0 && item.getAverageRating().compareTo(BigDecimal.valueOf(9.0)) >= 0;
            case "most-discussed" -> item.getTotalReviews() > 0;
            default -> item.getTotalReviews() > 0 || Status.NOW_PLAYING.name().equalsIgnoreCase(item.getMovieStatus());
        };
    }

    private boolean matchesKeyword(ReviewHighlightsResponse.MovieHighlightItem item, String keyword) {
        if (keyword.isEmpty()) {
            return true;
        }
        boolean titleMatch = item.getTitle() != null && item.getTitle().toLowerCase(Locale.ROOT).contains(keyword);
        boolean subtitleMatch = item.getSubtitle() != null && item.getSubtitle().toLowerCase(Locale.ROOT).contains(keyword);
        boolean genreMatch = item.getGenres() != null && item.getGenres().stream()
                .anyMatch(g -> g != null && g.toLowerCase(Locale.ROOT).contains(keyword));
        boolean contentMatch = item.getFeaturedReview() != null && item.getFeaturedReview().getContent() != null
                && item.getFeaturedReview().getContent().toLowerCase(Locale.ROOT).contains(keyword);
        return titleMatch || subtitleMatch || genreMatch || contentMatch;
    }

    private <T> PagedReviewResponse<List<T>> buildPagedResponse(List<T> content, Page<?> page) {
        return PagedReviewResponse.<List<T>>builder()
                .content(content)
                .pageNo(page.getNumber())
                .pageSize(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .last(page.isLast())
                .build();
    }

    private BigDecimal normalizeRating(BigDecimal rating) {
        return rating.setScale(1, RoundingMode.HALF_UP);
    }

    private List<String> sanitizeTags(List<String> tags) {
        if (tags == null || tags.isEmpty()) {
            return new ArrayList<>();
        }
        return tags.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .distinct()
                .limit(10)
                .collect(Collectors.toCollection(ArrayList::new));
    }

    private String resolveUserId(String headerUserId, String requestUserId) {
        String resolved = (headerUserId != null && !headerUserId.isBlank()) ? headerUserId : requestUserId;
        if (resolved == null || resolved.isBlank()) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
        return resolved.trim();
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private int clampPageSize(int pageSize) {
        return Math.min(50, Math.max(1, pageSize));
    }
}
