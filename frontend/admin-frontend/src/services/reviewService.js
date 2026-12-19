import { rootApi } from "./rootApi";

const CONTEXT_PATH = "review";

export const adminReviewApi = rootApi.injectEndpoints({
    endpoints: (builder) => ({
        searchAdminReviews: builder.query({
            query: ({
                status,
                movieId,
                verifiedTicket,
                keyword,
                minRating,
                maxRating,
                pageNo = 0,
                pageSize = 20,
            } = {}) => {
                const params = new URLSearchParams();
                params.append("pageNo", pageNo);
                params.append("pageSize", pageSize);
                if (status && status !== "ALL") params.append("status", status);
                if (movieId) params.append("movieId", movieId);
                if (verifiedTicket !== undefined && verifiedTicket !== null && verifiedTicket !== "ALL") {
                    params.append("verifiedTicket", verifiedTicket);
                }
                if (keyword) params.append("keyword", keyword);
                if (minRating !== undefined && minRating !== null && minRating !== "") {
                    params.append("minRating", minRating);
                }
                if (maxRating !== undefined && maxRating !== null && maxRating !== "") {
                    params.append("maxRating", maxRating);
                }
                return {
                    url: `${CONTEXT_PATH}/admin/reviews?${params.toString()}`,
                    method: "GET",
                };
            },
            transformResponse: (response) => response?.data ?? response,
            providesTags: [{ type: "Review", id: "ADMIN_LIST" }],
        }),

        getAdminReviewStats: builder.query({
            query: () => ({
                url: `${CONTEXT_PATH}/admin/reviews/stats`,
                method: "GET",
            }),
            transformResponse: (response) => response?.data ?? response,
            providesTags: [{ type: "Review", id: "ADMIN_STATS" }],
        }),

        moderateReview: builder.mutation({
            query: ({ reviewId, action, moderationNote, moderatedBy }) => ({
                url: `${CONTEXT_PATH}/admin/reviews/${reviewId}/moderate`,
                method: "PATCH",
                headers: moderatedBy ? { "X-User-Id": moderatedBy } : {},
                body: { action, moderationNote, moderatedBy },
            }),
            transformResponse: (response) => response?.data ?? response,
            invalidatesTags: [
                { type: "Review", id: "ADMIN_LIST" },
                { type: "Review", id: "ADMIN_STATS" },
            ],
        }),

        adminDeleteReview: builder.mutation({
            query: (reviewId) => ({
                url: `${CONTEXT_PATH}/admin/reviews/${reviewId}`,
                method: "DELETE",
            }),
            invalidatesTags: [
                { type: "Review", id: "ADMIN_LIST" },
                { type: "Review", id: "ADMIN_STATS" },
            ],
        }),
    }),
});

export const {
    useSearchAdminReviewsQuery,
    useGetAdminReviewStatsQuery,
    useModerateReviewMutation,
    useAdminDeleteReviewMutation,
} = adminReviewApi;
