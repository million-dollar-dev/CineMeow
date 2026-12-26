import React from "react";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";

export default function FilterSelect({
    icon,
    value,
    onChange,
    options,
    children,
    ariaLabel,
    className = "relative w-full md:w-56 shrink-0",
    selectClassName = "",
}) {
    const handleChange = (e) => {
        if (typeof onChange === "function") {
            onChange(e.target.value);
        }
    };

    return (
        <div className={className}>
            {icon && (
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5d5f60] pointer-events-none flex items-center">
                    {icon}
                </div>
            )}
            <select
                value={value}
                onChange={handleChange}
                aria-label={ariaLabel}
                className={`w-full h-8 ${
                    icon ? "pl-8.5" : "pl-3"
                } pr-7 text-[13px] font-medium text-[#131416] rounded-md border border-[#e8eaec] bg-white hover:border-[#cdced1] focus:border-[#1d5fbf] focus:outline-none transition-colors cursor-pointer appearance-none truncate ${selectClassName}`}
            >
                {options
                    ? options.map((opt) => {
                          const optValue =
                              opt.value !== undefined
                                  ? opt.value
                                  : opt.code !== undefined
                                  ? opt.code
                                  : opt.key;
                          return (
                              <option key={optValue} value={optValue}>
                                  {opt.label || opt.name || optValue}
                              </option>
                          );
                      })
                    : children}
            </select>
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5d5f60] pointer-events-none flex items-center">
                <KeyboardArrowDownIcon sx={{ fontSize: 16 }} />
            </div>
        </div>
    );
}

