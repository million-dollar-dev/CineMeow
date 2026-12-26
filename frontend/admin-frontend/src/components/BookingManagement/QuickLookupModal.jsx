import React, { useState } from "react";
import { Dialog } from "@mui/material";
import dayjs from "dayjs";

// Icons
import QrCodeScannerOutlinedIcon from "@mui/icons-material/QrCodeScannerOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";

// Components & Constants
import StatusChip from "../StatusChip.jsx";
import { BOOKING_STATUS_CONFIG } from "../../constants/bookingConstants.js";

export default function QuickLookupModal({
    open,
    onClose,
    bookings,
    onSelectBooking,
    onCheckIn,
}) {
    const [query, setQuery] = useState("");

    const matchedBooking = React.useMemo(() => {
        if (!query.trim()) return null;
        const q = query.trim().toLowerCase();
        return bookings.find(
            (b) =>
                b.ticketCode.toLowerCase().includes(q) ||
                b.orderCode.toLowerCase().includes(q) ||
                b.customer.phone.includes(q)
        );
    }, [query, bookings]);

    const handleClear = () => {
        setQuery("");
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="sm"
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
                        <QrCodeScannerOutlinedIcon sx={{ fontSize: 20 }} />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold text-[#131416] tracking-tight truncate">
                                Tra cứu nhanh mã vé &amp; Check-in
                            </h2>
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf] shrink-0">
                                Quét nhanh
                            </span>
                        </div>
                        <p className="text-xs text-[#5d5f60] mt-0.5 truncate">
                            Nhập Mã vé, Mã đơn hàng hoặc Số điện thoại người mua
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

            {/* 2. MODAL BODY */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 bg-white">
                <div className="relative">
                    <SearchOutlinedIcon
                        sx={{ fontSize: 18 }}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5d5f60]"
                    />
                    <input
                        type="text"
                        autoFocus
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Nhập mã vé (VD: TK-92019-MEOW), đơn (CM-ORD-88219), SĐT..."
                        className="w-full pl-10 pr-9 py-2.5 text-sm font-medium rounded-lg border border-[#e8eaec] bg-[#f4f6f8]/60 focus:bg-white focus:border-[#1d5fbf] focus:outline-none transition-colors placeholder:text-[#787a7d] text-[#131416]"
                    />
                    {query && (
                        <button
                            type="button"
                            onClick={handleClear}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5d5f60] hover:text-[#131416] cursor-pointer"
                        >
                            <CloseOutlinedIcon sx={{ fontSize: 16 }} />
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap text-xs text-[#5d5f60]">
                    <span className="font-medium text-[11px]">Gợi ý thử nhanh:</span>
                    {["TK-92019-MEOW", "TK-92018-MEOW", "0908123456"].map((sample) => (
                        <button
                            key={sample}
                            type="button"
                            onClick={() => setQuery(sample)}
                            className="px-2 py-0.5 rounded bg-[#f4f6f8] hover:bg-[#eef4fc] hover:text-[#1d5fbf] text-[11px] font-medium text-[#131416] border border-[#e8eaec] cursor-pointer transition-colors"
                        >
                            <code>{sample}</code>
                        </button>
                    ))}
                </div>

                {matchedBooking ? (
                    <div className="p-4 rounded-lg bg-white border border-[#1d5fbf]/30 space-y-3">
                        <div className="flex items-center justify-between border-b border-[#f0f1f2] pb-2.5">
                            <div>
                                <span className="text-[11px] font-medium text-[#1d5fbf] block">
                                    Tìm thấy đơn vé
                                </span>
                                <code className="text-base font-bold text-[#131416]">
                                    {matchedBooking.ticketCode}
                                </code>
                            </div>

                            <StatusChip status={matchedBooking.orderStatus} configs={BOOKING_STATUS_CONFIG} />
                        </div>

                        <div className="flex items-center gap-3">
                            <img
                                src={matchedBooking.movie?.poster}
                                alt={matchedBooking.movie?.title}
                                className="w-14 h-20 object-cover rounded-lg border border-[#e8eaec] shrink-0"
                            />
                            <div className="min-w-0 flex-1 space-y-1">
                                <h4 className="text-sm font-semibold text-[#131416] truncate">
                                    {matchedBooking.movie?.title}
                                </h4>
                                <div className="text-xs text-[#5d5f60] truncate">
                                    {matchedBooking.cinema?.name} • {matchedBooking.cinema?.roomName}
                                </div>
                                <div className="text-xs text-[#131416] font-semibold tabular-nums">
                                    {matchedBooking.showtime?.startTime} •{" "}
                                    {dayjs(matchedBooking.showtime?.date).format("DD/MM/YYYY")}
                                </div>
                                <div className="flex items-center gap-1.5 pt-0.5">
                                    <span className="text-[11px] font-medium text-[#5d5f60]">Ghế:</span>
                                    {matchedBooking.seats?.map((s, idx) => (
                                        <code
                                            key={idx}
                                            className="px-1.5 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf] font-semibold text-[11px] border border-[#1d5fbf]/20"
                                        >
                                            {s.code}
                                        </code>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] flex items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-[#eef4fc] text-[#1d5fbf] border border-[#1d5fbf]/20 font-semibold text-[11px] flex items-center justify-center shrink-0">
                                    {matchedBooking.customer?.name
                                        ? matchedBooking.customer.name
                                              .split(" ")
                                              .filter(Boolean)
                                              .slice(-2)
                                              .map((w) => w[0])
                                              .join("")
                                              .toUpperCase()
                                        : "KH"}
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 leading-none">
                                        <span className="font-semibold text-[#131416] truncate">
                                            {matchedBooking.customer?.name}
                                        </span>
                                        <code className="text-[10px] font-medium text-[#5d5f60] bg-white border border-[#e8eaec] px-1 py-0.2 rounded shrink-0">
                                            {matchedBooking.customer?.membershipCode || "MEM"}
                                        </code>
                                    </div>
                                    <div className="text-[11px] text-[#5d5f60] truncate mt-1 leading-tight tabular-nums">
                                        {matchedBooking.customer?.phone} • {matchedBooking.customer?.email}
                                    </div>
                                </div>
                            </div>
                            <span className="font-semibold text-[#1d5fbf] shrink-0 text-xs tabular-nums">
                                {(matchedBooking.totalAmount || 0).toLocaleString("vi-VN")} ₫
                            </span>
                        </div>
                    </div>
                ) : query.trim() ? (
                    <div className="py-8 text-center text-[#5d5f60] space-y-1 bg-[#f4f6f8]/60 rounded-lg border border-[#e8eaec]">
                        <ConfirmationNumberOutlinedIcon sx={{ fontSize: 32 }} className="text-[#cdced1]" />
                        <p className="text-xs font-semibold text-[#131416]">
                            Không tìm thấy vé nào khớp với từ khóa &ldquo;{query}&rdquo;
                        </p>
                        <p className="text-[11px]">
                            Vui lòng kiểm tra lại mã vé hoặc số điện thoại của khách hàng.
                        </p>
                    </div>
                ) : null}
            </div>

            {/* 3. MODAL FOOTER (AdminModalFooter spec) */}
            <div className="px-6 py-3.5 border-t border-[#f0f1f2] bg-[#f4f6f8]/60 flex items-center justify-between gap-3 shrink-0">
                <button
                    type="button"
                    onClick={onClose}
                    className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium cursor-pointer transition-colors"
                >
                    Đóng
                </button>

                {matchedBooking && (
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                onSelectBooking(matchedBooking);
                                onClose();
                            }}
                            className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                            <VisibilityOutlinedIcon sx={{ fontSize: 15 }} />
                            <span>Xem chi tiết</span>
                        </button>

                        {matchedBooking.orderStatus === "PAID" && (
                            <button
                                type="button"
                                onClick={() => {
                                    onCheckIn(matchedBooking);
                                    onClose();
                                }}
                                className="h-8 px-4 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                                <PrintOutlinedIcon sx={{ fontSize: 15 }} />
                                <span>In vé &amp; Check-in ngay</span>
                            </button>
                        )}
                    </div>
                )}
            </div>
        </Dialog>
    );
}
