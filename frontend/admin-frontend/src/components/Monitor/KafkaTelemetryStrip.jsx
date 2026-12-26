import React from "react";

const KafkaTelemetryStrip = ({ logs, concurrency, activeGroups, speed }) => {
    const toneClass = (tone) => {
        if (tone === "error") return "text-rose-600";
        if (tone === "warn") return "text-amber-600";
        return "text-slate-700";
    };

    return (
        <div className="bg-white border border-slate-200/80 rounded-2xl px-4 py-3 shadow-xs space-y-1.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-900">Live Event Trace</span>
                <span className="font-mono text-slate-500">
                    Notify: {concurrency} Thread(s) &bull; {activeGroups} Group(s) &bull; {speed}x
                </span>
            </div>
            <div className="font-mono space-y-0.5 text-slate-500">
                {logs.length === 0 ? (
                    <div>Ready. Nhấn &ldquo;Run&rdquo; hoặc &ldquo;+1 Step&rdquo; để theo dõi luồng event.</div>
                ) : (
                    logs.map((item, idx) => (
                        <div key={`${item.ts}-${idx}`} className={`${toneClass(item.tone)} truncate`}>
                            [{item.ts}] {item.text}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default KafkaTelemetryStrip;
