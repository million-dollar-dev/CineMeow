import React from "react";

export default function ResultCountBadge({
    count = 0,
    unit = "kết quả",
    label,
    className = "",
}) {
    return (
        <div
            className={`px-2 py-1 text-xs font-medium text-[#5d5f60] tabular-nums flex items-center shrink-0 ${className}`}
        >
            <span>{label || `${count} ${unit}`}</span>
        </div>
    );
}

