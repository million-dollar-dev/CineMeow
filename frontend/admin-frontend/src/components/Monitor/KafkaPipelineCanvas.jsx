import React from "react";
import { KAFKA_DOMAINS } from "../../constants/kafkaMonitorConstants.js";

const ZONE_X = {
    producer: { x: 14, w: 126, cx: 77 },
    message: { x: 162, w: 158, cx: 241 },
    topic: { x: 338, w: 216, cx: 446 },
};

const bezierPath = (x1, y1, x2, y2) => {
    const mx = (x1 + x2) / 2;
    return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
};

const KafkaPipelineCanvas = ({ snapshot, onToggleBroker }) => {
    const {
        running,
        speed,
        domain,
        producerRate,
        keyMode,
        acks,
        brokerCount,
        brokers,
        partitionCount,
        replicationFactor,
        minIsr,
        consumerPaused,
        provider,
        analyticsGroup,
        txnGroup,
        lastEnvelope,
        partitions,
        workers,
        particles,
    } = snapshot;

    const domainCfg = KAFKA_DOMAINS[domain];

    const isWritable = (part) => {
        if (part.offline || part.leaderBroker === -1) return false;
        if (acks === "all" && part.isrCount < minIsr) return false;
        return true;
    };

    return (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-xs space-y-3">
            {/* Broker Cluster Health Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                    <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                            running ? "bg-emerald-500 animate-pulse" : "bg-slate-300"
                        }`}
                    />
                    <span className="font-semibold text-slate-500">Brokers (click Kill/Recover):</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                        {brokers.map((b) => (
                            <button
                                key={b.id}
                                type="button"
                                onClick={() => onToggleBroker(b.id)}
                                className={`px-2 py-0.5 rounded-lg border font-mono font-bold transition cursor-pointer ${
                                    b.online
                                        ? "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                        : "border-rose-300 bg-rose-50 text-rose-600 line-through hover:bg-rose-100"
                                }`}
                            >
                                B{b.id}: {b.online ? "UP" : "DOWN"}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="font-mono text-slate-500 font-medium">
                    RF={replicationFactor} &bull; min.isr={minIsr} &bull; acks={acks}
                </div>
            </div>

            {/* 4-Zone Architecture Diagram (Admin Light Palette) */}
            <div className="w-full overflow-x-auto bg-slate-50/70 border border-slate-200/80 rounded-xl p-1.5">
                <svg viewBox="0 0 960 430" className="w-full min-w-[660px] lg:min-w-0 h-auto block select-none">
                    {/* Zones Background */}
                    <g>
                        <rect x="8" y="8" width="138" height="412" rx="14" fill="#FFFFFF" fillOpacity="0.55" stroke="#CBD5E1" strokeDasharray="4 4" />
                        <text x="77" y="28" textAnchor="middle" fill="#64748B" fontSize="12" fontWeight="700">1. PRODUCER</text>

                        <rect x="156" y="8" width="170" height="412" rx="14" fill="#FFFFFF" fillOpacity="0.55" stroke="#CBD5E1" strokeDasharray="4 4" />
                        <text x="241" y="28" textAnchor="middle" fill="#64748B" fontSize="12" fontWeight="700">2. MESSAGE</text>

                        <rect x="338" y="8" width="216" height="412" rx="14" fill="#FFFFFF" fillOpacity="0.75" stroke="#CBD5E1" strokeWidth="1.5" />
                        <text x="446" y="28" textAnchor="middle" fill="#0F172A" fontSize="12" fontWeight="700">
                            3. TOPIC ({domainCfg.topic})
                        </text>
                        <text x="446" y="45" textAnchor="middle" fill="#64748B" fontSize="12">
                            {brokerCount}B &bull; {partitionCount} Partitions
                        </text>

                        <rect x="566" y="8" width="386" height="412" rx="14" fill="#FFFFFF" fillOpacity="0.55" stroke="#CBD5E1" strokeDasharray="4 4" />
                        <text x="759" y="28" textAnchor="middle" fill="#64748B" fontSize="12" fontWeight="700">
                            4. CONSUMER GROUPS (FAN-OUT)
                        </text>

                        {/* Group A: Notification */}
                        <rect
                            x="576"
                            y="46"
                            width="366"
                            height="226"
                            rx="12"
                            fill="#FFFFFF"
                            stroke={consumerPaused ? "#F59E0B" : "#6366F1"}
                            strokeWidth="1.5"
                        />
                        <text x="588" y="66" fill="#0F172A" fontSize="12" fontWeight="700">
                            email-notification-group
                        </text>
                        <text
                            x="930"
                            y="66"
                            textAnchor="end"
                            fill={consumerPaused ? "#D97706" : "#059669"}
                            fontSize="12"
                            fontWeight="700"
                        >
                            {consumerPaused ? "PAUSED" : provider}
                        </text>

                        {/* Group B: Analytics */}
                        <rect
                            x="576"
                            y="282"
                            width="366"
                            height="62"
                            rx="12"
                            fill="#FFFFFF"
                            stroke={analyticsGroup.enabled ? "#0284C7" : "#CBD5E1"}
                            strokeWidth="1.5"
                            strokeDasharray={analyticsGroup.enabled ? undefined : "4 4"}
                        />
                        <text x="588" y="302" fill="#0F172A" fontSize="12" fontWeight="700">
                            analytics-bi-group (CM-000021)
                        </text>

                        {/* Group C: Transaction Ledger */}
                        <rect
                            x="576"
                            y="352"
                            width="366"
                            height="62"
                            rx="12"
                            fill="#FFFFFF"
                            stroke={txnGroup.enabled ? "#D97706" : "#CBD5E1"}
                            strokeWidth="1.5"
                            strokeDasharray={txnGroup.enabled ? undefined : "4 4"}
                        />
                        <text x="588" y="372" fill="#0F172A" fontSize="12" fontWeight="700">
                            txn-ledger-group (CM-000020)
                        </text>
                    </g>

                    {/* Connecting Wires */}
                    <g>
                        <path
                            d={bezierPath(ZONE_X.producer.x + ZONE_X.producer.w, 232, ZONE_X.message.x, 232)}
                            fill="none"
                            stroke="#6366F1"
                            strokeWidth="2"
                            strokeOpacity="0.65"
                        />

                        {partitions.map((p, idx) => {
                            const targetMatch = keyMode === "entityId" || idx === (partitionCount > 1 ? 1 : 0);
                            const writable = isWritable(p);
                            const active = targetMatch && writable;
                            return (
                                <path
                                    key={`m-p-${p.id}`}
                                    d={bezierPath(ZONE_X.message.x + ZONE_X.message.w, 232, p.pos.x - 96, p.pos.y)}
                                    fill="none"
                                    stroke={!writable ? "#EF4444" : active ? "#6366F1" : "#CBD5E1"}
                                    strokeWidth={active ? 2 : 1.2}
                                    strokeOpacity={active ? 0.6 : 0.45}
                                    strokeDasharray={active ? undefined : "4 4"}
                                />
                            );
                        })}

                        {workers.map((w) =>
                            w.partitions.map((pIdx) => {
                                const p = partitions[pIdx];
                                if (!p) return null;
                                const stroke = p.offline ? "#EF4444" : consumerPaused ? "#F59E0B" : "#10B981";
                                return (
                                    <path
                                        key={`p-w-${pIdx}-${w.id}`}
                                        d={bezierPath(p.pos.x + 96, p.pos.y, w.pos.x, w.pos.y)}
                                        fill="none"
                                        stroke={stroke}
                                        strokeWidth="1.8"
                                        strokeOpacity="0.6"
                                    />
                                );
                            })
                        )}

                        {analyticsGroup.enabled && (
                            <path
                                d={bezierPath(ZONE_X.topic.cx + 96, 250, 576, 313)}
                                fill="none"
                                stroke="#0284C7"
                                strokeWidth="1.8"
                                strokeOpacity="0.55"
                            />
                        )}
                        {txnGroup.enabled && (
                            <path
                                d={bezierPath(ZONE_X.topic.cx + 96, 280, 576, 383)}
                                fill="none"
                                stroke="#D97706"
                                strokeWidth="1.8"
                                strokeOpacity="0.55"
                            />
                        )}
                    </g>

                    {/* Nodes */}
                    <g>
                        {/* Producer Node */}
                        <g transform={`translate(${ZONE_X.producer.x}, 178)`}>
                            <rect
                                width={ZONE_X.producer.w}
                                height="108"
                                rx="12"
                                fill="#FFFFFF"
                                stroke={running ? "#6366F1" : "#CBD5E1"}
                                strokeWidth="2"
                            />
                            <text x="63" y="28" textAnchor="middle" fill="#0F172A" fontSize="12" fontWeight="700">
                                {domainCfg.producerName}
                            </text>
                            <text x="63" y="48" textAnchor="middle" fill="#64748B" fontSize="12">
                                {domainCfg.sampleEvent}
                            </text>
                            <text x="63" y="72" textAnchor="middle" fill="#6366F1" fontSize="12" fontWeight="700">
                                acks={acks}
                            </text>
                            <text x="63" y="92" textAnchor="middle" fill="#64748B" fontSize="12">
                                {running ? `${producerRate} msg/s` : "Stopped"}
                            </text>
                        </g>

                        {/* Message Envelope Node */}
                        <g transform={`translate(${ZONE_X.message.x}, 158)`}>
                            <rect width={ZONE_X.message.w} height="148" rx="12" fill="#FFFFFF" stroke="#6366F1" strokeWidth="1.8" />
                            <text x="10" y="22" fill="#64748B" fontSize="12" fontWeight="700">KEY</text>
                            <rect x="10" y="30" width="138" height="28" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
                            <text x="16" y="49" fill="#6366F1" fontSize="12" fontWeight="700">{lastEnvelope.key}</text>
                            <text x="142" y="49" textAnchor="end" fill="#64748B" fontSize="12">&rarr;P{lastEnvelope.partition}</text>

                            <text x="10" y="78" fill="#64748B" fontSize="12" fontWeight="700">VALUE</text>
                            <rect x="10" y="86" width="138" height="48" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
                            <text x="16" y="105" fill="#0F172A" fontSize="12">{lastEnvelope.payloadLine1}</text>
                            <text x="16" y="124" fill="#64748B" fontSize="12">{lastEnvelope.payloadLine2}</text>
                        </g>

                        {/* Partition Nodes */}
                        {partitions.map((p) => {
                            const lag = Math.max(0, p.endOffset - p.committedNotifyOffset);
                            const writable = isWritable(p);
                            const stroke = !writable || p.blockedMsg ? "#EF4444" : lag > 0 ? "#F59E0B" : "#CBD5E1";
                            const yTop = p.pos.y - Math.round(p.h / 2);
                            const compact = p.h <= 42;
                            const leaderText =
                                p.leaderBroker === -1 ? "DOWN" : `B${p.leaderBroker} ISR ${p.isrCount}/${replicationFactor}`;
                            const dotsCount = Math.min(7, p.queueNotify.length);

                            return (
                                <g key={`part-${p.id}`} transform={`translate(${p.pos.x - 96}, ${yTop})`}>
                                    <rect width="192" height={p.h} rx="10" fill="#FFFFFF" stroke={stroke} strokeWidth="1.8" />
                                    <text x="10" y={compact ? 17 : 22} fill="#0F172A" fontSize="12" fontWeight="700">
                                        P{p.id} · {leaderText}
                                    </text>
                                    <text
                                        x="182"
                                        y={compact ? 17 : 22}
                                        textAnchor="end"
                                        fill={lag > 0 ? "#D97706" : "#059669"}
                                        fontSize="12"
                                        fontWeight="700"
                                    >
                                        LAG {lag}
                                    </text>
                                    {!compact ? (
                                        dotsCount > 0 ? (
                                            Array.from({ length: dotsCount }).map((_, idx) => (
                                                <circle
                                                    key={idx}
                                                    cx={16 + idx * 11}
                                                    cy={46}
                                                    r="3.5"
                                                    fill={p.blockedMsg ? "#EF4444" : "#6366F1"}
                                                />
                                            ))
                                        ) : (
                                            <text x="10" y="48" fill="#64748B" fontSize="12">
                                                Offset: {p.committedNotifyOffset} / {p.endOffset}
                                            </text>
                                        )
                                    ) : (
                                        <text x="10" y="33" fill="#64748B" fontSize="12">
                                            Off: {p.committedNotifyOffset}/{p.endOffset}
                                        </text>
                                    )}
                                </g>
                            );
                        })}

                        {/* Consumer Group A Worker Threads */}
                        {workers.map((w) => {
                            const idle = w.partitions.length === 0;
                            const stroke = w.blocked ? "#EF4444" : w.busy ? "#10B981" : idle ? "#F59E0B" : "#CBD5E1";
                            const statusColor = w.blocked ? "#DC2626" : w.busy ? "#059669" : idle ? "#D97706" : "#64748B";
                            const yTop = w.pos.y - Math.round(w.h / 2);
                            const compact = w.h <= 36;
                            const partLabel = idle
                                ? "NONE"
                                : w.partitions.length > 3
                                  ? `ALL ${w.partitions.length}P`
                                  : w.partitions.map((i) => `P${i}`).join(",");

                            return (
                                <g key={`worker-${w.id}`} transform={`translate(${w.pos.x}, ${yTop})`}>
                                    <rect width="342" height={w.h} rx="8" fill="#F8FAFC" stroke={stroke} strokeWidth="1.5" />
                                    <text x="10" y={compact ? 22 : 26} fill="#0F172A" fontSize="12" fontWeight="700">
                                        Consumer #{w.id}
                                    </text>
                                    <text x="102" y={compact ? 22 : 26} fill="#64748B" fontSize="12">
                                        [{partLabel}]
                                    </text>
                                    <text
                                        x="332"
                                        y={compact ? 22 : 26}
                                        textAnchor="end"
                                        fill={statusColor}
                                        fontSize="12"
                                        fontWeight="600"
                                    >
                                        {w.currentBooking || w.status}
                                    </text>
                                </g>
                            );
                        })}

                        {/* Group B: Analytics Status */}
                        <text x="588" y="328" fill={analyticsGroup.enabled ? "#334155" : "#94A3B8"} fontSize="12">
                            {analyticsGroup.enabled
                                ? `analytics-service • Processed: ${analyticsGroup.committed}`
                                : "Disabled (bật trong tab Consumers)"}
                        </text>
                        <text
                            x="930"
                            y="328"
                            textAnchor="end"
                            fill={analyticsGroup.enabled ? "#0284C7" : "#94A3B8"}
                            fontSize="12"
                            fontWeight="700"
                        >
                            {analyticsGroup.enabled
                                ? analyticsGroup.isBusy
                                    ? `INDEXING ${analyticsGroup.lastMsg}`
                                    : "LAG 0"
                                : "OFF"}
                        </text>

                        {/* Group C: Txn Ledger Status */}
                        <text x="588" y="398" fill={txnGroup.enabled ? "#334155" : "#94A3B8"} fontSize="12">
                            {txnGroup.enabled
                                ? `transaction-service • Ledger: ${txnGroup.committed}`
                                : "Disabled (bật trong tab Consumers)"}
                        </text>
                        <text
                            x="930"
                            y="398"
                            textAnchor="end"
                            fill={txnGroup.enabled ? "#D97706" : "#94A3B8"}
                            fontSize="12"
                            fontWeight="700"
                        >
                            {txnGroup.enabled
                                ? txnGroup.isBusy
                                    ? `RECORDED ${txnGroup.lastMsg}`
                                    : "LAG 0"
                                : "OFF"}
                        </text>
                    </g>

                    {/* Animated Message Particles */}
                    <g>
                        {particles.map((pt) => {
                            const mx = (pt.x1 + pt.x2) / 2;
                            const t = pt.progress;
                            const inv = 1 - t;
                            const x = inv * inv * inv * pt.x1 + 3 * inv * inv * t * mx + 3 * inv * t * t * mx + t * t * t * pt.x2;
                            const y = inv * inv * inv * pt.y1 + 3 * inv * inv * t * pt.y1 + 3 * inv * t * t * pt.y2 + t * t * t * pt.y2;

                            return (
                                <g key={pt.id}>
                                    <circle cx={x} cy={y} r="9" fill={pt.color} fillOpacity="0.22" />
                                    <circle cx={x} cy={y} r="5.5" fill={pt.color} />
                                    {speed <= 0.5 && pt.tag && (
                                        <text x={x} y={y - 11} textAnchor="middle" fill="#0F172A" fontSize="12" fontWeight="700">
                                            {pt.tag}
                                        </text>
                                    )}
                                </g>
                            );
                        })}
                    </g>
                </svg>
            </div>
        </div>
    );
};

export default KafkaPipelineCanvas;
