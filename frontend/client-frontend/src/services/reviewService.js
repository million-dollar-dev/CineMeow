import { rootApi } from "./rootApi";

const CONTEXT_PATH = "review";

export const reviewApi = rootApi.injectEndpoints({
    endpoints: (builder) => ({
        getMovieReviews: builder.query({
            query: ({
                movieId,
                sortBy = "newest",
                verifiedOnly,
                minRating,
                userId,
                pageNo = 0,
                pageSize = 20,
            }) => {
                const params = new URLSearchParams();
                params.append("sortBy", sortBy);
                params.append("pageNo", pageNo);
                params.append("pageSize", pageSize);
                if (verifiedOnly !== undefined && verifiedOnly !== null) {
                    params.append("verifiedOnly", verifiedOnly);
                }
                if (minRating !== undefined && minRating !== null) {
                    params.append("minRating", minRating);
                }
                if (userId) {
                    params.append("userId", userId);
                }
                return {
                    url: `${CONTEXT_PATH}/reviews/movies/${movieId}?${params.toString()}`,
                    method: "GET",
                };
            },
            transformResponse: (response) => response?.data ?? response,
            providesTags: (result, error, arg) => [
                { type: "Review", id: `MOVIE_${arg.movieId}` },
            ],
        }),

        getMovieRatingSummary: builder.query({
            query: (movieId) => ({
                url: `${CONTEXT_PATH}/reviews/movies/${movieId}/summary`,
                method: "GET",
            }),
            transformResponse: (response) => response?.data ?? response,
            providesTags: (result, error, movieId) => [
                { type: "Review", id: `SUMMARY_${movieId}` },
            ],
        }),

        getCommunityHighlights: builder.query({
            query: ({ category = "all", keyword = "", pageNo = 0, pageSize = 20 } = {}) => {
                const params = new URLSearchParams();
                params.append("category", category);
                params.append("pageNo", pageNo);
                params.append("pageSize", pageSize);
                if (keyword) {
                    params.append("keyword", keyword);
                }
                return {
                    url: `${CONTEXT_PATH}/reviews/highlights?${params.toString()}`,
                    method: "GET",
                };
            },
            transformResponse: (response) => response?.data ?? response,
            providesTags: [{ type: "Review", id: "HIGHLIGHTS" }],
        }),

        createReview: builder.mutation({
            query: ({ userId, ...body }) => ({
                url: `${CONTEXT_PATH}/reviews`,
                method: "POST",
                headers: userId ? { "X-User-Id": userId } : {},
                body: { userId, ...body },
            }),
            transformResponse: (response) => response?.data ?? response,
            invalidatesTags: (result, error, arg) => [
                { type: "Review", id: `MOVIE_${arg.movieId}` },
                { type: "Review", id: `SUMMARY_${arg.movieId}` },
                { type: "Review", id: "HIGHLIGHTS" },
            ],
        }),

        updateReview: builder.mutation({
            query: ({ reviewId, movieId, userId, ...body }) => ({
                url: `${CONTEXT_PATH}/reviews/${reviewId}`,
                method: "PUT",
                headers: userId ? { "X-User-Id": userId } : {},
                body: { userId, ...body },
            }),
            transformResponse: (response) => response?.data ?? response,
            invalidatesTags: (result, error, arg) => [
                ...(arg.movieId
                    ? [
                          { type: "Review", id: `MOVIE_${arg.movieId}` },
                          { type: "Review", id: `SUMMARY_${arg.movieId}` },
                      ]
                    : []),
                { type: "Review", id: "HIGHLIGHTS" },
            ],
        }),

        deleteReview: builder.mutation({
            query: ({ reviewId, userId }) => ({
                url: `${CONTEXT_PATH}/reviews/${reviewId}?userId=${encodeURIComponent(userId || "")}`,
                method: "DELETE",
                headers: userId ? { "X-User-Id": userId } : {},
            }),
            invalidatesTags: (result, error, arg) => [
                ...(arg.movieId
                    ? [
                          { type: "Review", id: `MOVIE_${arg.movieId}` },
                          { type: "Review", id: `SUMMARY_${arg.movieId}` },
                      ]
                    : []),
                { type: "Review", id: "HIGHLIGHTS" },
            ],
        }),

        toggleLikeReview: builder.mutation({
            query: ({ reviewId, userId }) => ({
                url: `${CONTEXT_PATH}/reviews/${reviewId}/like?userId=${encodeURIComponent(userId || "")}`,
                method: "POST",
                headers: userId ? { "X-User-Id": userId } : {},
            }),
            transformResponse: (response) => response?.data ?? response,
            invalidatesTags: (result, error, arg) => [
                ...(arg.movieId ? [{ type: "Review", id: `MOVIE_${arg.movieId}` }] : []),
                { type: "Review", id: "HIGHLIGHTS" },
            ],
        }),
    }),
});

export const {
    useGetMovieReviewsQuery,
    useGetMovieRatingSummaryQuery,
    useGetCommunityHighlightsQuery,
    useCreateReviewMutation,
    useUpdateReviewMutation,
    useDeleteReviewMutation,
    useToggleLikeReviewMutation,
} = reviewApi;
