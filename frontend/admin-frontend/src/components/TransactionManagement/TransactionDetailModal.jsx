import React, { useState } from "react";
import { Dialog, Tooltip } from "@mui/material";
import dayjs from "dayjs";

// Icons
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import CurrencyExchangeOutlinedIcon from "@mui/icons-material/CurrencyExchangeOutlined";
import SyncOutlinedIcon from "@mui/icons-material/SyncOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import TheatersOutlinedIcon from "@mui/icons-material/TheatersOutlined";
import CodeOutlinedIcon from "@mui/icons-material/CodeOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";

// Components & Constants
import StatusChip from "../StatusChip.jsx";
import {
    TRANSACTION_STATUS_CONFIG,
    PAYMENT_GATEWAYS,
    TRANSACTION_TYPES,
} from "../../constants/transactionConstants.js";
import { MEMBERSHIP_TIERS } from "../../constants/accountConstants.js";

export default function TransactionDetailModal({
    open,
    onClose,
    transaction,
    onRecheckGateway,
    onOpenRefund,
}) {
    const [activeTab, setActiveTab] = useState("OVERVIEW"); // "OVERVIEW" | "GATEWAY_LOGS" | "TIMELINE"
    const [copiedKey, setCopiedKey] = useState(null);

    if (!transaction) return null;

    const gatewayConfig = PAYMENT_GATEWAYS[transaction.gateway] || {
        label: transaction.gateway,
        shortLabel: transaction.gateway,
        badgeClass: "bg-[#f4f6f8] text-[#5d5f60] border-[#e8eaec]",
    };
    const typeConfig = TRANSACTION_TYPES[transaction.type] || TRANSACTION_TYPES.PAYMENT;

    const formatCurrency = (amount) => {
        return (amount || 0).toLocaleString("vi-VN") + " ₫";
    };

    const handleCopy = (text, key) => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 2000);
    };

    const getCustomerTier = (tierCode) => {
        const key = String(tierCode || "STANDARD").toUpperCase();
        if (key === "DIAMOND" || key === "PLATINUM") return MEMBERSHIP_TIERS.PLATINUM;
        if (key === "GOLD") return MEMBERSHIP_TIERS.GOLD;
        if (key === "SILVER") return MEMBERSHIP_TIERS.SILVER;
        return MEMBERSHIP_TIERS.STANDARD;
    };

    const customerTier = getCustomerTier(transaction.customer?.tier);
    const customerInitials = transaction.customer?.name
        ? transaction.customer.name
              .split(" ")
              .filter(Boolean)
              .slice(-2)
              .map((w) => w[0])
              .join("")
              .toUpperCase()
        : "KH";

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="md"
            fullWidth
            slotProps={{
                paper: {
                    elevation: 0,
                    sx: {
                        borderRadius: "12px",
                        overflow: "hidden",
                        background: "#ffffff",
                        border: "1px solid #e8eaec",
                        maxHeight: "92vh",
                        display: "flex",
                        flexDirection: "column",
                    },
                },
            }}
        >
            {/* 1. MODAL HEADER (AdminModalHeader spec) */}
            <div className="px-6 py-4 border-b border-[#f0f1f2] flex items-center justify-between bg-white shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#f4f6f8] text-[#1d5fbf] flex items-center justify-center shrink-0">
                        <AccountBalanceWalletOutlinedIcon sx={{ fontSize: 20 }} />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-base font-semibold text-[#131416] tracking-tight truncate">
                                Chi tiết giao dịch &amp; quyết toán
                            </h2>
                            <code className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#f4f6f8] text-[#131416] border border-[#e8eaec] shrink-0">
                                {transaction.txnCode}
                            </code>
                            <StatusChip status={transaction.status} configs={TRANSACTION_STATUS_CONFIG} />
                        </div>
                        <p className="text-xs text-[#5d5f60] mt-0.5 truncate tabular-nums">
                            Khởi tạo lúc: {dayjs(transaction.createdAt).format("HH:mm:ss - DD/MM/YYYY")}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    className="w-8 h-8 rounded-md hover:bg-[#ebedee] text-[#5d5f60] hover:text-[#131416] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    title="Đóng cửa sổ"
                    aria-label="Đóng cửa sổ"
                >
                    <CloseOutlinedIcon sx={{ fontSize: 18 }} />
                </button>
            </div>

            {/* Navigation Tabs */}
            <div className="px-6 border-b border-[#f0f1f2] bg-white flex items-center gap-5 shrink-0">
                <button
                    type="button"
                    onClick={() => setActiveTab("OVERVIEW")}
                    className={`flex items-center gap-2 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                        activeTab === "OVERVIEW"
                            ? "border-[#1d5fbf] text-[#1d5fbf]"
                            : "border-transparent text-[#5d5f60] hover:text-[#131416]"
                    }`}
                >
                    <ReceiptLongOutlinedIcon sx={{ fontSize: 16 }} />
                    <span>Tổng quan giao dịch</span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab("GATEWAY_LOGS")}
                    className={`flex items-center gap-2 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                        activeTab === "GATEWAY_LOGS"
                            ? "border-[#1d5fbf] text-[#1d5fbf]"
                            : "border-transparent text-[#5d5f60] hover:text-[#131416]"
                    }`}
                >
                    <CodeOutlinedIcon sx={{ fontSize: 16 }} />
                    <span>Kỹ thuật cổng (IPN / Webhook)</span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab("TIMELINE")}
                    className={`flex items-center gap-2 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                        activeTab === "TIMELINE"
                            ? "border-[#1d5fbf] text-[#1d5fbf]"
                            : "border-transparent text-[#5d5f60] hover:text-[#131416]"
                    }`}
                >
                    <HistoryOutlinedIcon sx={{ fontSize: 16 }} />
                    <span>Lịch sử xử lý ({transaction.timeline?.length || 0})</span>
                </button>
            </div>

            {/* 2. MODAL BODY */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 bg-white">
                {/* 1. Hero Settlement Summary Card */}
                <div className="p-4 rounded-lg bg-[#131416] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#353736]">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-[11px] font-medium text-[#cdced1]">
                                Số tiền thanh toán thực tế
                            </span>
                            <span
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                                    transaction.type === "REFUND"
                                        ? "bg-[#c4242a]/20 text-rose-300 border-[#c4242a]/40"
                                        : "bg-[#1e7b4f]/25 text-emerald-300 border-[#1e7b4f]/40"
                                }`}
                            >
                                {typeConfig.shortLabel || transaction.type}
                            </span>
                        </div>
                        <div className="flex items-baseline gap-2 mt-1 tabular-nums">
                            <span
                                className={`text-2xl font-bold tracking-tight ${
                                    transaction.type === "REFUND" ? "text-rose-400" : "text-emerald-400"
                                }`}
                            >
                                {transaction.type === "REFUND" ? "-" : "+"}
                                {formatCurrency(transaction.amount)}
                            </span>
                            <span className="text-xs text-[#cdced1]">
                                (Phí cổng: {formatCurrency(transaction.fee)})
                            </span>
                        </div>
                        <p className="text-xs text-[#e8eaec] mt-1 tabular-nums">
                            Quyết toán ròng: <strong className="text-white">{formatCurrency(transaction.netAmount)}</strong>
                        </p>
                    </div>

                    <div className="p-3 rounded-lg bg-white/10 border border-white/15 space-y-1.5 shrink-0 min-w-[205px]">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] text-[#cdced1] font-medium">
                                Cổng thanh toán
                            </span>
                            <span
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold ${gatewayConfig.badgeClass}`}
                            >
                                {gatewayConfig.shortLabel}
                            </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                            <div className="min-w-0">
                                <span className="text-[10px] text-[#cdced1] block">
                                    Mã tham chiếu cổng:
                                </span>
                                <code className="text-xs font-semibold text-white truncate block">
                                    {transaction.gatewayRef || "N/A"}
                                </code>
                            </div>
                            <Tooltip title={copiedKey === "ref" ? "Đã chép!" : "Sao chép mã tham chiếu"} arrow>
                                <button
                                    type="button"
                                    onClick={() => handleCopy(transaction.gatewayRef, "ref")}
                                    className="p-1 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
                                >
                                    <ContentCopyOutlinedIcon sx={{ fontSize: 13 }} />
                                </button>
                            </Tooltip>
                        </div>
                    </div>
                </div>

                {/* TAB 1: OVERVIEW */}
                {activeTab === "OVERVIEW" && (
                    <div className="space-y-4">
                        <div className="p-5 rounded-lg bg-white border border-[#e8eaec] space-y-3">
                            <div className="flex items-center gap-2 border-b border-[#f0f1f2] pb-2.5">
                                <PersonOutlineOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                <h3 className="text-xs font-semibold text-[#131416]">
                                    Khách hàng thành viên thực hiện giao dịch
                                </h3>
                            </div>

                            <div className="p-4 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                                    <div className="w-10 h-10 rounded-lg bg-[#eef4fc] text-[#1d5fbf] border border-[#1d5fbf]/20 font-semibold text-xs flex items-center justify-center shrink-0">
                                        {customerInitials}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h4 className="text-sm font-semibold text-[#131416] leading-snug truncate">
                                                {transaction.customer?.name}
                                            </h4>
                                            <code className="text-[11px] font-medium text-[#5d5f60] bg-white border border-[#e8eaec] px-1.5 py-0.5 rounded shrink-0">
                                                {transaction.customer?.membershipCode || "MEM-GUEST"}
                                            </code>
                                        </div>
                                        <p className="text-xs text-[#5d5f60] mt-0.5 truncate tabular-nums">
                                            {transaction.customer?.phone} • {transaction.customer?.email}
                                        </p>
                                    </div>
                                </div>

                                <div
                                    className="px-3 py-1 rounded-md border text-xs font-semibold flex items-center gap-1.5 shrink-0"
                                    style={{
                                        backgroundColor: customerTier.bgColor,
                                        color: customerTier.color,
                                        borderColor: customerTier.borderColor,
                                        height: "fit-content",
                                    }}
                                >
                                    <WorkspacePremiumOutlinedIcon sx={{ fontSize: 15 }} />
                                    <span>{customerTier.label}</span>
                                </div>
                            </div>
                        </div>

                        <div className="p-5 rounded-lg bg-white border border-[#e8eaec] space-y-3">
                            <div className="flex items-center gap-2 border-b border-[#f0f1f2] pb-2.5">
                                <TheatersOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                <h3 className="text-xs font-semibold text-[#131416]">
                                    Thông tin đơn hàng &amp; Suất chiếu liên kết
                                </h3>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1">
                                    <span className="text-[11px] text-[#5d5f60] font-medium block">
                                        Mã đơn đặt vé
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <code className="font-semibold text-[#1d5fbf] text-sm">
                                            {transaction.orderCode}
                                        </code>
                                        <Tooltip title={copiedKey === "order" ? "Đã chép!" : "Sao chép mã đơn"} arrow>
                                            <button
                                                type="button"
                                                onClick={() => handleCopy(transaction.orderCode, "order")}
                                                className="text-[#787a7d] hover:text-[#1d5fbf] cursor-pointer"
                                            >
                                                <ContentCopyOutlinedIcon sx={{ fontSize: 13 }} />
                                            </button>
                                        </Tooltip>
                                    </div>
                                    <span className="text-[11px] text-[#5d5f60] block truncate">
                                        Mã vé: {transaction.ticketCode || "N/A (Giao dịch nạp ví)"}
                                    </span>
                                </div>

                                <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1">
                                    <span className="text-[11px] text-[#5d5f60] font-medium block">
                                        Phim &amp; Cụm rạp
                                    </span>
                                    <span className="font-semibold text-[#131416] block truncate">
                                        {transaction.movieTitle}
                                    </span>
                                    <span className="text-[11px] text-[#5d5f60] block truncate">
                                        {transaction.cinemaName}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="p-5 rounded-lg bg-white border border-[#e8eaec] space-y-3">
                            <div className="flex items-center gap-2 border-b border-[#f0f1f2] pb-2.5">
                                <ReceiptLongOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                <h3 className="text-xs font-semibold text-[#131416]">
                                    Bảng kê quyết toán tài chính &amp; Phí cổng
                                </h3>
                            </div>

                            <div className="divide-y divide-[#f0f1f2] text-xs tabular-nums">
                                <div className="flex justify-between py-2 text-[#5d5f60]">
                                    <span>Giá trị đơn hàng (Gross Amount):</span>
                                    <span className="font-semibold text-[#131416]">{formatCurrency(transaction.amount)}</span>
                                </div>
                                <div className="flex justify-between py-2 text-[#5d5f60]">
                                    <span>Phí giao dịch cổng thanh toán ({transaction.gateway}):</span>
                                    <span className="font-semibold text-[#c4242a]">-{formatCurrency(transaction.fee)}</span>
                                </div>
                                <div className="flex justify-between py-2 text-[#5d5f60]">
                                    <span>Thuế GTGT (VAT 8% đã bao gồm):</span>
                                    <span className="font-semibold text-[#131416]">
                                        {formatCurrency(Math.round(transaction.amount * 0.08))}
                                    </span>
                                </div>
                                <div className="flex justify-between py-2.5 text-sm font-semibold text-[#131416] bg-[#f4f6f8] px-3 rounded-lg mt-1 border border-[#e8eaec]">
                                    <span>Thực thu về ví merchant CineMeow:</span>
                                    <span className="text-[#1e7b4f]">{formatCurrency(transaction.netAmount)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 2: TECHNICAL GATEWAY LOGS */}
                {activeTab === "GATEWAY_LOGS" && (
                    <div className="p-4 rounded-lg bg-[#131416] text-[#e8eaec] text-xs space-y-3 border border-[#353736]">
                        <div className="flex items-center justify-between pb-2 border-b border-white/10">
                            <span className="text-emerald-400 font-semibold text-xs">
                                Cổng phản hồi: {gatewayConfig.label}
                            </span>
                            <code className="text-[#cdced1] text-[11px]">
                                IPN Webhook Time: {transaction.completedAt || transaction.createdAt}
                            </code>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                                <span className="text-[#cdced1] block">Response Code:</span>
                                <code className="text-white font-semibold">{transaction.responseCode}</code>
                            </div>
                            <div>
                                <span className="text-[#cdced1] block">Bank / Partner Code:</span>
                                <code className="text-white font-semibold">{transaction.bankCode || "N/A"}</code>
                            </div>
                            <div>
                                <span className="text-[#cdced1] block">Gateway Transaction Ref:</span>
                                <code className="text-amber-300 font-semibold">{transaction.gatewayRef}</code>
                            </div>
                            <div>
                                <span className="text-[#cdced1] block">Client IP Address:</span>
                                <code className="text-white font-semibold">{transaction.ipAddress}</code>
                            </div>
                        </div>

                        <div className="pt-2 border-t border-white/10">
                            <span className="text-[#cdced1] block text-[11px] font-medium mb-1">
                                Thông điệp phản hồi từ cổng (Gateway Message):
                            </span>
                            <pre className="p-2.5 rounded bg-black/50 text-[#e8eaec] text-xs whitespace-pre-wrap">
                                &ldquo;{transaction.responseMessage}&rdquo;
                            </pre>
                        </div>
                    </div>
                )}

                {/* TAB 3: TIMELINE AUDIT */}
                {activeTab === "TIMELINE" && (
                    <div className="p-5 rounded-lg bg-white border border-[#e8eaec] space-y-4">
                        <div className="flex items-center gap-2 border-b border-[#f0f1f2] pb-2.5">
                            <HistoryOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                            <h3 className="text-xs font-semibold text-[#131416]">
                                Nhật ký luồng giao dịch &amp; Đối soát cổng
                            </h3>
                        </div>

                        <div className="space-y-4 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-[#e8eaec] pl-2">
                            {transaction.timeline?.map((item, idx) => (
                                <div key={idx} className="relative flex items-start gap-3.5 pl-6">
                                    <div
                                        className={`absolute left-2 w-3.5 h-3.5 rounded-full border-2 border-white -translate-x-1/2 mt-1 ${
                                            item.status === "SUCCESS"
                                                ? "bg-[#1e7b4f]"
                                                : item.status === "FAILED"
                                                ? "bg-[#c4242a]"
                                                : item.status === "REFUNDED"
                                                ? "bg-[#1d5fbf]"
                                                : "bg-[#a86f0c]"
                                        }`}
                                    />
                                    <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] w-full text-xs">
                                        <div className="flex items-center justify-between gap-2 flex-wrap">
                                            <span className="font-semibold text-[#131416]">{item.title}</span>
                                            <code className="text-[11px] text-[#5d5f60] tabular-nums">
                                                {item.time}
                                            </code>
                                        </div>
                                        <p className="text-[#5d5f60] mt-1 text-xs leading-relaxed">
                                            {item.description}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* 3. MODAL FOOTER (AdminModalFooter spec) */}
            <div className="px-6 py-3.5 border-t border-[#f0f1f2] bg-[#f4f6f8]/60 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => onRecheckGateway(transaction)}
                        className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <SyncOutlinedIcon sx={{ fontSize: 15 }} />
                        <span>Đối soát lại với cổng</span>
                    </button>

                    {transaction.status === "SUCCESS" && transaction.type === "PAYMENT" && (
                        <button
                            type="button"
                            onClick={() => onOpenRefund(transaction)}
                            className="h-8 px-3.5 rounded-md border border-[#c4242a]/30 bg-[#ffedea] hover:bg-[#ffdcd6] text-[#c4242a] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                            <CurrencyExchangeOutlinedIcon sx={{ fontSize: 15 }} />
                            <span>Yêu cầu hoàn tiền</span>
                        </button>
                    )}
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    className="h-8 px-4 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                    Đóng
                </button>
            </div>
        </Dialog>
    );
}
