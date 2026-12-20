import React, { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import ReviewItem from "./ReviewItem.jsx";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faStar,
    faCheckCircle,
    faPaperPlane,
    faChevronDown,
    faTicketAlt,
    faComments,
} from "@fortawesome/free-solid-svg-icons";
import {
    useGetMovieReviewsQuery,
    useGetMovieRatingSummaryQuery,
    useCreateReviewMutation,
    useUpdateReviewMutation,
    useDeleteReviewMutation,
    useToggleLikeReviewMutation,
} from "../../services/reviewService.js";

const PRESET_TAGS = [
    "Đáng tiền vé",
    "Kỹ xảo mãn nhãn",
    "Kịch tính gay cấn",
    "Cảm động rơi nước mắt",
    "Diễn xuất đỉnh cao",
    "Nhạc phim xuất sắc",
    "Plot twist bất ngờ",
];

const RATING_SCORE_LABELS = {
    10: "10/10 - Tuyệt phẩm điện ảnh",
    9: "9/10 - Rất hay, rất đáng xem",
    8: "8/10 - Đáng tiền vé, giải trí tốt",
    7: "7/10 - Khá ổn, xem được",
    6: "6/10 - Mức độ trung bình",
    5: "5/10 - Xem tạm, còn thiếu sót",
    4: "4/10 - Dưới kỳ vọng",
    3: "3/10 - Khá thất vọng",
    2: "2/10 - Rất tệ",
    1: "1/10 - Không nên xem",
};

const ReviewList = ({
    movieId,
    movieTitle = "Bộ phim",
    overallRating = 0,
    totalReviewsCount = 0,
}) => {
    const currentUser = useSelector((state) => state.user);
    const [visibleCount, setVisibleCount] = useState(5);
    const [activeFilter, setActiveFilter] = useState("all");

    // Form states
    const [editingReviewId, setEditingReviewId] = useState(null);
    const [userRating, setUserRating] = useState(10);
    const [hoverRating, setHoverRating] = useState(0);
    const [reviewTitle, setReviewTitle] = useState("");
    const [commentText, setCommentText] = useState("");
    const [reviewerName, setReviewerName] = useState("");
    const [selectedTags, setSelectedTags] = useState(["Đáng tiền vé", "Kỹ xảo mãn nhãn"]);
    const [submitBanner, setSubmitBanner] = useState(null);

    const queryParams = useMemo(() => {
        const base = {
            movieId,
            sortBy: "newest",
            userId: currentUser?.userId || undefined,
            pageNo: 0,
            pageSize: 50,
        };
        if (activeFilter === "verified") {
            base.verifiedOnly = true;
        } else if (activeFilter === "top") {
            base.minRating = 9;
        } else if (activeFilter === "likes") {
            base.sortBy = "most_liked";
        }
        return base;
    }, [movieId, activeFilter, currentUser?.userId]);

    const { data: reviewsPage, isLoading: isReviewsLoading } = useGetMovieReviewsQuery(queryParams, {
        skip: !movieId,
    });

    const { data: summaryData } = useGetMovieRatingSummaryQuery(movieId, {
        skip: !movieId,
    });

    const [createReview, { isLoading: isCreating }] = useCreateReviewMutation();
    const [updateReview, { isLoading: isUpdating }] = useUpdateReviewMutation();
    const [deleteReview] = useDeleteReviewMutation();
    const [toggleLikeReview, { isLoading: isLiking }] = useToggleLikeReviewMutation();

    const reviews = reviewsPage?.content || [];
    const totalApproved = summaryData?.totalReviews ?? reviewsPage?.totalElements ?? totalReviewsCount ?? 0;
    const displayScore =
        summaryData?.totalReviews > 0
            ? Number(summaryData.averageRating).toFixed(1)
            : overallRating
            ? Number(overallRating).toFixed(1)
            : "0.0";

    const distributionRows = useMemo(() => {
        const dist = summaryData?.scoreDistribution || {};
        const total = summaryData?.totalReviews || 0;
        const sumRange = (scores) => scores.reduce((acc, s) => acc + Number(dist[s] || dist[String(s)] || 0), 0);

        const buckets = [
            { label: "5 sao (9-10đ)", count: sumRange([10, 9]) },
            { label: "4 sao (7-8đ)", count: sumRange([8, 7]) },
            { label: "3 sao (5-6đ)", count: sumRange([6, 5]) },
            { label: "2 sao (3-4đ)", count: sumRange([4, 3]) },
            { label: "1 sao (1-2đ)", count: sumRange([2, 1]) },
        ];

        return buckets.map((b) => {
            const percent = total > 0 ? Math.round((b.count / total) * 100) : 0;
            return {
                label: b.label,
                percent,
                countText: `${percent}%`,
            };
        });
    }, [summaryData]);

    const verifiedPercent = useMemo(() => {
        const total = summaryData?.totalReviews || 0;
        if (total === 0) return 0;
        const dist = summaryData?.scoreDistribution || {};
        const positive = [10, 9, 8, 7].reduce((acc, s) => acc + Number(dist[s] || dist[String(s)] || 0), 0);
        return Math.round((positive / total) * 100);
    }, [summaryData]);

    const handleToggleTag = (tag) => {
        setSelectedTags((prev) =>
            prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
        );
    };

    const handleStartEdit = (rev) => {
        setEditingReviewId(rev.id);
        setUserRating(Math.round(Number(rev.rating || 10)));
        setReviewTitle(rev.title || "");
        setCommentText(rev.content || "");
        setSelectedTags(Array.isArray(rev.tags) ? rev.tags : []);
        setSubmitBanner(null);
    };

    const handleCancelEdit = () => {
        setEditingReviewId(null);
        setUserRating(10);
        setReviewTitle("");
        setCommentText("");
        setSelectedTags(["Đáng tiền vé", "Kỹ xảo mãn nhãn"]);
    };

    const handleDeleteReview = async (rev) => {
        if (!currentUser?.userId) {
            toast.info("Vui lòng đăng nhập để thực hiện thao tác này.");
            return;
        }
        try {
            await deleteReview({
                reviewId: rev.id,
                movieId,
                userId: currentUser.userId,
            }).unwrap();
            toast.success("Đã xóa bài đánh giá của bạn.");
        } catch (err) {
            toast.error(err?.data?.message || "Không thể xóa đánh giá.");
        }
    };

    const handleToggleLike = async (rev) => {
        if (!currentUser?.userId) {
            toast.info("Vui lòng đăng nhập để thích bình luận.");
            return;
        }
        try {
            await toggleLikeReview({
                reviewId: rev.id,
                movieId,
                userId: currentUser.userId,
            }).unwrap();
        } catch (err) {
            toast.error(err?.data?.message || "Không thể cập nhật lượt thích.");
        }
    };

    const handleSubmitReview = async (e) => {
        e.preventDefault();
        if (!commentText.trim() || commentText.trim().length < 10) {
            toast.warning("Nội dung đánh giá cần ít nhất 10 ký tự.");
            return;
        }

        if (!currentUser?.userId) {
            toast.info("Vui lòng đăng nhập tài khoản CineMeow để gửi đánh giá.");
            return;
        }

        const effectiveName = reviewerName.trim() || currentUser.username || "Khán giả CineMeow";

        try {
            if (editingReviewId) {
                const updated = await updateReview({
                    reviewId: editingReviewId,
                    movieId,
                    userId: currentUser.userId,
                    rating: userRating,
                    title: reviewTitle.trim() || null,
                    content: commentText.trim(),
                    tags: selectedTags,
                }).unwrap();
                handleCancelEdit();
                setSubmitBanner(
                    updated?.status === "APPROVED"
                        ? "Đã cập nhật đánh giá thành công!"
                        : "Đánh giá đã được cập nhật và gửi lại hàng đợi kiểm duyệt."
                );
            } else {
                const created = await createReview({
                    movieId,
                    userId: currentUser.userId,
                    reviewerName: effectiveName,
                    rating: userRating,
                    title: reviewTitle.trim() || null,
                    content: commentText.trim(),
                    tags: selectedTags,
                }).unwrap();

                setReviewTitle("");
                setCommentText("");
                setSubmitBanner(
                    created?.status === "APPROVED"
                        ? "Cảm ơn bạn! Đánh giá đã được đăng thành công và hiển thị ngay bên dưới."
                        : "Cảm ơn bạn! Bài đánh giá đã được ghi nhận và đang chờ kiểm duyệt từ quản trị viên."
                );
            }
            setTimeout(() => setSubmitBanner(null), 6000);
        } catch (err) {
            toast.error(err?.data?.message || "Gửi đánh giá thất bại. Vui lòng thử lại.");
        }
    };

    return (
        <div className="space-y-8 text-slate-100">
            {/* Header Title */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400">
                        <FontAwesomeIcon icon={faComments} className="text-lg" />
                    </div>
                    <div>
                        <h3 className="text-xl sm:text-2xl font-black text-white">
                            Bình luận & Đánh giá từ Khán giả
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-400">
                            Ý kiến chân thực từ cộng đồng người xem điện ảnh tại rạp
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center">
                    <span className="px-3 py-1.5 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-bold">
                        {totalApproved} đánh giá đã duyệt
                    </span>
                </div>
            </div>

            {/* Rating Breakdown Dashboard Card */}
            <div className="p-6 sm:p-8 rounded-3xl bg-[#141424] border border-white/10 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-80 h-80 bg-violet-600/10 rounded-full blur-3xl pointer-events-none" />

                <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center relative z-10">
                    {/* Left: Overall Score Box */}
                    <div className="md:col-span-4 flex flex-col items-center justify-center text-center p-6 rounded-2xl bg-black/40 border border-white/5 space-y-3">
                        <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                            Điểm đánh giá chung
                        </span>

                        <div className="flex items-baseline justify-center gap-1.5">
                            <span className="text-5xl sm:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-500">
                                {displayScore}
                            </span>
                            <span className="text-xl font-bold text-slate-500">/10</span>
                        </div>

                        <div className="flex items-center gap-1 text-amber-400 text-sm">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <FontAwesomeIcon key={star} icon={faStar} />
                            ))}
                        </div>

                        <p className="text-xs text-slate-400">
                            Dựa trên <strong className="text-white">{totalApproved}</strong> lượt đánh giá
                        </p>

                        <div className="pt-2">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                <FontAwesomeIcon icon={faCheckCircle} className="text-[10px]" />
                                <span>
                                    {summaryData?.totalReviews > 0
                                        ? `${verifiedPercent}% Khán giả đánh giá tích cực`
                                        : "Chờ đánh giá đầu tiên"}
                                </span>
                            </span>
                        </div>
                    </div>

                    {/* Middle: Rating Distribution Bars */}
                    <div className="md:col-span-5 space-y-2.5">
                        <p className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                            Phân bố mức điểm
                        </p>

                        {distributionRows.map((row, idx) => (
                            <div key={idx} className="flex items-center gap-3 text-xs">
                                <span className="w-24 text-slate-400 truncate">{row.label}</span>
                                <div className="flex-grow h-2 rounded-full bg-white/5 overflow-hidden">
                                    <div
                                        className="h-full rounded-full bg-gradient-to-r from-violet-600 to-indigo-500 transition-all duration-700"
                                        style={{ width: `${row.percent}%` }}
                                    />
                                </div>
                                <span className="w-10 text-right text-slate-400 font-medium">{row.countText}</span>
                            </div>
                        ))}
                    </div>

                    {/* Right: Verified & Stats Summary */}
                    <div className="md:col-span-3 space-y-3 p-5 rounded-2xl bg-white/[0.02] border border-white/5">
                        <p className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                            Thống kê xác thực
                        </p>

                        <div className="space-y-2 text-xs">
                            <div className="flex justify-between items-center">
                                <span className="text-slate-400">Tổng đánh giá</span>
                                <span className="font-bold text-white">{summaryData?.totalReviews ?? 0}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-slate-400">Đã mua vé</span>
                                <span className="font-bold text-emerald-400">
                                    {summaryData?.verifiedReviewsCount ?? 0}
                                </span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-slate-400">Điểm TB</span>
                                <span className="font-bold text-amber-400">{displayScore} ★</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Interactive Write / Edit Review Form */}
            <div className="p-6 sm:p-7 rounded-3xl bg-[#141424] border border-white/10 shadow-xl space-y-5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                    <h4 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                        <span>{editingReviewId ? "Chỉnh sửa đánh giá của bạn cho" : "Viết cảm nhận của bạn về"}</span>
                        <span className="text-violet-400 truncate max-w-xs">{movieTitle}</span>
                    </h4>

                    <span className="text-xs text-slate-400 flex items-center gap-1.5">
                        <FontAwesomeIcon icon={faTicketAlt} className="text-violet-400" />
                        <span>Hệ thống tự động xác thực vé đã mua</span>
                    </span>
                </div>

                {submitBanner && (
                    <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs sm:text-sm flex items-center gap-2">
                        <FontAwesomeIcon icon={faCheckCircle} />
                        <span>{submitBanner}</span>
                    </div>
                )}

                <form onSubmit={handleSubmitReview} className="space-y-4">
                    {/* Star Rating Selector */}
                    <div className="p-4 rounded-2xl bg-black/30 border border-white/5 space-y-2">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-300">
                                Bạn chấm phim này mấy điểm?
                            </span>
                            <span className="text-xs font-bold text-amber-400">
                                {RATING_SCORE_LABELS[hoverRating || userRating]}
                            </span>
                        </div>

                        <div className="flex items-center gap-1 sm:gap-2 flex-wrap pt-1">
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((starVal) => {
                                const isHighlighted = (hoverRating || userRating) >= starVal;
                                return (
                                    <button
                                        key={starVal}
                                        type="button"
                                        onClick={() => setUserRating(starVal)}
                                        onMouseEnter={() => setHoverRating(starVal)}
                                        onMouseLeave={() => setHoverRating(0)}
                                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center font-black text-xs transition-all ${
                                            isHighlighted
                                                ? "bg-amber-500 text-black shadow-md shadow-amber-500/20 scale-105"
                                                : "bg-white/5 text-slate-400 hover:bg-white/10"
                                        }`}
                                    >
                                        {starVal}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Sentiment Tag Chips */}
                    <div className="space-y-2">
                        <span className="text-xs font-bold text-slate-300">
                            Chọn thẻ cảm nhận nổi bật (tuỳ chọn):
                        </span>
                        <div className="flex flex-wrap gap-2">
                            {PRESET_TAGS.map((tag) => {
                                const isSelected = selectedTags.includes(tag);
                                return (
                                    <button
                                        key={tag}
                                        type="button"
                                        onClick={() => handleToggleTag(tag)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                                            isSelected
                                                ? "bg-violet-600 text-white shadow-md shadow-violet-600/30 scale-105"
                                                : "bg-white/5 text-slate-400 hover:text-white hover:bg-white/10"
                                        }`}
                                    >
                                        #{tag}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Optional Title */}
                    <input
                        type="text"
                        value={reviewTitle}
                        onChange={(e) => setReviewTitle(e.target.value)}
                        placeholder="Tiêu đề ngắn gọn (tuỳ chọn)..."
                        maxLength={255}
                        className="w-full px-4 py-2.5 rounded-2xl bg-black/40 border border-white/10 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-violet-500"
                    />

                    {/* Review text input */}
                    <div className="space-y-1.5">
                        <textarea
                            rows={3}
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            placeholder="Chia sẻ cảm nhận chi tiết của bạn (tối thiểu 10 ký tự)..."
                            className="w-full p-4 rounded-2xl bg-black/40 border border-white/10 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all resize-none"
                            maxLength={2000}
                        />
                        <div className="flex justify-between items-center text-[11px] text-slate-500">
                            <span>Không tiết lộ trước kết phim (spoilers) để giữ trọn trải nghiệm cho người khác.</span>
                            <span>{commentText.length} / 2000 ký tự</span>
                        </div>
                    </div>

                    {/* Bottom User info & Submit */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-white/5">
                        <div className="flex items-center gap-3">
                            {!editingReviewId && (
                                <input
                                    type="text"
                                    value={reviewerName}
                                    onChange={(e) => setReviewerName(e.target.value)}
                                    placeholder={currentUser?.username || "Tên hiển thị (tuỳ chọn)"}
                                    className="px-3.5 py-2 rounded-xl bg-black/30 border border-white/10 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-violet-500 w-52 sm:w-60"
                                />
                            )}
                            {!currentUser?.userId && (
                                <span className="text-xs text-amber-400">
                                    Đăng nhập để gửi đánh giá & xác thực vé rạp
                                </span>
                            )}
                        </div>

                        <div className="flex items-center gap-2">
                            {editingReviewId && (
                                <button
                                    type="button"
                                    onClick={handleCancelEdit}
                                    className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-slate-300"
                                >
                                    Hủy sửa
                                </button>
                            )}
                            <button
                                type="submit"
                                disabled={!commentText.trim() || isCreating || isUpdating}
                                className="px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white flex items-center justify-center gap-2 shadow-lg shadow-violet-900/30 transition-all hover:scale-105 disabled:opacity-50 disabled:pointer-events-none disabled:hover:scale-100"
                            >
                                <FontAwesomeIcon icon={faPaperPlane} />
                                <span>
                                    {isCreating || isUpdating
                                        ? "Đang gửi..."
                                        : editingReviewId
                                        ? "Lưu cập nhật"
                                        : "Gửi bình luận"}
                                </span>
                            </button>
                        </div>
                    </div>
                </form>
            </div>

            {/* Filter Tabs Bar */}
            <div className="flex items-center justify-between flex-wrap gap-3 pt-2">
                <div className="flex items-center gap-2 flex-wrap">
                    {[
                        { id: "all", label: "Mới nhất" },
                        { id: "verified", label: "Đã xem rạp" },
                        { id: "top", label: "Điểm cao 9-10★" },
                        { id: "likes", label: "Nhiều lượt thích nhất" },
                    ].map((tab) => {
                        const isActive = activeFilter === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveFilter(tab.id)}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                    isActive
                                        ? "bg-violet-600 text-white shadow-md shadow-violet-600/30"
                                        : "bg-[#141424] text-slate-400 hover:text-white border border-white/5 hover:border-white/10"
                                }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                <div className="text-xs text-slate-400">
                    Hiển thị {Math.min(visibleCount, reviews.length)} / {reviews.length} bình luận
                </div>
            </div>

            {/* Review Items List */}
            <div className="space-y-4">
                {isReviewsLoading ? (
                    <div className="p-8 text-center rounded-3xl bg-[#141424] border border-white/10 text-sm text-slate-400">
                        Đang tải bình luận từ cộng đồng...
                    </div>
                ) : reviews.length === 0 ? (
                    <div className="p-12 text-center rounded-3xl bg-[#141424] border border-white/10 space-y-3">
                        <FontAwesomeIcon icon={faComments} className="text-3xl text-slate-600" />
                        <p className="text-sm text-slate-400 font-medium">
                            {activeFilter === "all"
                                ? "Chưa có bình luận nào được duyệt cho bộ phim này. Hãy là người đầu tiên chia sẻ cảm nhận!"
                                : "Chưa có bình luận nào phù hợp với bộ lọc này."}
                        </p>
                        {activeFilter !== "all" && (
                            <button
                                onClick={() => setActiveFilter("all")}
                                className="text-xs text-violet-400 hover:underline font-bold"
                            >
                                Xem tất cả bình luận
                            </button>
                        )}
                    </div>
                ) : (
                    reviews.slice(0, visibleCount).map((rev) => (
                        <ReviewItem
                            key={rev.id}
                            review={rev}
                            currentUserId={currentUser?.userId}
                            onToggleLike={handleToggleLike}
                            onEdit={handleStartEdit}
                            onDelete={handleDeleteReview}
                            isLiking={isLiking}
                        />
                    ))
                )}
            </div>

            {/* Load More Button */}
            {visibleCount < reviews.length && (
                <div className="flex justify-center pt-2">
                    <button
                        onClick={() => setVisibleCount((prev) => prev + 5)}
                        className="px-6 py-3 rounded-2xl bg-[#141424] hover:bg-violet-600/20 border border-white/10 hover:border-violet-500/40 text-slate-200 hover:text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition-all shadow-lg hover:shadow-violet-600/10 group"
                    >
                        <span>Xem thêm {reviews.length - visibleCount} bình luận khác</span>
                        <FontAwesomeIcon
                            icon={faChevronDown}
                            className="group-hover:translate-y-0.5 transition-transform"
                        />
                    </button>
                </div>
            )}
        </div>
    );
};

export default ReviewList;
