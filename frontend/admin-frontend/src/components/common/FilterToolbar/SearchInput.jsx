import React from "react";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";

export default function SearchInput({
    value = "",
    onChange,
    placeholder = "Tìm kiếm...",
    className = "relative flex-1 w-full min-w-[240px]",
    inputClassName = "",
}) {
    const handleClear = () => {
        if (typeof onChange === "function") {
            onChange("");
        }
    };

    const handleChange = (e) => {
        if (typeof onChange === "function") {
            onChange(e.target.value);
        }
    };

    return (
        <div className={className}>
            <SearchOutlinedIcon
                sx={{ fontSize: 16 }}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5d5f60] pointer-events-none"
            />
            <input
                type="text"
                value={value}
                onChange={handleChange}
                placeholder={placeholder}
                className={`w-full h-8 pl-9 pr-8 text-[13px] rounded-md border border-[#e8eaec] bg-white hover:border-[#cdced1] focus:border-[#1d5fbf] focus:outline-none transition-colors placeholder:text-[#5d5f60]/70 text-[#131416] ${inputClassName}`}
            />
            {Boolean(value) && (
                <button
                    type="button"
                    onClick={handleClear}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5d5f60] hover:text-[#131416] cursor-pointer"
                    aria-label="Xóa tìm kiếm"
                >
                    <CloseOutlinedIcon sx={{ fontSize: 15 }} />
                </button>
            )}
        </div>
    );
}

