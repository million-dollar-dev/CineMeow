import React from "react";

export function FilterToolbar({ children, className = "" }) {
    return (
        <div className={`p-3.5 rounded-lg bg-white border border-[#e8eaec] space-y-3 ${className}`}>
            {children}
        </div>
    );
}

export function FilterToolbarHeader({ children, className = "" }) {
    return (
        <div className={`flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#f0f1f2] pb-2.5 ${className}`}>
            {children}
        </div>
    );
}

export function FilterToolbarControls({ children, className = "" }) {
    return (
        <div className={`flex flex-col md:flex-row items-center gap-2.5 ${className}`}>
            {children}
        </div>
    );
}

FilterToolbar.Header = FilterToolbarHeader;
FilterToolbar.Controls = FilterToolbarControls;

export default FilterToolbar;

