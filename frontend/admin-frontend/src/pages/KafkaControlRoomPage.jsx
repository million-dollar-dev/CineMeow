import React, { useCallback, useEffect, useRef, useState } from "react";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import StopRoundedIcon from "@mui/icons-material/StopRounded";
import SkipNextOutlinedIcon from "@mui/icons-material/SkipNextOutlined";
import BoltOutlinedIcon from "@mui/icons-material/BoltOutlined";
import RestartAltOutlinedIcon from "@mui/icons-material/RestartAltOutlined";
import HubOutlinedIcon from "@mui/icons-material/HubOutlined";
import CloudOffOutlinedIcon from "@mui/icons-material/CloudOffOutlined";

import KafkaControlSidebar from "../components/Monitor/KafkaControlSidebar.jsx";
import KafkaPipelineCanvas from "../components/Monitor/KafkaPipelineCanvas.jsx";
import KafkaTelemetryStrip from "../components/Monitor/KafkaTelemetryStrip.jsx";
import {
    KAFKA_DOMAINS,
    PRESET_BY_ID,
    PRESET_LIST,
    SPEED_OPTIONS,
} from "../constants/kafkaMonitorConstants.js";

const slotPos = (x, idx, total, top = 74, bottom = 396) => {
    if (total === 1) return { x, y: Math.round((top + bottom) / 2) };
    const step = (bottom - top) / (total - 1);
    return { x, y: Math.round(top + idx * step) };
};

const buildPartitions = (partitionCount, brokers, prev = []) => {
    const onlineBrokers = brokers.filter((b) => b.online).map((b) => b.id);
    const rf = brokers.length === 1 ? 1 : 3;
    const h = partitionCount <= 3 ? 64 : partitionCount === 4 ? 54 : 40;

    return Array.from({ length: partitionCount }, (_, i) => {
        const old = prev[i];
        const pos = slotPos(446, i, partitionCount, 88, 392);
        let leaderBroker = -1;
        let isrCount = 0;
        let offline = true;

        if (onlineBrokers.length > 0) {
            const preferred = i % brokers.length;
            const prefOnline = brokers.find((b) => b.id === preferred)?.online;
            leaderBroker = prefOnline ? preferred : onlineBrokers[i % onlineBrokers.length];
            isrCount = Math.min(rf, onlineBrokers.length);
            offline = false;
        }

        return {
            id: i,
            endOffset: old ? old.endOffset : 0,
            committedNotifyOffset: old ? old.committedNotifyOffset : 0,
            queueNotify: old ? [...old.queueNotify] : [],
            blockedUntil: old ? old.blockedUntil : 0,
            blockedMsg: old ? old.blockedMsg : null,
            leaderBroker,
            isrCount,
            offline,
            pos,
            h,
        };
    });
};

const buildWorkers = (concurrency, partitionCount, consumerPaused) => {
    const h = concurrency <= 3 ? 42 : concurrency === 4 ? 36 : 27;
    const workers = Array.from({ length: concurrency }, (_, w) => ({
        id: w,
        partitions: [],
        busy: false,
        finishAtSim: 0,
        activePartId: -1,
        activeOffset: 0,
        currentBooking: null,
        status: consumerPaused ? "PAUSED" : "IDLE",
        blocked: false,
        h,
        pos: slotPos(588, w, concurrency, 94, 248),
    }));

    for (let p = 0; p < partitionCount; p++) {
        workers[p % concurrency].partitions.push(p);
    }
    for (const w of workers) {
        if (w.partitions.length === 0) {
            w.status = "IDLE (NO PART)";
        }
    }
    return workers;
};

const createInitialEngine = () => {
    const brokers = [{ id: 0, online: true }];
    return {
        running: true,
        speed: 1,
        simTime: 0,
        lastFrameAt: 0,
        lastProduceSimTime: -1000,
        activePreset: "multiFanout",
        domain: "booking",
        producerRate: 6,
        keyMode: "entityId",
        acks: "all",
        brokerCount: 1,
        brokers,
        partitionCount: 3,
        replicationFactor: 1,
        minIsr: 1,
        consumerPaused: false,
        concurrency: 3,
        delayMs: 50,
        provider: "mock",
        dltEnabled: false,
        failRemaining: 0,
        analyticsEnabled: true,
        txnEnabled: true,
        analyticsCommitted: 0,
        analyticsBusyUntilSim: 0,
        analyticsLastMsg: "-",
        txnCommitted: 0,
        txnBusyUntilSim: 0,
        txnLastMsg: "-",
        produced: 0,
        consumedNotify: 0,
        rejected: 0,
        seq: 1000,
        particleSeq: 1,
        lastEnvelope: {
            key: "BK-1001",
            partition: 0,
            payloadLine1: "BookingId: BK-1001",
            payloadLine2: "seats: H1,H2 • 295k",
        },
        partitions: buildPartitions(3, brokers),
        workers: buildWorkers(3, 3, false),
        particles: [],
        logs: [],
    };
};

const toSnapshot = (eng) => ({
    running: eng.running,
    speed: eng.speed,
    domain: eng.domain,
    producerRate: eng.producerRate,
    keyMode: eng.keyMode,
    acks: eng.acks,
    brokerCount: eng.brokerCount,
    brokers: eng.brokers.map((b) => ({ ...b })),
    partitionCount: eng.partitionCount,
    replicationFactor: eng.replicationFactor,
    minIsr: eng.minIsr,
    consumerPaused: eng.consumerPaused,
    concurrency: eng.concurrency,
    provider: eng.provider,
    produced: eng.produced,
    consumedNotify: eng.consumedNotify,
    rejected: eng.rejected,
    analyticsGroup: {
        enabled: eng.analyticsEnabled,
        committed: eng.analyticsCommitted,
        isBusy: eng.analyticsBusyUntilSim > eng.simTime,
        lastMsg: eng.analyticsLastMsg,
    },
    txnGroup: {
        enabled: eng.txnEnabled,
        committed: eng.txnCommitted,
        isBusy: eng.txnBusyUntilSim > eng.simTime,
        lastMsg: eng.txnLastMsg,
    },
    lastEnvelope: { ...eng.lastEnvelope },
    partitions: eng.partitions.map((p) => ({
        ...p,
        queueNotify: [...p.queueNotify],
    })),
    workers: eng.workers.map((w) => ({ ...w })),
    particles: eng.particles.map((pt) => ({ ...pt })),
    logs: [...eng.logs],
});

const toSidebarConfig = (eng) => ({
    activePreset: eng.activePreset,
    domain: eng.domain,
    producerRate: eng.producerRate,
    keyMode: eng.keyMode,
    acks: eng.acks,
    brokerCount: eng.brokerCount,
    partitionCount: eng.partitionCount,
    minIsr: eng.minIsr,
    consumerPaused: eng.consumerPaused,
    concurrency: eng.concurrency,
    delayMs: eng.delayMs,
    provider: eng.provider,
    analyticsEnabled: eng.analyticsEnabled,
    txnEnabled: eng.txnEnabled,
    dltEnabled: eng.dltEnabled,
});

const KafkaControlRoomPage = () => {
    const [mode, setMode] = useState("sandbox");
    const [activeTab, setActiveTab] = useState("consumer");
    const engineRef = useRef(null);
    if (!engineRef.current) {
        engineRef.current = createInitialEngine();
    }

    const burstTimeoutsRef = useRef([]);
    const [snapshot, setSnapshot] = useState(() => toSnapshot(engineRef.current));
    const [sidebarConfig, setSidebarConfig] = useState(() => toSidebarConfig(engineRef.current));

    const pushLog = useCallback((eng, text, tone = "normal") => {
        const ts = new Date().toTimeString().slice(0, 8);
        eng.logs = [{ ts, text, tone }, ...eng.logs].slice(0, 3);
    }, []);

    const syncUi = useCallback(() => {
        const eng = engineRef.current;
        setSnapshot(toSnapshot(eng));
        setSidebarConfig(toSidebarConfig(eng));
    }, []);

    const spawnParticle = useCallback((eng, x1, y1, x2, y2, duration, color, tag, onDone) => {
        eng.particleSeq += 1;
        eng.particles.push({
            id: eng.particleSeq,
            x1,
            y1,
            x2,
            y2,
            progress: 0,
            duration,
            color,
            tag,
            onDone,
        });
    }, []);

    const isWriteAllowed = useCallback((eng, part) => {
        if (part.offline || part.leaderBroker === -1) return false;
        if (eng.acks === "all" && part.isrCount < eng.minIsr) return false;
        return true;
    }, []);

    const dispatchExtraGroups = useCallback(
        (eng, part, msgKey) => {
            if (eng.analyticsEnabled) {
                spawnParticle(eng, part.pos.x + 96, part.pos.y, 576, 313, 240, "#0284C7", msgKey, () => {
                    eng.analyticsCommitted += 1;
                    eng.analyticsLastMsg = msgKey;
                    eng.analyticsBusyUntilSim = eng.simTime + 120;
                });
            }
            if (eng.txnEnabled) {
                spawnParticle(eng, part.pos.x + 96, part.pos.y, 576, 383, 260, "#a86f0c", msgKey, () => {
                    eng.txnCommitted += 1;
                    eng.txnLastMsg = msgKey;
                    eng.txnBusyUntilSim = eng.simTime + 140;
                });
            }
        },
        [spawnParticle]
    );

    const produceOne = useCallback(() => {
        const eng = engineRef.current;
        const cfg = KAFKA_DOMAINS[eng.domain];
        eng.seq += 1;
        const msgKey = eng.keyMode === "fixed" ? cfg.fixedKey : `${cfg.keyPrefix}${eng.seq}`;
        const pIdx =
            eng.keyMode === "fixed" ? (eng.partitionCount > 1 ? 1 : 0) : eng.seq % eng.partitionCount;
        const part = eng.partitions[pIdx];

        eng.lastEnvelope = {
            key: msgKey,
            partition: pIdx,
            payloadLine1: eng.domain === "booking" ? `BookingId: ${cfg.keyPrefix}${eng.seq}` : `PayId: ${cfg.keyPrefix}${eng.seq}`,
            payloadLine2: eng.domain === "booking" ? "seats: H1,H2 • 295k" : "VNPAY • status: PAID",
        };

        if (!isWriteAllowed(eng, part)) {
            eng.rejected += 1;
            const reason = part.offline
                ? "LeaderNotAvailable"
                : `NotEnoughReplicas (ISR=${part.isrCount} < min.isr=${eng.minIsr})`;
            pushLog(eng, `[REJECTED] Key=${msgKey} -> P${pIdx}: ${reason}`, "error");
            spawnParticle(eng, 140, 232, 162, 232, 160, "#c4242a", "ERR", null);
            return;
        }

        eng.produced += 1;
        const ackDelay = eng.acks === "0" ? 140 : eng.acks === "1" ? 230 : 310;

        spawnParticle(eng, 140, 232, 162, 232, 150, "#1d5fbf", msgKey, () => {
            spawnParticle(eng, 320, 232, part.pos.x - 96, part.pos.y, ackDelay, "#1d5fbf", `P${pIdx}`, () => {
                part.endOffset += 1;
                part.queueNotify.push({ msgKey, offset: part.endOffset });
                dispatchExtraGroups(eng, part, msgKey);
            });
        });
    }, [dispatchExtraGroups, isWriteAllowed, pushLog, spawnParticle]);

    // Unified 30fps simulation loop (setInterval avoids rAF throttling & halves React render load)
    useEffect(() => {
        if (mode !== "sandbox") return undefined;

        const engInit = engineRef.current;
        engInit.lastFrameAt = performance.now();
        if (engInit.running && engInit.produced === 0) {
            engInit.lastProduceSimTime = engInit.simTime;
            produceOne();
            setSnapshot(toSnapshot(engInit));
        }

        const timerId = setInterval(() => {
            const eng = engineRef.current;
            const now = performance.now();
            const rawDt = eng.lastFrameAt ? Math.min(80, Math.max(1, now - eng.lastFrameAt)) : 33;
            eng.lastFrameAt = now;
            eng.simTime += rawDt * eng.speed;

            if (eng.running) {
                const intervalSim = Math.max(33, 1000 / eng.producerRate);
                if (eng.simTime - eng.lastProduceSimTime >= intervalSim) {
                    eng.lastProduceSimTime = eng.simTime;
                    produceOne();
                }
            }

            if (!eng.consumerPaused) {
                const simNow = eng.simTime;
                for (const worker of eng.workers) {
                    if (worker.busy && worker.finishAtSim > 0 && simNow >= worker.finishAtSim) {
                        const donePart = eng.partitions[worker.activePartId];
                        if (donePart) donePart.committedNotifyOffset = worker.activeOffset;
                        eng.consumedNotify += 1;
                        pushLog(
                            eng,
                            `[NOTIFY:${eng.provider}] ${worker.currentBooking} P${worker.activePartId}@${worker.activeOffset} -> Consumer#${worker.id}`
                        );
                        worker.busy = false;
                        worker.finishAtSim = 0;
                        worker.activePartId = -1;
                        worker.currentBooking = null;
                        worker.status = eng.consumerPaused ? "PAUSED" : "IDLE";
                    }
                }

                for (const worker of eng.workers) {
                    if (worker.busy || worker.partitions.length === 0) continue;

                    let picked = null;
                    for (const pIdx of worker.partitions) {
                        const p = eng.partitions[pIdx];
                        if (!p || p.offline) continue;
                        if (p.blockedUntil > simNow) {
                            worker.status = `RETRY P${pIdx}`;
                            worker.blocked = true;
                            continue;
                        }
                        if (p.blockedUntil !== 0 && p.blockedUntil <= simNow) {
                            p.blockedUntil = 0;
                            p.blockedMsg = null;
                            worker.blocked = false;
                        }
                        if (p.queueNotify.length > 0) {
                            picked = p;
                            break;
                        }
                    }

                    if (!picked) {
                        if (!worker.blocked) worker.status = "IDLE";
                        continue;
                    }

                    const msg = picked.queueNotify[0];
                    if (eng.failRemaining > 0) {
                        eng.failRemaining -= 1;
                        if (eng.dltEnabled) {
                            picked.queueNotify.shift();
                            picked.committedNotifyOffset = msg.offset;
                            pushLog(
                                eng,
                                `[DLT] ${msg.msgKey} P${picked.id} -> ${KAFKA_DOMAINS[eng.domain].topic}.DLT`,
                                "error"
                            );
                            continue;
                        }
                        picked.blockedUntil = simNow + 3000;
                        picked.blockedMsg = msg.msgKey;
                        worker.status = `RETRY P${picked.id}`;
                        worker.blocked = true;
                        pushLog(eng, `[STUCK] ${msg.msgKey} P${picked.id} blocked 3s (no DLT)`, "error");
                        continue;
                    }

                    picked.queueNotify.shift();
                    worker.busy = true;
                    worker.finishAtSim = 0;
                    worker.activePartId = picked.id;
                    worker.activeOffset = msg.offset;
                    worker.blocked = false;
                    worker.currentBooking = msg.msgKey;
                    worker.status = `P${picked.id} -> ${eng.provider}`;

                    spawnParticle(eng, picked.pos.x + 96, picked.pos.y, worker.pos.x, worker.pos.y, 260, "#1e7b4f", msg.msgKey, () => {
                        worker.finishAtSim = eng.simTime + eng.delayMs;
                    });
                }
            }

            const nextParticles = [];
            const completedCallbacks = [];
            for (const pt of eng.particles) {
                pt.progress = Math.min(1, pt.progress + (rawDt * eng.speed) / pt.duration);
                if (pt.progress < 1) {
                    nextParticles.push(pt);
                } else if (pt.onDone) {
                    completedCallbacks.push(pt.onDone);
                }
            }
            eng.particles = nextParticles;
            for (const onDone of completedCallbacks) {
                onDone();
            }

            setSnapshot(toSnapshot(eng));
        }, 33);

        return () => clearInterval(timerId);
    }, [mode, produceOne, pushLog, spawnParticle]);

    useEffect(() => {
        return () => {
            burstTimeoutsRef.current.forEach(clearTimeout);
        };
    }, []);

    // Control Handlers
    const handleToggleRun = () => {
        const eng = engineRef.current;
        eng.running = !eng.running;
        eng.lastProduceSimTime = eng.simTime;
        if (eng.running) {
            produceOne();
            pushLog(eng, `[MACHINE] Running @ ${eng.producerRate} msg/s (${eng.speed}x)`);
        } else {
            pushLog(eng, "[MACHINE] Stopped");
        }
        syncUi();
    };

    const handleSingleStep = () => {
        const eng = engineRef.current;
        produceOne();
        pushLog(eng, `[STEP] Emitted ${eng.lastEnvelope.key} -> P${eng.lastEnvelope.partition}`);
        syncUi();
    };

    const handleBurst = (count) => {
        const eng = engineRef.current;
        for (let i = 0; i < count; i++) {
            const tid = setTimeout(() => produceOne(), Math.round((i * 28) / eng.speed));
            burstTimeoutsRef.current.push(tid);
        }
        pushLog(eng, `[PRODUCER:${KAFKA_DOMAINS[eng.domain].producerName}] Burst ${count} events`);
        syncUi();
    };

    const handleReset = () => {
        burstTimeoutsRef.current.forEach(clearTimeout);
        burstTimeoutsRef.current = [];
        const eng = engineRef.current;
        eng.produced = 0;
        eng.consumedNotify = 0;
        eng.rejected = 0;
        eng.failRemaining = 0;
        eng.analyticsCommitted = 0;
        eng.analyticsLastMsg = "-";
        eng.txnCommitted = 0;
        eng.txnLastMsg = "-";
        eng.particles = [];
        eng.logs = [];
        eng.brokers = eng.brokers.map((b) => ({ ...b, online: true }));
        eng.partitions = buildPartitions(eng.partitionCount, eng.brokers);
        eng.workers = buildWorkers(eng.concurrency, eng.partitionCount, eng.consumerPaused);
        syncUi();
    };

    const setClusterInternal = (eng, count) => {
        eng.brokerCount = count;
        eng.brokers = Array.from({ length: count }, (_, id) => ({ id, online: true }));
        eng.replicationFactor = count === 1 ? 1 : 3;
        if (count === 1 && eng.minIsr > 1) eng.minIsr = 1;
        eng.partitions = buildPartitions(eng.partitionCount, eng.brokers, eng.partitions);
    };

    const handleApplyPreset = (presetId) => {
        const eng = engineRef.current;
        const meta = PRESET_BY_ID[presetId];
        if (!meta) return;

        eng.activePreset = presetId;
        eng.failRemaining = 0;
        eng.partitions.forEach((p) => {
            p.blockedUntil = 0;
            p.blockedMsg = null;
        });
        setActiveTab(meta.tab);

        // Reset baseline defaults before applying scenario overrides
        eng.domain = "booking";
        eng.keyMode = "entityId";
        eng.acks = "all";
        eng.minIsr = 1;
        eng.partitionCount = 3;
        eng.consumerPaused = false;
        eng.concurrency = 3;
        eng.provider = "mock";
        eng.delayMs = 50;
        eng.analyticsEnabled = true;
        eng.txnEnabled = true;
        eng.dltEnabled = false;
        eng.producerRate = 8;
        setClusterInternal(eng, 1);

        if (presetId === "local") {
            eng.analyticsEnabled = false;
            eng.txnEnabled = false;
            eng.producerRate = 6;
        } else if (presetId === "paymentFlow") {
            eng.domain = "payment";
            setClusterInternal(eng, 3);
            eng.minIsr = 2;
        } else if (presetId === "clusterHa") {
            setClusterInternal(eng, 3);
            eng.minIsr = 2;
        } else if (presetId === "killOneBroker") {
            setClusterInternal(eng, 3);
            eng.minIsr = 2;
            eng.brokers[0].online = false;
        } else if (presetId === "quorumBroken") {
            setClusterInternal(eng, 3);
            eng.minIsr = 2;
            eng.brokers[0].online = false;
            eng.brokers[1].online = false;
        } else if (presetId === "acksZero") {
            setClusterInternal(eng, 3);
            eng.minIsr = 2;
            eng.acks = "0";
            eng.producerRate = 20;
            eng.brokers[0].online = false;
            eng.brokers[1].online = false;
        } else if (presetId === "hotPartition") {
            eng.keyMode = "fixed";
            eng.analyticsEnabled = false;
            eng.txnEnabled = false;
            eng.producerRate = 12;
        } else if (presetId === "notifyLagFanout") {
            eng.consumerPaused = true;
            eng.producerRate = 10;
        } else if (presetId === "idleThread") {
            eng.concurrency = 4;
            eng.txnEnabled = false;
        } else if (presetId === "scaleSix") {
            eng.partitionCount = 6;
            eng.concurrency = 6;
            eng.producerRate = 18;
            setClusterInternal(eng, 3);
            eng.minIsr = 2;
        } else if (presetId === "poisonNoDlt") {
            eng.provider = "brevo";
            eng.delayMs = 520;
            eng.txnEnabled = false;
            eng.producerRate = 6;
            eng.failRemaining = 1;
        } else if (presetId === "poisonWithDlt") {
            eng.dltEnabled = true;
            eng.failRemaining = 3;
        }

        eng.partitions = buildPartitions(eng.partitionCount, eng.brokers, eng.partitions);
        eng.workers = buildWorkers(eng.concurrency, eng.partitionCount, eng.consumerPaused);

        if (!eng.running) {
            eng.running = true;
            eng.lastProduceSimTime = eng.simTime;
            produceOne();
        }
        pushLog(eng, `[SCENARIO] Loaded: ${meta.label}`);
        syncUi();
    };

    const handleStepPreset = (delta) => {
        const idx = PRESET_LIST.findIndex((p) => p.id === sidebarConfig.activePreset);
        const nextIdx = (idx + delta + PRESET_LIST.length) % PRESET_LIST.length;
        handleApplyPreset(PRESET_LIST[nextIdx].id);
    };

    const kpis = [
        { label: "Produced", value: snapshot.produced, color: "text-[#131416]" },
        { label: "Notify Sent", value: snapshot.consumedNotify, color: "text-[#1e7b4f]" },
        { label: "Analytics BI", value: snapshot.analyticsGroup.committed, color: "text-[#0284c7]" },
        { label: "Txn Ledger", value: snapshot.txnGroup.committed, color: "text-[#a86f0c]" },
        { label: "Rejected", value: snapshot.rejected, color: "text-[#c4242a]" },
    ];

    const activeGroupsCount =
        1 + (snapshot.analyticsGroup.enabled ? 1 : 0) + (snapshot.txnGroup.enabled ? 1 : 0);

    return (
        <div className="space-y-4">
            {/* Top Toolbar Card (Mode Switcher + Transport + Speed) */}
            <div className="bg-white border border-[#e8eaec] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 min-w-0">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-lg bg-[#eef4fc] text-[#1d5fbf] flex items-center justify-center shrink-0">
                            <HubOutlinedIcon sx={{ fontSize: 20 }} />
                        </div>
                        <h1 className="text-sm font-bold text-[#131416] tracking-tight whitespace-nowrap">
                            Kafka Control Room
                        </h1>
                    </div>
                    <div className="flex items-center gap-1 bg-[#f4f6f8] p-1 rounded-lg border border-[#e8eaec] text-xs">
                        <button
                            type="button"
                            onClick={() => setMode("sandbox")}
                            className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                                mode === "sandbox"
                                    ? "bg-white text-[#1d5fbf] border border-[#e8eaec]"
                                    : "text-[#5d5f60] hover:text-[#131416]"
                            }`}
                        >
                            Sandbox Simulator
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode("live")}
                            className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                                mode === "live"
                                    ? "bg-white text-[#1d5fbf] border border-[#e8eaec]"
                                    : "text-[#5d5f60] hover:text-[#131416]"
                            }`}
                        >
                            Live Cluster (Phase 2)
                        </button>
                    </div>
                </div>

                {mode === "sandbox" && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <div className="flex items-center gap-0.5 bg-[#f4f6f8] border border-[#e8eaec] rounded-lg p-1">
                            <span className="px-1.5 text-[#5d5f60] font-medium">Speed</span>
                            {SPEED_OPTIONS.map((sp) => (
                                <button
                                    key={sp}
                                    type="button"
                                    onClick={() => {
                                        engineRef.current.speed = sp;
                                        pushLog(engineRef.current, `[SPEED] Simulation -> ${sp}x`);
                                        syncUi();
                                    }}
                                    className={`px-2 py-1 rounded-md tabular-nums font-semibold transition-colors cursor-pointer ${
                                        snapshot.speed === sp
                                            ? "bg-[#1d5fbf] text-white"
                                            : "text-[#5d5f60] hover:text-[#131416]"
                                    }`}
                                >
                                    {sp}x
                                </button>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={handleToggleRun}
                            className={`h-8 px-3.5 rounded-md font-semibold text-white transition-colors flex items-center gap-1 cursor-pointer ${
                                snapshot.running
                                    ? "bg-[#c4242a] hover:bg-[#a61c22]"
                                    : "bg-[#1e7b4f] hover:bg-[#17633f]"
                            }`}
                        >
                            {snapshot.running ? (
                                <>
                                    <StopRoundedIcon sx={{ fontSize: 17 }} />
                                    <span>Stop</span>
                                </>
                            ) : (
                                <>
                                    <PlayArrowRoundedIcon sx={{ fontSize: 17 }} />
                                    <span>Run</span>
                                </>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={handleSingleStep}
                            className="h-8 px-2.5 rounded-md font-semibold border border-[#1d5fbf]/30 bg-[#eef4fc] text-[#1d5fbf] hover:bg-[#dceafa] transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                            <SkipNextOutlinedIcon sx={{ fontSize: 16 }} />
                            <span>+1 Step</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => handleBurst(15)}
                            className="h-8 px-2.5 rounded-md font-semibold bg-[#1d5fbf] text-white hover:bg-[#174ca0] transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                            <BoltOutlinedIcon sx={{ fontSize: 16 }} />
                            <span>+Burst 15</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleReset}
                            className="h-8 px-2.5 rounded-md font-semibold border border-[#e8eaec] bg-white text-[#5d5f60] hover:bg-[#f4f6f8] transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                            <RestartAltOutlinedIcon sx={{ fontSize: 16 }} />
                            <span>Reset</span>
                        </button>
                    </div>
                )}
            </div>

            {mode === "live" ? (
                <div className="bg-white border border-[#e8eaec] rounded-lg p-8 text-center max-w-2xl mx-auto space-y-3">
                    <div className="w-12 h-12 rounded-lg bg-[#eef4fc] text-[#1d5fbf] flex items-center justify-center mx-auto">
                        <CloudOffOutlinedIcon sx={{ fontSize: 26 }} />
                    </div>
                    <h2 className="text-base font-bold text-[#131416]">
                        Live Cluster Mode sẽ được kích hoạt ở Phase 2 (CM-000024)
                    </h2>
                    <p className="text-xs text-[#5d5f60] leading-relaxed">
                        Phase 1 tập trung hoàn thiện giao diện Admin Monitor và Sandbox Simulator. Ở Phase 2, màn hình này sẽ kết nối qua SSE tới{" "}
                        <code className="px-1.5 py-0.5 rounded bg-[#f4f6f8] border border-[#e8eaec] text-[#131416]">
                            notification-service
                        </code>{" "}
                        và{" "}
                        <code className="px-1.5 py-0.5 rounded bg-[#f4f6f8] border border-[#e8eaec] text-[#131416]">
                            booking-service
                        </code>{" "}
                        để hiển thị Offset / LAG / Broker thật và điều khiển Pause, Concurrency, Email Provider trực tiếp.
                    </p>
                    <button
                        type="button"
                        onClick={() => setMode("sandbox")}
                        className="h-8 px-4 rounded-md bg-[#1d5fbf] text-white text-xs font-semibold hover:bg-[#174ca0] transition-colors cursor-pointer"
                    >
                        Quay lại Sandbox Simulator
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    <KafkaControlSidebar
                        config={sidebarConfig}
                        activeTab={activeTab}
                        onSelectTab={setActiveTab}
                        onApplyPreset={handleApplyPreset}
                        onStepPreset={handleStepPreset}
                        onDomainChange={(domain) => {
                            engineRef.current.domain = domain;
                            syncUi();
                        }}
                        onRateChange={(rate) => {
                            engineRef.current.producerRate = rate;
                            syncUi();
                        }}
                        onKeyModeChange={(keyMode) => {
                            engineRef.current.keyMode = keyMode;
                            syncUi();
                        }}
                        onAcksChange={(acks) => {
                            engineRef.current.acks = acks;
                            syncUi();
                        }}
                        onClusterModeChange={(count) => {
                            setClusterInternal(engineRef.current, count);
                            syncUi();
                        }}
                        onPartitionsChange={(cnt) => {
                            const eng = engineRef.current;
                            eng.partitionCount = cnt;
                            eng.partitions = buildPartitions(cnt, eng.brokers, eng.partitions);
                            eng.workers = buildWorkers(eng.concurrency, cnt, eng.consumerPaused);
                            syncUi();
                        }}
                        onMinIsrChange={(isr) => {
                            const eng = engineRef.current;
                            if (eng.brokerCount === 1 && isr > 1) {
                                setClusterInternal(eng, 3);
                            }
                            eng.minIsr = isr;
                            syncUi();
                        }}
                        onToggleConsumerPause={() => {
                            const eng = engineRef.current;
                            eng.consumerPaused = !eng.consumerPaused;
                            eng.workers = buildWorkers(eng.concurrency, eng.partitionCount, eng.consumerPaused);
                            syncUi();
                        }}
                        onConcurrencyChange={(n) => {
                            const eng = engineRef.current;
                            eng.concurrency = n;
                            eng.workers = buildWorkers(n, eng.partitionCount, eng.consumerPaused);
                            pushLog(eng, `[REBALANCE] Notify concurrency -> ${n}`);
                            syncUi();
                        }}
                        onProviderChange={(prov) => {
                            const defaults = { mock: 50, smtp: 250, brevo: 520 };
                            const eng = engineRef.current;
                            eng.provider = prov;
                            eng.delayMs = defaults[prov] || 50;
                            pushLog(eng, `[STRATEGY] EmailProviderStrategy -> ${prov}`);
                            syncUi();
                        }}
                        onDelayChange={(ms) => {
                            engineRef.current.delayMs = ms;
                            syncUi();
                        }}
                        onToggleExtraGroup={(groupKey, enabled) => {
                            const eng = engineRef.current;
                            if (groupKey === "analytics") eng.analyticsEnabled = enabled;
                            if (groupKey === "txn") eng.txnEnabled = enabled;
                            syncUi();
                        }}
                        onInjectError={(cnt) => {
                            engineRef.current.failRemaining += cnt;
                            pushLog(engineRef.current, `[FAULT] Armed error on next ${cnt} message(s)`, "warn");
                            syncUi();
                        }}
                        onToggleDlt={(enabled) => {
                            engineRef.current.dltEnabled = enabled;
                            syncUi();
                        }}
                    />

                    <div className="lg:col-span-8 min-w-0 space-y-3">
                        {/* 5 Compact KPI Cards */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                            {kpis.map((kpi) => (
                                <div
                                    key={kpi.label}
                                    className="bg-white border border-[#e8eaec] rounded-lg px-3.5 py-2.5"
                                >
                                    <div className="text-[#5d5f60] font-medium">{kpi.label}</div>
                                    <div className={`text-lg font-bold tabular-nums mt-0.5 ${kpi.color}`}>
                                        {kpi.value}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <KafkaPipelineCanvas
                            snapshot={snapshot}
                            onToggleBroker={(brokerId) => {
                                const eng = engineRef.current;
                                eng.brokers = eng.brokers.map((b) =>
                                    b.id === brokerId ? { ...b, online: !b.online } : b
                                );
                                eng.partitions = buildPartitions(eng.partitionCount, eng.brokers, eng.partitions);
                                const target = eng.brokers.find((b) => b.id === brokerId);
                                pushLog(
                                    eng,
                                    `[BROKER] B${brokerId} -> ${target?.online ? "ONLINE" : "DOWN"}`,
                                    target?.online ? "normal" : "warn"
                                );
                                syncUi();
                            }}
                        />

                        <KafkaTelemetryStrip
                            logs={snapshot.logs}
                            concurrency={snapshot.concurrency}
                            activeGroups={activeGroupsCount}
                            speed={snapshot.speed}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default KafkaControlRoomPage;
