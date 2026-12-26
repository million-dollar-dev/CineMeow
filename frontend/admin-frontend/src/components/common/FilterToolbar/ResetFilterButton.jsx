import React from "react";
import RestartAltOutlinedIcon from "@mui/icons-material/RestartAltOutlined";

export default function ResetFilterButton({
    onClick,
    label = "Đặt lại bộ lọc",
    hasActiveFilters = true,
    className = "",
}) {
    if (!hasActiveFilters) return null;

    return (
        <button
            type="button"
            onClick={onClick}
            className={`h-8 px-3 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${className}`}
        >
            <RestartAltOutlinedIcon sx={{ fontSize: 15 }} className="text-[#5d5f60]" />
            <span>{label}</span>
        </button>
    );
}

