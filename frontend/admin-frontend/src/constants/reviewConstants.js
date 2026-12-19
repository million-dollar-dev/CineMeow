export const REVIEW_STATUS_CONFIG = {
    PENDING: {
        bg: "bg-amber-50",
        text: "text-amber-700",
        border: "border-amber-200/80",
        dot: "bg-amber-500",
        pulse: true,
        defaultLabel: "Chờ duyệt",
    },
    APPROVED: {
        bg: "bg-emerald-50",
        text: "text-emerald-700",
        border: "border-emerald-200/80",
        dot: "bg-emerald-500",
        pulse: false,
        defaultLabel: "Đã duyệt",
    },
    REJECTED: {
        bg: "bg-rose-50",
        text: "text-rose-700",
        border: "border-rose-200/80",
        dot: "bg-rose-500",
        pulse: false,
        defaultLabel: "Từ chối",
    },
    HIDDEN: {
        bg: "bg-slate-100",
        text: "text-slate-700",
        border: "border-slate-200",
        dot: "bg-slate-400",
        pulse: false,
        defaultLabel: "Đã ẩn",
    },
};

export const REVIEW_QUICK_TABS = [
    { value: "ALL", label: "Tất cả đánh giá" },
    { value: "PENDING", label: "Chờ duyệt" },
    { value: "APPROVED", label: "Đã duyệt" },
    { value: "REJECTED", label: "Từ chối" },
    { value: "HIDDEN", label: "Đã ẩn" },
];
