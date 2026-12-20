import React, { useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faStar, faXmark, faCheck, faPenNib } from "@fortawesome/free-solid-svg-icons";
import { useGetAllMoviesQuery } from "../../services/movieService.js";
import { useCreateReviewMutation } from "../../services/reviewService.js";

const WriteReviewModal = ({ isOpen, onClose, onReviewSubmitted, defaultMovieId = "" }) => {
    const currentUser = useSelector((state) => state.user);
    const { data: movies = [] } = useGetAllMoviesQuery(undefined, { skip: !isOpen });
    const [createReview, { isLoading: isSubmitting }] = useCreateReviewMutation();

    const [movieId, setMovieId] = useState(defaultMovieId);
    const [score, setScore] = useState(9.5);
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [submittedStatus, setSubmittedStatus] = useState(null);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!currentUser?.userId) {
            toast.info("Vui lòng đăng nhập tài khoản CineMeow để gửi đánh giá.");
            return;
        }
        if (!movieId) {
            toast.warning("Vui lòng chọn bộ phim muốn đánh giá.");
            return;
        }
        if (content.trim().length < 10) {
            toast.warning("Nội dung đánh giá phải có ít nhất 10 ký tự.");
            return;
        }

        try {
            const res = await createReview({
                movieId,
                userId: currentUser.userId,
                reviewerName: currentUser.username || "Khán giả CineMeow",
                rating: score,
                title: title.trim() || null,
                content: content.trim(),
                tags: [],
            }).unwrap();

            setSubmittedStatus(res?.status || "PENDING");
            if (onReviewSubmitted) onReviewSubmitted(res);

            setTimeout(() => {
                setSubmittedStatus(null);
                setTitle("");
                setContent("");
                onClose();
            }, 1800);
        } catch (err) {
            toast.error(err?.data?.message || "Không thể gửi đánh giá. Vui lòng thử lại.");
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
            <div className="relative w-full max-w-lg p-6 sm:p-8 rounded-3xl bg-[#141424] border border-white/10 shadow-2xl shadow-violet-950/50 space-y-6">
                {/* Close Button */}
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 transition-colors"
                >
                    <FontAwesomeIcon icon={faXmark} />
                </button>

                {/* Header */}
                <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-400">
                        <FontAwesomeIcon icon={faPenNib} />
                        Chia Sẻ Trải Nghiệm
                    </div>
                    <h3 className="text-xl sm:text-2xl font-black text-white">Viết Đánh Giá Phim</h3>
                    <p className="text-xs text-slate-400">Góp phần xây dựng cộng đồng điện ảnh uy tín cho người xem rạp.</p>
                </div>

                {submittedStatus ? (
                    <div className="py-8 text-center space-y-3">
                        <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-2xl">
                            <FontAwesomeIcon icon={faCheck} />
                        </div>
                        <h4 className="text-lg font-bold text-white">Cảm ơn bạn đã gửi đánh giá!</h4>
                        <p className="text-xs text-slate-400">
                            {submittedStatus === "APPROVED"
                                ? "Bài viết của bạn đã được xuất bản lên CineMeow."
                                : "Bài viết của bạn đang được kiểm duyệt và sẽ xuất hiện sớm trên CineMeow."}
                        </p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* Movie Selector */}
                        <div>
                            <label className="block text-xs font-bold text-slate-300 uppercase mb-1.5">Chọn phim</label>
                            <select
                                required
                                value={movieId}
                                onChange={(e) => setMovieId(e.target.value)}
                                className="w-full px-4 py-2.5 rounded-xl bg-[#1c1c34] border border-white/10 text-xs sm:text-sm text-white focus:outline-none focus:border-violet-500 transition-colors"
                            >
                                <option value="">-- Chọn bộ phim tại CineMeow --</option>
                                {movies.map((m) => (
                                    <option key={m.id} value={m.id}>
                                        {m.title}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Rating Score Selector (1-10) */}
                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label className="text-xs font-bold text-slate-300 uppercase">Điểm đánh giá của bạn</label>
                                <span className="text-sm font-black text-amber-400 flex items-center gap-1">
                                    <FontAwesomeIcon icon={faStar} />
                                    {score} / 10
                                </span>
                            </div>
                            <input
                                type="range"
                                min="1"
                                max="10"
                                step="0.5"
                                value={score}
                                onChange={(e) => setScore(Number(e.target.value))}
                                className="w-full accent-violet-600 cursor-pointer"
                            />
                        </div>

                        {/* Review Title */}
                        <div>
                            <label className="block text-xs font-bold text-slate-300 uppercase mb-1.5">Tiêu đề bài viết</label>
                            <input
                                type="text"
                                required
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Tóm tắt cảm nghĩ trong một câu..."
                                className="w-full px-4 py-2.5 rounded-xl bg-[#1c1c34] border border-white/10 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                            />
                        </div>

                        {/* Review Content */}
                        <div>
                            <label className="block text-xs font-bold text-slate-300 uppercase mb-1.5">Nội dung đánh giá chi tiết</label>
                            <textarea
                                required
                                rows={4}
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                placeholder="Hãy chia sẻ về diễn xuất, cốt truyện, kỹ xảo, âm thanh (tối thiểu 10 ký tự)..."
                                className="w-full px-4 py-2.5 rounded-xl bg-[#1c1c34] border border-white/10 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors resize-none"
                            />
                        </div>

                        <div className="pt-2 flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 transition-colors"
                            >
                                Hủy bỏ
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="px-6 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white shadow-lg shadow-violet-900/40 transition-all hover:scale-105 disabled:opacity-50"
                            >
                                {isSubmitting ? "Đang gửi..." : "Đăng đánh giá"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

export default WriteReviewModal;
