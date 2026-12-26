import React from "react";

const KafkaTelemetryStrip = ({ logs, concurrency, activeGroups, speed }) => {
    const toneClass = (tone) => {
        if (tone === "error") return "text-[#c4242a]";
        if (tone === "warn") return "text-[#a86f0c]";
        return "text-[#131416]";
    };

    return (
        <div className="bg-white border border-[#e8eaec] rounded-lg px-4 py-3 space-y-1.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#131416]">Live Event Trace</span>
                <span className="text-[#5d5f60] tabular-nums">
                    Notify: {concurrency} Thread(s) &bull; {activeGroups} Group(s) &bull; {speed}x
                </span>
            </div>
            <div className="space-y-0.5 text-[#5d5f60] tabular-nums">
                {logs.length === 0 ? (
                    <div>Ready. Nhấn &ldquo;Run&rdquo; hoặc &ldquo;+1 Step&rdquo; để theo dõi luồng event.</div>
                ) : (
                    logs.map((item, idx) => (
                        <div key={`${item.ts}-${idx}`} className={`${toneClass(item.tone)} truncate`}>
                            <code>[{item.ts}]</code> {item.text}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default KafkaTelemetryStrip;
