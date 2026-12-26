import React from "react";

const statusStyles = {
    NOW_PLAYING: {
        bg: "bg-[#dcfae5]",
        text: "text-[#04250e]",
        border: "border-[#1e7b4f]/20",
        dot: "bg-[#1e7b4f]",
        defaultLabel: "Đang chiếu",
    },
    COMING_SOON: {
        bg: "bg-[#fffbeb]",
        text: "text-[#92400e]",
        border: "border-[#a86f0c]/25",
        dot: "bg-[#a86f0c]",
        defaultLabel: "Sắp chiếu",
    },
    RELEASED: {
        bg: "bg-[#eef4fc]",
        text: "text-[#1d5fbf]",
        border: "border-[#1d5fbf]/20",
        dot: "bg-[#1d5fbf]",
        defaultLabel: "Đã phát hành",
    },
    POST_PRODUCTION: {
        bg: "bg-[#ebedee]",
        text: "text-[#353736]",
        border: "border-[#e8eaec]",
        dot: "bg-[#5d5f60]",
        defaultLabel: "Đang hậu kỳ",
    },
    AVAILABLE: {
        bg: "bg-[#dcfae5]",
        text: "text-[#04250e]",
        border: "border-[#1e7b4f]/20",
        dot: "bg-[#1e7b4f]",
        defaultLabel: "Đang mở bán",
    },
    UNAVAILABLE: {
        bg: "bg-[#ffedea]",
        text: "text-[#831c1e]",
        border: "border-[#c4242a]/20",
        dot: "bg-[#c4242a]",
        defaultLabel: "Ngưng chiếu",
    },
    ACTIVE: {
        bg: "bg-[#dcfae5]",
        text: "text-[#04250e]",
        border: "border-[#1e7b4f]/20",
        dot: "bg-[#1e7b4f]",
        defaultLabel: "Kích hoạt",
    },
    INACTIVE: {
        bg: "bg-[#fffbeb]",
        text: "text-[#92400e]",
        border: "border-[#a86f0c]/25",
        dot: "bg-[#a86f0c]",
        defaultLabel: "Chưa kích hoạt",
    },
    EXPIRED: {
        bg: "bg-[#ffedea]",
        text: "text-[#831c1e]",
        border: "border-[#c4242a]/20",
        dot: "bg-[#c4242a]",
        defaultLabel: "Đã hết hạn",
    },
};

export default function StatusChip({ status, configs }) {
    const customConfig = configs?.[status];
    const defaultStyle = statusStyles[status] || {
        bg: "bg-[#ebedee]",
        text: "text-[#353736]",
        border: "border-[#e8eaec]",
        dot: "bg-[#5d5f60]",
        defaultLabel: status,
    };

    const style = {
        bg: customConfig?.bg || defaultStyle.bg,
        text: customConfig?.text || defaultStyle.text,
        border: customConfig?.border || defaultStyle.border,
        dot: customConfig?.dot || customConfig?.dotColor || defaultStyle.dot,
    };

    const label = customConfig?.label || defaultStyle.defaultLabel || status;

    return (
        <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium border select-none ${style.bg} ${style.text} ${style.border}`}
            style={{ lineHeight: "1.3" }}
        >
            <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
            {label}
        </span>
    );
}
