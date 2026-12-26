import React from "react";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import { PRESET_BY_ID, PRESET_GROUPS } from "../../constants/kafkaMonitorConstants.js";

const TabButton = ({ active, label, onClick }) => (
    <button
        type="button"
        onClick={onClick}
        className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            active
                ? "bg-violet-600 text-white shadow-xs shadow-violet-500/20"
                : "text-slate-500 hover:text-slate-900 hover:bg-white/70"
        }`}
    >
        {label}
    </button>
);

const OptionButton = ({ active, label, onClick, mono = false }) => (
    <button
        type="button"
        onClick={onClick}
        className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            mono ? "font-mono" : ""
        } ${
            active
                ? "bg-violet-600 text-white shadow-xs shadow-violet-500/20"
                : "border border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100"
        }`}
    >
        {label}
    </button>
);

const KafkaControlSidebar = ({
    config,
    activeTab,
    onSelectTab,
    onApplyPreset,
    onStepPreset,
    onDomainChange,
    onRateChange,
    onKeyModeChange,
    onAcksChange,
    onClusterModeChange,
    onPartitionsChange,
    onMinIsrChange,
    onToggleConsumerPause,
    onConcurrencyChange,
    onProviderChange,
    onDelayChange,
    onToggleExtraGroup,
    onInjectError,
    onToggleDlt,
}) => {
    const activeHint = PRESET_BY_ID[config.activePreset]?.hint || "";

    return (
        <div className="lg:col-span-4 min-w-0 space-y-3 text-xs">
            {/* Scenario Selector Card */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900">Kịch bản mô phỏng</span>
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={() => onStepPreset(-1)}
                            title="Kịch bản trước"
                            className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer transition"
                        >
                            <ArrowBackOutlinedIcon sx={{ fontSize: 15 }} />
                        </button>
                        <button
                            type="button"
                            onClick={() => onStepPreset(1)}
                            title="Kịch bản tiếp"
                            className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer transition"
                        >
                            <ArrowForwardOutlinedIcon sx={{ fontSize: 15 }} />
                        </button>
                    </div>
                </div>

                <select
                    value={config.activePreset || "multiFanout"}
                    onChange={(e) => onApplyPreset(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-semibold focus:outline-none focus:border-violet-500 cursor-pointer"
                >
                    {PRESET_GROUPS.map((group) => (
                        <optgroup key={group.label} label={group.label}>
                            {group.items.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.label}
                                </option>
                            ))}
                        </optgroup>
                    ))}
                </select>

                <div className="p-3 rounded-xl bg-violet-50/70 border border-violet-200/70 text-slate-700 leading-relaxed">
                    {activeHint}
                </div>
            </div>

            {/* 3-Tab Parameter Card */}
            <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
                <div className="grid grid-cols-3 border-b border-slate-200/80 bg-slate-100/70 p-1 gap-1">
                    <TabButton
                        active={activeTab === "producer"}
                        label="1. Producer"
                        onClick={() => onSelectTab("producer")}
                    />
                    <TabButton
                        active={activeTab === "broker"}
                        label="2. Broker"
                        onClick={() => onSelectTab("broker")}
                    />
                    <TabButton
                        active={activeTab === "consumer"}
                        label="3. Consumers"
                        onClick={() => onSelectTab("consumer")}
                    />
                </div>

                <div className="p-4">
                    {activeTab === "producer" && (
                        <div className="space-y-3.5">
                            <div className="space-y-1.5">
                                <div className="text-slate-500 font-semibold">Service nguồn &amp; Topic</div>
                                <div className="grid grid-cols-2 gap-1.5">
                                    <OptionButton
                                        active={config.domain === "booking"}
                                        label="booking.confirmed"
                                        onClick={() => onDomainChange("booking")}
                                    />
                                    <OptionButton
                                        active={config.domain === "payment"}
                                        label="payment.succeeded"
                                        onClick={() => onDomainChange("payment")}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex justify-between">
                                    <span className="text-slate-500 font-semibold">Tốc độ bắn (Producer Rate)</span>
                                    <span className="font-mono font-bold text-violet-600">{config.producerRate} msg/s</span>
                                </div>
                                <input
                                    type="range"
                                    min="1"
                                    max="30"
                                    step="1"
                                    value={config.producerRate}
                                    onChange={(e) => onRateChange(Number(e.target.value))}
                                    className="w-full accent-violet-600 cursor-pointer"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <div className="text-slate-500 font-semibold">Message Key Strategy</div>
                                <div className="grid grid-cols-2 gap-1.5">
                                    <OptionButton
                                        active={config.keyMode === "entityId"}
                                        label="Entity ID (Hash)"
                                        onClick={() => onKeyModeChange("entityId")}
                                    />
                                    <OptionButton
                                        active={config.keyMode === "fixed"}
                                        label="Fixed Key (Hot P)"
                                        onClick={() => onKeyModeChange("fixed")}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <div className="text-slate-500 font-semibold">Độ bền ghi (Producer acks)</div>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {["0", "1", "all"].map((ack) => (
                                        <OptionButton
                                            key={ack}
                                            mono
                                            active={config.acks === ack}
                                            label={`acks=${ack}`}
                                            onClick={() => onAcksChange(ack)}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === "broker" && (
                        <div className="space-y-3.5">
                            <div className="space-y-1.5">
                                <div className="text-slate-500 font-semibold">Cụm Broker &amp; Replication Factor</div>
                                <div className="grid grid-cols-2 gap-1.5">
                                    <OptionButton
                                        active={config.brokerCount === 1}
                                        label="1 Broker (RF=1)"
                                        onClick={() => onClusterModeChange(1)}
                                    />
                                    <OptionButton
                                        active={config.brokerCount === 3}
                                        label="3 Brokers (RF=3)"
                                        onClick={() => onClusterModeChange(3)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <div className="text-slate-500 font-semibold">Số Partition của Topic</div>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {[3, 4, 6].map((cnt) => (
                                        <OptionButton
                                            key={cnt}
                                            mono
                                            active={config.partitionCount === cnt}
                                            label={`${cnt} Partitions`}
                                            onClick={() => onPartitionsChange(cnt)}
                                        />
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <div className="text-slate-500 font-semibold">min.insync.replicas</div>
                                <div className="grid grid-cols-2 gap-1.5">
                                    {[1, 2].map((isr) => (
                                        <OptionButton
                                            key={isr}
                                            mono
                                            active={config.minIsr === isr}
                                            label={`min.isr = ${isr}`}
                                            onClick={() => onMinIsrChange(isr)}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === "consumer" && (
                        <div className="space-y-3.5">
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <span className="text-slate-500 font-semibold">Notification Threads</span>
                                    <button
                                        type="button"
                                        onClick={onToggleConsumerPause}
                                        className={`px-2.5 py-0.5 rounded-lg font-semibold border transition cursor-pointer ${
                                            config.consumerPaused
                                                ? "border-amber-300 bg-amber-50 text-amber-700"
                                                : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                                        }`}
                                    >
                                        {config.consumerPaused ? "Resume Notify" : "Pause Notify"}
                                    </button>
                                </div>
                                <div className="grid grid-cols-5 gap-1">
                                    {[1, 2, 3, 4, 6].map((n) => (
                                        <OptionButton
                                            key={n}
                                            mono
                                            active={config.concurrency === n}
                                            label={String(n)}
                                            onClick={() => onConcurrencyChange(n)}
                                        />
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <div className="text-slate-500 font-semibold">Email Provider (CM-000017)</div>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {["mock", "smtp", "brevo"].map((prov) => (
                                        <OptionButton
                                            key={prov}
                                            active={config.provider === prov}
                                            label={prov}
                                            onClick={() => onProviderChange(prov)}
                                        />
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1">
                                <div className="flex justify-between text-slate-500">
                                    <span className="font-semibold">Độ trễ xử lý / email</span>
                                    <span className="font-mono font-bold text-slate-800">{config.delayMs} ms</span>
                                </div>
                                <input
                                    type="range"
                                    min="30"
                                    max="1000"
                                    step="10"
                                    value={config.delayMs}
                                    onChange={(e) => onDelayChange(Number(e.target.value))}
                                    className="w-full accent-violet-600 cursor-pointer"
                                />
                            </div>

                            <div className="pt-2 border-t border-slate-100 space-y-2">
                                <div className="text-slate-500 font-semibold">Fan-out Consumer Groups mở rộng</div>
                                <div className="flex flex-wrap gap-3 text-slate-700 font-medium">
                                    <label className="flex items-center gap-1.5 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={config.analyticsEnabled}
                                            onChange={(e) => onToggleExtraGroup("analytics", e.target.checked)}
                                            className="accent-violet-600"
                                        />
                                        <span>Analytics BI</span>
                                    </label>
                                    <label className="flex items-center gap-1.5 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={config.txnEnabled}
                                            onChange={(e) => onToggleExtraGroup("txn", e.target.checked)}
                                            className="accent-violet-600"
                                        />
                                        <span>Txn Ledger</span>
                                    </label>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Always-Visible Quick Fault & Resilience Actions */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-xs flex items-center justify-between gap-2">
                <button
                    type="button"
                    onClick={() => onInjectError(1)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold border border-rose-300 bg-rose-50/60 text-rose-600 hover:bg-rose-100/70 transition cursor-pointer"
                >
                    <WarningAmberOutlinedIcon sx={{ fontSize: 15 }} />
                    <span>Gây lỗi 1 Message</span>
                </button>
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
                    <input
                        type="checkbox"
                        checked={config.dltEnabled}
                        onChange={(e) => onToggleDlt(e.target.checked)}
                        className="accent-violet-600"
                    />
                    <span>Bật DLT Guard</span>
                </label>
            </div>
        </div>
    );
};

export default KafkaControlSidebar;
