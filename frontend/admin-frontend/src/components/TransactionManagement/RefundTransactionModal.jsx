import React, { useEffect, useState } from "react";
import {
    Dialog,
    TextField,
    Select,
    MenuItem,
    FormControl,
    Alert,
} from "@mui/material";
import CurrencyExchangeOutlinedIcon from "@mui/icons-material/CurrencyExchangeOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";

export default function RefundTransactionModal({
    open,
    onClose,
    transaction,
    onConfirmRefund,
}) {
    const [refundAmount, setRefundAmount] = useState(() => transaction?.amount || 0);
    const [reason, setReason] = useState("CUSTOMER_REQUEST");
    const [customReason, setCustomReason] = useState("");
    const [refundMethod, setRefundMethod] = useState("GATEWAY_ORIGINAL");

    useEffect(() => {
        if (open && transaction) {
            setRefundAmount(transaction.amount || 0);
            setReason("CUSTOMER_REQUEST");
            setCustomReason("");
            setRefundMethod("GATEWAY_ORIGINAL");
        }
    }, [open, transaction]);

    if (!transaction) return null;

    const formatCurrency = (amount) => {
        return (amount || 0).toLocaleString("vi-VN") + " ₫";
    };

    const handleSubmit = () => {
        const finalReason =
            reason === "OTHER"
                ? customReason.trim() || "Hoàn tiền theo yêu cầu quản trị viên"
                : reason === "CUSTOMER_REQUEST"
                ? "Khách hàng yêu cầu hủy vé hợp lệ trước giờ chiếu"
                : reason === "TECHNICAL_ISSUE"
                ? "Sự cố kỹ thuật phòng chiếu hoặc hủy suất chiếu"
                : "Khách hàng bị trừ tiền kép (Duplicate transaction)";

        onConfirmRefund({
            transactionId: transaction.id,
            refundAmount: Number(refundAmount),
            reason: finalReason,
            refundMethod,
        });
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
                    <div className="w-9 h-9 rounded-lg bg-[#ffedea] text-[#c4242a] flex items-center justify-center shrink-0">
                        <CurrencyExchangeOutlinedIcon sx={{ fontSize: 20 }} />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold text-[#131416] tracking-tight truncate">
                                Xác nhận hoàn tiền giao dịch
                            </h2>
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#ffedea] text-[#c4242a] shrink-0">
                                Hoàn trả
                            </span>
                        </div>
                        <p className="text-xs text-[#5d5f60] mt-0.5 truncate">
                            Giao dịch gốc: <code>#{transaction.txnCode}</code> • Cổng {transaction.gateway}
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
                <Alert
                    severity="warning"
                    icon={<WarningAmberOutlinedIcon sx={{ fontSize: 20 }} />}
                    sx={{
                        borderRadius: "8px",
                        fontSize: "12px",
                        fontWeight: 500,
                        backgroundColor: "#fffbeb",
                        border: "1px solid rgba(168, 111, 12, 0.25)",
                        color: "#92400e",
                    }}
                >
                    Lưu ý: Lệnh hoàn tiền qua cổng đối tác không thể hoàn tác sau khi đã gửi đi thành công.
                </Alert>

                <div className="p-4 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-2 text-xs">
                    <div className="flex justify-between text-[#5d5f60]">
                        <span>Khách hàng nhận hoàn:</span>
                        <span className="font-semibold text-[#131416] tabular-nums">
                            {transaction.customer?.name} ({transaction.customer?.phone})
                        </span>
                    </div>
                    <div className="flex justify-between text-[#5d5f60]">
                        <span>Số tiền giao dịch ban đầu:</span>
                        <span className="font-semibold text-[#131416] tabular-nums">
                            {formatCurrency(transaction.amount)}
                        </span>
                    </div>
                    <div className="flex justify-between text-[#5d5f60]">
                        <span>Mã tham chiếu cổng:</span>
                        <code className="text-[#131416] font-medium">
                            {transaction.gatewayRef}
                        </code>
                    </div>
                </div>

                <div className="p-5 rounded-lg bg-white border border-[#e8eaec] space-y-3.5">
                    <div>
                        <label className="text-xs font-semibold text-[#131416] block mb-1.5">
                            Số tiền hoàn trả (VNĐ)
                        </label>
                        <TextField
                            fullWidth
                            size="small"
                            type="number"
                            value={refundAmount}
                            onChange={(e) => setRefundAmount(e.target.value)}
                            slotProps={{
                                htmlInput: {
                                    min: 1000,
                                    max: transaction.amount,
                                    step: 1000,
                                },
                            }}
                            sx={{
                                "& .MuiOutlinedInput-root": {
                                    borderRadius: "8px",
                                    fontWeight: 600,
                                },
                            }}
                        />
                        <span className="text-[11px] text-[#5d5f60] mt-1 block tabular-nums">
                            Tối đa: {formatCurrency(transaction.amount)}
                        </span>
                    </div>

                    <div>
                        <label className="text-xs font-semibold text-[#131416] block mb-1.5">
                            Phương thức hoàn tiền
                        </label>
                        <FormControl fullWidth size="small">
                            <Select
                                value={refundMethod}
                                onChange={(e) => setRefundMethod(e.target.value)}
                                sx={{ borderRadius: "8px", fontSize: "12px", fontWeight: 500 }}
                            >
                                <MenuItem value="GATEWAY_ORIGINAL" sx={{ fontSize: "12px" }}>
                                    Hoàn về tài khoản / thẻ gốc qua cổng ({transaction.gateway})
                                </MenuItem>
                                <MenuItem value="CINEPOINTS_WALLET" sx={{ fontSize: "12px" }}>
                                    Quy đổi hoàn điểm CinePoints vào ví hội viên
                                </MenuItem>
                            </Select>
                        </FormControl>
                    </div>

                    <div>
                        <label className="text-xs font-semibold text-[#131416] block mb-1.5">
                            Lý do hoàn tiền
                        </label>
                        <FormControl fullWidth size="small">
                            <Select
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                sx={{ borderRadius: "8px", fontSize: "12px", fontWeight: 500 }}
                            >
                                <MenuItem value="CUSTOMER_REQUEST" sx={{ fontSize: "12px" }}>
                                    Khách hàng yêu cầu hủy vé hợp lệ trước giờ chiếu
                                </MenuItem>
                                <MenuItem value="TECHNICAL_ISSUE" sx={{ fontSize: "12px" }}>
                                    Sự cố kỹ thuật rạp / Hủy suất chiếu
                                </MenuItem>
                                <MenuItem value="DUPLICATE_PAYMENT" sx={{ fontSize: "12px" }}>
                                    Trừ tiền kép tại cổng đối tác
                                </MenuItem>
                                <MenuItem value="OTHER" sx={{ fontSize: "12px" }}>
                                    Lý do khác
                                </MenuItem>
                            </Select>
                        </FormControl>
                    </div>

                    {reason === "OTHER" && (
                        <TextField
                            fullWidth
                            size="small"
                            placeholder="Nhập lý do hoàn tiền cụ thể..."
                            value={customReason}
                            onChange={(e) => setCustomReason(e.target.value)}
                            multiline
                            rows={2}
                            sx={{
                                "& .MuiOutlinedInput-root": {
                                    borderRadius: "8px",
                                    fontSize: "12px",
                                },
                            }}
                        />
                    )}
                </div>
            </div>

            {/* 3. MODAL FOOTER (AdminModalFooter spec) */}
            <div className="px-6 py-3.5 border-t border-[#f0f1f2] bg-[#f4f6f8]/60 flex items-center justify-end gap-2 shrink-0">
                <button
                    type="button"
                    onClick={onClose}
                    className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium cursor-pointer transition-colors"
                >
                    Hủy bỏ
                </button>

                <button
                    type="button"
                    onClick={handleSubmit}
                    className="h-8 px-4 rounded-md bg-[#c4242a] hover:bg-[#831c1e] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors tabular-nums"
                >
                    <CurrencyExchangeOutlinedIcon sx={{ fontSize: 15 }} />
                    <span>Xác nhận hoàn tiền {formatCurrency(Number(refundAmount))}</span>
                </button>
            </div>
        </Dialog>
    );
}
