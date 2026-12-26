import React, { useState } from "react";
import { Dialog, Tooltip } from "@mui/material";
import dayjs from "dayjs";

// Icons
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import MailOutlineOutlinedIcon from "@mui/icons-material/MailOutlineOutlined";
import CurrencyExchangeOutlinedIcon from "@mui/icons-material/CurrencyExchangeOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import TheatersOutlinedIcon from "@mui/icons-material/TheatersOutlined";
import FastfoodOutlinedIcon from "@mui/icons-material/FastfoodOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import QrCode2OutlinedIcon from "@mui/icons-material/QrCode2Outlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";

// Components & Constants
import StatusChip from "../StatusChip.jsx";
import { BOOKING_STATUS_CONFIG, PAYMENT_METHODS } from "../../constants/bookingConstants.js";
import { MEMBERSHIP_TIERS } from "../../constants/accountConstants.js";

export default function BookingDetailModal({
    open,
    onClose,
    booking,
    onCheckIn,
    onRefund,
    onResendTicket,
}) {
    const [activeTab, setActiveTab] = useState("TICKET"); // "TICKET" | "PAYMENT" | "HISTORY"
    const [copied, setCopied] = useState(false);

    if (!booking) return null;

    const paymentMethodConfig = PAYMENT_METHODS[booking.paymentMethod] || {
        label: booking.paymentMethod,
        shortLabel: booking.paymentMethod,
        bgLight: "bg-[#f4f6f8] text-[#5d5f60]",
    };

    const handleCopyTicketCode = () => {
        if (booking.ticketCode) {
            navigator.clipboard.writeText(booking.ticketCode);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const formatCurrency = (amount) => {
        return (amount || 0).toLocaleString("vi-VN") + " ₫";
    };

    const getCustomerTier = (tierCode) => {
        const key = String(tierCode || "STANDARD").toUpperCase();
        if (key === "DIAMOND" || key === "PLATINUM") return MEMBERSHIP_TIERS.PLATINUM;
        if (key === "GOLD") return MEMBERSHIP_TIERS.GOLD;
        if (key === "SILVER") return MEMBERSHIP_TIERS.SILVER;
        return MEMBERSHIP_TIERS.STANDARD;
    };

    const customerTier = getCustomerTier(booking.customer?.tier);
    const customerInitials = booking.customer?.name
        ? booking.customer.name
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
                        <ReceiptLongOutlinedIcon sx={{ fontSize: 20 }} />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-base font-semibold text-[#131416] tracking-tight truncate">
                                Chi tiết đơn đặt vé
                            </h2>
                            <code className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#f4f6f8] text-[#131416] border border-[#e8eaec] shrink-0">
                                {booking.orderCode}
                            </code>
                            <StatusChip status={booking.orderStatus} configs={BOOKING_STATUS_CONFIG} />
                        </div>
                        <p className="text-xs text-[#5d5f60] mt-0.5 truncate tabular-nums">
                            Khởi tạo lúc: {dayjs(booking.createdAt).format("HH:mm:ss - DD/MM/YYYY")}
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

            {/* Sub-Header Navigation Tabs */}
            <div className="px-6 border-b border-[#f0f1f2] bg-white flex items-center gap-5 shrink-0">
                <button
                    type="button"
                    onClick={() => setActiveTab("TICKET")}
                    className={`flex items-center gap-2 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                        activeTab === "TICKET"
                            ? "border-[#1d5fbf] text-[#1d5fbf]"
                            : "border-transparent text-[#5d5f60] hover:text-[#131416]"
                    }`}
                >
                    <ConfirmationNumberOutlinedIcon sx={{ fontSize: 16 }} />
                    <span>Vé &amp; Suất chiếu</span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab("PAYMENT")}
                    className={`flex items-center gap-2 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                        activeTab === "PAYMENT"
                            ? "border-[#1d5fbf] text-[#1d5fbf]"
                            : "border-transparent text-[#5d5f60] hover:text-[#131416]"
                    }`}
                >
                    <AccountBalanceWalletOutlinedIcon sx={{ fontSize: 16 }} />
                    <span>Thanh toán &amp; Khách hàng</span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab("HISTORY")}
                    className={`flex items-center gap-2 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                        activeTab === "HISTORY"
                            ? "border-[#1d5fbf] text-[#1d5fbf]"
                            : "border-transparent text-[#5d5f60] hover:text-[#131416]"
                    }`}
                >
                    <HistoryOutlinedIcon sx={{ fontSize: 16 }} />
                    <span>Lịch sử xử lý ({booking.history?.length || 0})</span>
                </button>
            </div>

            {/* 2. MODAL BODY */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 bg-white">
                {/* TAB 1: THÔNG TIN VÉ & SUẤT CHIẾU */}
                {activeTab === "TICKET" && (
                    <div className="space-y-4">
                        {/* 1.1 Ticket Code Banner */}
                        <div className="p-4 rounded-lg bg-[#131416] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#353736]">
                            <div>
                                <span className="text-[11px] font-medium text-[#cdced1]">
                                    Mã vé điện tử CineMeow
                                </span>
                                <div className="flex items-center gap-2 mt-1">
                                    <code className="text-xl sm:text-2xl font-bold tracking-wider text-white">
                                        {booking.ticketCode}
                                    </code>
                                    <Tooltip title={copied ? "Đã sao chép!" : "Sao chép mã vé"} arrow>
                                        <button
                                            type="button"
                                            onClick={handleCopyTicketCode}
                                            className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                                        >
                                            <ContentCopyOutlinedIcon sx={{ fontSize: 15 }} />
                                        </button>
                                    </Tooltip>
                                </div>
                                <p className="text-xs text-[#cdced1] mt-1">
                                    Dùng mã này để quét trực tiếp tại cửa soát vé hoặc in vé tại quầy Kiosk
                                </p>
                            </div>

                            <div className="flex items-center gap-3 bg-white/10 p-2.5 rounded-lg shrink-0 border border-white/15">
                                <QrCode2OutlinedIcon sx={{ fontSize: 42 }} className="text-[#eef4fc]" />
                                <div className="border-l border-white/15 pl-3">
                                    <div className="text-[11px] text-[#cdced1] font-medium">
                                        Trạng thái vào rạp
                                    </div>
                                    <div className="text-xs font-semibold text-white mt-0.5">
                                        {booking.orderStatus === "CHECKED_IN"
                                            ? "Đã check-in"
                                            : booking.orderStatus === "PAID"
                                            ? "Hợp lệ - Chưa vào"
                                            : "Chưa khả dụng"}
                                    </div>
                                    {booking.checkedInAt && (
                                        <div className="text-[11px] text-[#cdced1] tabular-nums">
                                            {dayjs(booking.checkedInAt).format("HH:mm - DD/MM")}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* 1.2 Movie & Showtime Details Card */}
                        <div className="p-5 rounded-lg bg-white border border-[#e8eaec] flex flex-col md:flex-row gap-4">
                            <img
                                src={booking.movie?.poster}
                                alt={booking.movie?.title}
                                className="w-24 h-36 object-cover rounded-lg border border-[#e8eaec] shrink-0"
                                onError={(e) => {
                                    e.currentTarget.src =
                                        "https://placehold.co/160x228/1d5fbf/ffffff?text=CineMeow";
                                }}
                            />

                            <div className="flex-1 min-w-0 space-y-2.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="px-2 py-0.5 text-[11px] font-semibold rounded bg-[#c4242a] text-white">
                                        {booking.movie?.rating || "P"}
                                    </span>
                                    <h4 className="text-base font-semibold text-[#131416] tracking-tight">
                                        {booking.movie?.title}
                                    </h4>
                                    <span className="text-xs text-[#5d5f60]">
                                        ({booking.movie?.subtitle})
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                    <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec]">
                                        <span className="text-[11px] font-medium text-[#5d5f60] block">
                                            Cụm rạp &amp; Phòng chiếu:
                                        </span>
                                        <span className="font-semibold text-[#131416]">
                                            {booking.cinema?.name}
                                        </span>
                                        <div className="text-[#1d5fbf] font-medium text-[11px] mt-0.5">
                                            {booking.cinema?.roomName} ({booking.cinema?.roomType})
                                        </div>
                                    </div>

                                    <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] tabular-nums">
                                        <span className="text-[11px] font-medium text-[#5d5f60] block">
                                            Suất chiếu:
                                        </span>
                                        <span className="font-semibold text-[#131416]">
                                            {booking.showtime?.startTime} - {booking.showtime?.endTime}
                                        </span>
                                        <div className="text-[#5d5f60] text-[11px] mt-0.5">
                                            {dayjs(booking.showtime?.date).format("dddd, DD/MM/YYYY")}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 pt-0.5 text-xs">
                                    <span className="px-2 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf] font-semibold border border-[#1d5fbf]/20">
                                        {booking.showtime?.format}
                                    </span>
                                    <span className="text-[#5d5f60] tabular-nums">
                                        Thời lượng: {booking.movie?.duration} phút
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* 1.3 Seats Information Grid */}
                        <div className="p-5 rounded-lg bg-white border border-[#e8eaec] space-y-3">
                            <div className="flex items-center justify-between border-b border-[#f0f1f2] pb-2.5">
                                <h3 className="text-xs font-semibold text-[#131416] flex items-center gap-2">
                                    <TheatersOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                    <span>Danh sách ghế đã đặt ({booking.seats?.length} ghế)</span>
                                </h3>
                                <span className="text-xs font-semibold text-[#131416] tabular-nums">
                                    Tổng tiền ghế: {formatCurrency(booking.ticketAmount)}
                                </span>
                            </div>

                            <div className="flex flex-wrap gap-2.5">
                                {booking.seats?.map((seat, idx) => (
                                    <div
                                        key={idx}
                                        className="px-3 py-2 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] flex items-center gap-2.5"
                                    >
                                        <code className="w-8 h-8 rounded-md bg-[#1d5fbf] text-white font-semibold text-xs flex items-center justify-center">
                                            {seat.code}
                                        </code>
                                        <div>
                                            <div className="text-xs font-semibold text-[#131416]">
                                                Ghế {seat.type}
                                            </div>
                                            <div className="text-[11px] font-semibold text-[#1d5fbf] tabular-nums">
                                                {formatCurrency(seat.price)}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* 1.4 F&B Combos */}
                        {booking.fnbItems && booking.fnbItems.length > 0 && (
                            <div className="p-5 rounded-lg bg-white border border-[#e8eaec] space-y-3">
                                <div className="flex items-center justify-between border-b border-[#f0f1f2] pb-2.5">
                                    <h3 className="text-xs font-semibold text-[#131416] flex items-center gap-2">
                                        <FastfoodOutlinedIcon sx={{ fontSize: 17 }} className="text-[#a86f0c]" />
                                        <span>Bắp nước &amp; Combo đi kèm ({booking.fnbItems.length} món)</span>
                                    </h3>
                                    <span className="text-xs font-semibold text-[#131416] tabular-nums">
                                        Tổng tiền F&amp;B: {formatCurrency(booking.fnbAmount)}
                                    </span>
                                </div>

                                <div className="space-y-2">
                                    {booking.fnbItems.map((fnb, idx) => (
                                        <div
                                            key={idx}
                                            className="p-2.5 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] flex items-center justify-between text-xs"
                                        >
                                            <div className="flex items-center gap-2">
                                                <span className="w-6 h-6 rounded bg-[#fffbeb] border border-[#a86f0c]/25 text-[#92400e] font-semibold flex items-center justify-center text-[11px] tabular-nums">
                                                    {fnb.quantity}x
                                                </span>
                                                <span className="font-semibold text-[#131416]">
                                                    {fnb.name}
                                                </span>
                                            </div>
                                            <span className="font-semibold text-[#131416] tabular-nums">
                                                {formatCurrency(fnb.price * fnb.quantity)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 2: THANH TOÁN & KHÁCH HÀNG */}
                {activeTab === "PAYMENT" && (
                    <div className="space-y-4">
                        <div className="p-5 rounded-lg bg-white border border-[#e8eaec] space-y-3">
                            <div className="flex items-center gap-2 border-b border-[#f0f1f2] pb-2.5">
                                <PersonOutlineOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                <h3 className="text-xs font-semibold text-[#131416]">
                                    Thông tin khách hàng thành viên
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
                                                {booking.customer?.name}
                                            </h4>
                                            <code className="text-[11px] font-medium text-[#5d5f60] bg-white border border-[#e8eaec] px-1.5 py-0.5 rounded shrink-0">
                                                {booking.customer?.membershipCode || "MEM-GUEST"}
                                            </code>
                                        </div>
                                        <p className="text-xs text-[#5d5f60] mt-0.5 truncate tabular-nums">
                                            {booking.customer?.phone} • {booking.customer?.email}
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
                                <ReceiptLongOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                <h3 className="text-xs font-semibold text-[#131416]">
                                    Chi tiết chi phí &amp; Khấu trừ
                                </h3>
                            </div>

                            <div className="space-y-2 text-xs divide-y divide-[#f0f1f2] tabular-nums">
                                <div className="flex justify-between py-1.5 text-[#5d5f60]">
                                    <span>Tiền vé xem phim ({booking.seats?.length} ghế):</span>
                                    <span className="font-semibold text-[#131416]">
                                        {formatCurrency(booking.ticketAmount)}
                                    </span>
                                </div>

                                <div className="flex justify-between py-1.5 text-[#5d5f60]">
                                    <span>Bắp nước &amp; Dịch vụ đi kèm:</span>
                                    <span className="font-semibold text-[#131416]">
                                        {formatCurrency(booking.fnbAmount)}
                                    </span>
                                </div>

                                {booking.discountAmount > 0 && (
                                    <div className="flex justify-between py-1.5 text-[#1e7b4f] font-medium">
                                        <span>
                                            Giảm giá Voucher ({booking.voucherCode || "Khuyến mãi"}):
                                        </span>
                                        <span className="font-semibold">
                                            -{formatCurrency(booking.discountAmount)}
                                        </span>
                                    </div>
                                )}

                                {booking.pointsUsed > 0 && (
                                    <div className="flex justify-between py-1.5 text-[#1d5fbf] font-medium">
                                        <span>Điểm thưởng CinePoints đã dùng:</span>
                                        <span className="font-semibold">
                                            -{formatCurrency(booking.pointsUsed)}
                                        </span>
                                    </div>
                                )}

                                <div className="flex justify-between pt-3 text-sm font-semibold text-[#131416] border-t border-[#e8eaec]">
                                    <span>Tổng số tiền thanh toán cuối cùng:</span>
                                    <span className="text-base text-[#1d5fbf]">
                                        {formatCurrency(booking.totalAmount)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="p-5 rounded-lg bg-white border border-[#e8eaec] space-y-3">
                            <div className="flex items-center gap-2 border-b border-[#f0f1f2] pb-2.5">
                                <AccountBalanceWalletOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                <h3 className="text-xs font-semibold text-[#131416]">
                                    Cổng giao dịch &amp; Đối soát
                                </h3>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1">
                                    <span className="text-[11px] text-[#5d5f60] font-medium block">
                                        Phương thức thanh toán:
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`px-2 py-0.5 rounded text-xs font-semibold border ${paymentMethodConfig.bgLight}`}
                                        >
                                            {paymentMethodConfig.shortLabel}
                                        </span>
                                        <span className="font-semibold text-[#131416]">
                                            {paymentMethodConfig.label}
                                        </span>
                                    </div>
                                </div>

                                <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1">
                                    <span className="text-[11px] text-[#5d5f60] font-medium block">
                                        Mã giao dịch đối soát (Transaction ID):
                                    </span>
                                    <code className="font-semibold text-[#131416] text-xs">
                                        {booking.transactionId || "Chưa phát sinh"}
                                    </code>
                                </div>

                                <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1 tabular-nums">
                                    <span className="text-[11px] text-[#5d5f60] font-medium block">
                                        Thời gian khớp lệnh thanh toán:
                                    </span>
                                    <span className="font-semibold text-[#131416]">
                                        {booking.paidAt
                                            ? dayjs(booking.paidAt).format("HH:mm:ss - DD/MM/YYYY")
                                            : "Chưa thanh toán"}
                                    </span>
                                </div>

                                <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1">
                                    <span className="text-[11px] text-[#5d5f60] font-medium block">
                                        Trạng thái cổng thanh toán:
                                    </span>
                                    <span className="font-semibold text-[#1e7b4f] flex items-center gap-1">
                                        <CheckCircleOutlineOutlinedIcon sx={{ fontSize: 15 }} />
                                        {booking.paymentStatus === "PAID"
                                            ? "Giao dịch thành công (IPN Verified)"
                                            : booking.paymentStatus === "REFUNDED"
                                            ? "Đã hoàn trả về ví/thẻ"
                                            : booking.paymentStatus}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 3: LỊCH SỬ XỬ LÝ */}
                {activeTab === "HISTORY" && (
                    <div className="p-5 rounded-lg bg-white border border-[#e8eaec] space-y-4">
                        <div className="flex items-center justify-between border-b border-[#f0f1f2] pb-2.5">
                            <h3 className="text-xs font-semibold text-[#131416] flex items-center gap-2">
                                <HistoryOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                <span>Nhật ký hành trình đơn vé ({booking.history?.length || 0} mốc)</span>
                            </h3>
                            <span className="text-[11px] text-[#5d5f60]">
                                Ghi nhận tự động từ CineMeow Core Event Bus
                            </span>
                        </div>

                        <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#e8eaec]">
                            {booking.history?.map((step, idx) => (
                                <div key={idx} className="relative">
                                    <div
                                        className={`absolute -left-6 top-1.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
                                            step.status === "CHECKED_IN"
                                                ? "bg-[#1d5fbf]"
                                                : step.status === "PAID"
                                                ? "bg-[#1e7b4f]"
                                                : step.status === "REFUNDED"
                                                ? "bg-[#0284c7]"
                                                : step.status === "CANCELLED"
                                                ? "bg-[#c4242a]"
                                                : "bg-[#a86f0c]"
                                        }`}
                                    />

                                    <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                                            <span className="text-xs font-semibold text-[#131416]">
                                                {step.action}
                                            </span>
                                            <code className="text-[11px] text-[#5d5f60] tabular-nums">
                                                {dayjs(step.timestamp).format("HH:mm:ss - DD/MM/YYYY")}
                                            </code>
                                        </div>

                                        <div className="flex items-center gap-2 text-[11px]">
                                            <span className="text-[#5d5f60]">Thực hiện bởi:</span>
                                            <span className="font-medium text-[#1d5fbf] bg-[#eef4fc] px-2 py-0.5 rounded border border-[#1d5fbf]/20">
                                                {step.actor}
                                            </span>
                                        </div>

                                        <p className="text-xs text-[#5d5f60] mt-1 leading-relaxed">
                                            {step.notes}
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
                <button
                    type="button"
                    onClick={onClose}
                    className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium cursor-pointer transition-colors"
                >
                    Đóng cửa sổ
                </button>

                <div className="flex items-center gap-2">
                    {(booking.orderStatus === "PAID" || booking.orderStatus === "CHECKED_IN") && (
                        <button
                            type="button"
                            onClick={() => onResendTicket(booking)}
                            className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                            <MailOutlineOutlinedIcon sx={{ fontSize: 15 }} />
                            <span>Gửi lại vé điện tử</span>
                        </button>
                    )}

                    {(booking.orderStatus === "PAID" || booking.orderStatus === "CHECKED_IN") && (
                        <button
                            type="button"
                            onClick={() => onRefund(booking)}
                            className="h-8 px-3.5 rounded-md border border-[#c4242a]/30 bg-[#ffedea] hover:bg-[#ffdcd6] text-[#c4242a] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                            <CurrencyExchangeOutlinedIcon sx={{ fontSize: 15 }} />
                            <span>Hủy &amp; Hoàn tiền</span>
                        </button>
                    )}

                    {booking.orderStatus === "PAID" && (
                        <button
                            type="button"
                            onClick={() => onCheckIn(booking)}
                            className="h-8 px-4 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                            <PrintOutlinedIcon sx={{ fontSize: 15 }} />
                            <span>In vé &amp; Check-in ngay</span>
                        </button>
                    )}
                </div>
            </div>
        </Dialog>
    );
}
