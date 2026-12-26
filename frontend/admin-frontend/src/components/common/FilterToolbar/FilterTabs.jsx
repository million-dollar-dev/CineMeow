import React from "react";

export default function FilterTabs({
    tabs = [],
    activeTab,
    onChange,
    className = "",
}) {
    if (!tabs || tabs.length === 0) return null;

    return (
        <div className={`flex items-center gap-4 overflow-x-auto pb-1 md:pb-0 scrollbar-none ${className}`}>
            {tabs.map((tab) => {
                const tabValue =
                    tab.value !== undefined
                        ? tab.value
                        : tab.id !== undefined
                        ? tab.id
                        : tab.key;
                const isSelected = activeTab === tabValue;
                const hasCount = tab.count !== undefined && tab.count !== null;

                return (
                    <button
                        key={tabValue}
                        type="button"
                        onClick={() => onChange && onChange(tabValue)}
                        className={`relative pb-2 text-[13px] transition-colors shrink-0 cursor-pointer flex items-center gap-1.5 border-b-2 ${
                            isSelected
                                ? "border-[#1d5fbf] text-[#131416] font-semibold"
                                : "border-transparent text-[#5d5f60] hover:text-[#131416] font-medium"
                        }`}
                    >
                        <span>{tab.label}</span>
                        {hasCount && (
                            <span
                                className={`text-[11px] px-1.5 py-0.5 rounded font-medium tabular-nums ${
                                    isSelected
                                        ? "bg-[#eef4fc] text-[#1d5fbf]"
                                        : "bg-[#f4f6f8] text-[#5d5f60]"
                                }`}
                            >
                                {tab.count}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}

