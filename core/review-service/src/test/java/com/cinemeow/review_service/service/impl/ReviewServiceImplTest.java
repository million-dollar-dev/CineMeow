package com.cinemeow.review_service.service.impl;

import com.cinemeow.common.exception.AppException;
import com.cinemeow.common.exception.ErrorCode;
import com.cinemeow.common.service.TxService;
import com.cinemeow.movie_service.entity.Movie;
import com.cinemeow.movie_service.enums.MovieRating;
import com.cinemeow.movie_service.enums.Status;
import com.cinemeow.movie_service.repository.MovieRepository;
import com.cinemeow.review_service.client.BookingVerificationClient;
import com.cinemeow.review_service.dto.request.CreateReviewRequest;
import com.cinemeow.review_service.dto.request.ModerateReviewRequest;
import com.cinemeow.review_service.dto.request.UpdateReviewRequest;
import com.cinemeow.review_service.dto.response.ReviewResponse;
import com.cinemeow.review_service.dto.response.ToggleLikeResponse;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.function.Consumer;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReviewServiceImplTest {

    @Mock
    private ReviewRepository reviewRepository;

    @Mock
    private ReviewLikeRepository reviewLikeRepository;

    @Mock
    private MovieRatingSummaryRepository movieRatingSummaryRepository;

    @Mock
    private MovieRepository movieRepository;

    @Mock
    private BookingVerificationClient bookingVerificationClient;

    @Mock
    private ObjectProvider<CacheManager> cacheManagerProvider;

    @Mock
    private CacheManager cacheManager;

    @Mock
    private Cache cache;

    private ReviewServiceImpl reviewService;

    private Movie sampleMovie;

    @BeforeEach
    void setUp() {
        ReviewMapper reviewMapper = Mappers.getMapper(ReviewMapper.class);
        ProfanityFilter profanityFilter = new ProfanityFilter();
        reviewService = new ReviewServiceImpl(
                reviewRepository,
                reviewLikeRepository,
                movieRatingSummaryRepository,
                movieRepository,
                bookingVerificationClient,
                profanityFilter,
                reviewMapper,
                cacheManagerProvider,
                new TxService()
        );

        sampleMovie = Movie.builder()
                .id("mov-1")
                .title("Dune: Part Two")
                .posterPath("https://img/dune.jpg")
                .rating(MovieRating.T13)
                .status(Status.NOW_PLAYING)
                .releaseDate(LocalDate.of(2024, 3, 1))
                .build();
    }

    @Test
    void createReview_shouldSucceedAndVerifyTicket_whenFirstReviewForMovie() {
        CreateReviewRequest request = CreateReviewRequest.builder()
                .movieId("mov-1")
                .userId("user-1")
                .reviewerName("Nguyen Tuan")
                .rating(BigDecimal.valueOf(9.5))
                .title("Tuyệt tác IMAX")
                .content("Âm thanh và hình ảnh cực kỳ mãn nhãn tại rạp.")
                .tags(List.of("Đáng tiền vé", "Đáng tiền vé", "Kỹ xảo mãn nhãn"))
                .build();

        when(movieRepository.findById("mov-1")).thenReturn(Optional.of(sampleMovie));
        when(reviewRepository.existsByUserIdAndMovieId("user-1", "mov-1")).thenReturn(false);
        when(bookingVerificationClient.hasWatchedMovie("user-1", "mov-1")).thenReturn(true);
        when(reviewRepository.save(any(Review.class))).thenAnswer(inv -> {
            Review r = inv.getArgument(0);
            r.setId("rev-1");
            return r;
        });

        ReviewResponse response = reviewService.createReview(request);

        assertEquals("rev-1", response.getId());
        assertEquals(ReviewStatus.PENDING, response.getStatus());
        assertTrue(response.isVerifiedTicket());
        assertEquals(2, response.getTags().size());
        assertEquals("Dune: Part Two", response.getMovieTitle());
        verify(movieRatingSummaryRepository, never()).save(any());
    }

    @Test
    void createReview_shouldThrowAlreadyExists_whenDuplicateUserMovie() {
        CreateReviewRequest request = CreateReviewRequest.builder()
                .movieId("mov-1")
                .userId("user-1")
                .reviewerName("Nguyen Tuan")
                .rating(BigDecimal.valueOf(8.0))
                .content("Nội dung đánh giá hợp lệ dài hơn 10 ký tự.")
                .build();

        when(movieRepository.findById("mov-1")).thenReturn(Optional.of(sampleMovie));
        when(reviewRepository.existsByUserIdAndMovieId("user-1", "mov-1")).thenReturn(true);

        AppException ex = assertThrows(AppException.class, () -> reviewService.createReview(request));
        assertEquals(ErrorCode.REVIEW_ALREADY_EXISTS, ex.getErrorCode());
    }

    @Test
    void createReview_shouldFlagProfanityNote_evenWithAutoApproveEnabled() {
        reviewService.setAutoApproveClean(true);
        CreateReviewRequest request = CreateReviewRequest.builder()
                .movieId("mov-1")
                .userId("user-1")
                .reviewerName("Spam User")
                .rating(BigDecimal.valueOf(2.0))
                .content("Trang web này lừa đảo cá độ rồi mọi người ơi!")
                .build();

        when(movieRepository.findById("mov-1")).thenReturn(Optional.of(sampleMovie));
        when(reviewRepository.existsByUserIdAndMovieId("user-1", "mov-1")).thenReturn(false);
        when(bookingVerificationClient.hasWatchedMovie("user-1", "mov-1")).thenReturn(false);
        when(reviewRepository.save(any(Review.class))).thenAnswer(inv -> inv.getArgument(0));

        ReviewResponse response = reviewService.createReview(request);

        assertEquals(ReviewStatus.PENDING, response.getStatus());
        assertNotNull(response.getModerationNote());
        assertTrue(response.getModerationNote().contains("lừa đảo"));
    }

    @Test
    void updateReview_shouldThrowUnauthorized_whenUserIsNotOwner() {
        Review existing = Review.builder()
                .id("rev-1")
                .movieId("mov-1")
                .userId("owner-1")
                .status(ReviewStatus.APPROVED)
                .build();

        UpdateReviewRequest request = UpdateReviewRequest.builder()
                .rating(BigDecimal.valueOf(7.0))
                .content("Cập nhật lại nội dung đánh giá.")
                .build();

        when(reviewRepository.findById("rev-1")).thenReturn(Optional.of(existing));

        AppException ex = assertThrows(AppException.class,
                () -> reviewService.updateReview("rev-1", "other-user", request));
        assertEquals(ErrorCode.REVIEW_UNAUTHORIZED, ex.getErrorCode());
    }

    @Test
    void moderateReview_shouldApproveAndRecalculateAverageAndEvictCache() {
        Review pending = Review.builder()
                .id("rev-1")
                .movieId("mov-1")
                .userId("user-1")
                .rating(BigDecimal.valueOf(9.0))
                .verifiedTicket(true)
                .status(ReviewStatus.PENDING)
                .build();

        Review anotherApproved = Review.builder()
                .id("rev-2")
                .movieId("mov-1")
                .userId("user-2")
                .rating(BigDecimal.valueOf(8.0))
                .verifiedTicket(false)
                .status(ReviewStatus.APPROVED)
                .build();

        when(reviewRepository.findById("rev-1")).thenReturn(Optional.of(pending));
        when(reviewRepository.save(any(Review.class))).thenAnswer(inv -> inv.getArgument(0));
        when(reviewRepository.findByMovieIdAndStatus("mov-1", ReviewStatus.APPROVED))
                .thenReturn(List.of(pending, anotherApproved));
        when(movieRatingSummaryRepository.findById("mov-1")).thenReturn(Optional.empty());
        when(movieRepository.findById("mov-1")).thenReturn(Optional.of(sampleMovie));

        doAnswer(inv -> {
            @SuppressWarnings("unchecked")
            Consumer<CacheManager> consumer = inv.getArgument(0);
            when(cacheManager.getCache(ReviewServiceImpl.CACHE_MOVIE_RATING_SUMMARY)).thenReturn(cache);
            consumer.accept(cacheManager);
            return null;
        }).when(cacheManagerProvider).ifAvailable(any());

        ModerateReviewRequest request = ModerateReviewRequest.builder()
                .action(ModerationAction.APPROVE)
                .moderationNote("Hợp lệ")
                .moderatedBy("admin-1")
                .build();

        ReviewResponse response = reviewService.moderateReview("rev-1", request);

        assertEquals(ReviewStatus.APPROVED, response.getStatus());
        ArgumentCaptor<MovieRatingSummary> summaryCaptor = ArgumentCaptor.forClass(MovieRatingSummary.class);
        verify(movieRatingSummaryRepository).save(summaryCaptor.capture());

        MovieRatingSummary savedSummary = summaryCaptor.getValue();
        assertEquals(new BigDecimal("8.5"), savedSummary.getAverageRating());
        assertEquals(2, savedSummary.getTotalReviews());
        assertEquals(1, savedSummary.getVerifiedReviewsCount());
        verify(cache).evict("mov-1");
    }

    @Test
    void moderateReview_shouldRejectInvalidTransition() {
        Review pending = Review.builder()
                .id("rev-1")
                .movieId("mov-1")
                .status(ReviewStatus.PENDING)
                .build();

        when(reviewRepository.findById("rev-1")).thenReturn(Optional.of(pending));

        ModerateReviewRequest request = ModerateReviewRequest.builder()
                .action(ModerationAction.HIDE)
                .build();

        AppException ex = assertThrows(AppException.class,
                () -> reviewService.moderateReview("rev-1", request));
        assertEquals(ErrorCode.REVIEW_INVALID_STATUS, ex.getErrorCode());
    }

    @Test
    void toggleLike_shouldLikeAndThenUnlikeIdempotently() {
        Review review = Review.builder()
                .id("rev-1")
                .movieId("mov-1")
                .likesCount(4)
                .build();

        when(reviewRepository.findById("rev-1")).thenReturn(Optional.of(review));
        ReviewLikeId likeId = new ReviewLikeId("rev-1", "user-1");

        when(reviewLikeRepository.existsById(likeId)).thenReturn(false);
        ToggleLikeResponse likedRes = reviewService.toggleLike("rev-1", "user-1");
        assertTrue(likedRes.isLiked());
        assertEquals(5, likedRes.getLikesCount());
        verify(reviewLikeRepository).save(any(ReviewLike.class));
        verify(reviewRepository).incrementLikesCount("rev-1");

        review.setLikesCount(5);
        when(reviewLikeRepository.existsById(likeId)).thenReturn(true);
        ToggleLikeResponse unlikedRes = reviewService.toggleLike("rev-1", "user-1");
        assertFalse(unlikedRes.isLiked());
        assertEquals(4, unlikedRes.getLikesCount());
        verify(reviewLikeRepository).deleteById(likeId);
        verify(reviewRepository).decrementLikesCount("rev-1");
    }
}
