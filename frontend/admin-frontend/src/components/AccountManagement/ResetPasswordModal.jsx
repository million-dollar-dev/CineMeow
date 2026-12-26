import React, { useState, useEffect } from "react";
import AdminModalLayout from "../AdminModalLayout.jsx";
import { Tooltip } from "@mui/material";

// Icons
import LockResetOutlinedIcon from "@mui/icons-material/LockResetOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import CheckOutlinedIcon from "@mui/icons-material/CheckOutlined";
import AutorenewOutlinedIcon from "@mui/icons-material/AutorenewOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";

export default function ResetPasswordModal({
    open,
    onClose,
    account,
    onSubmit,
    onConfirmReset,
}) {
    const submitHandler = onSubmit || onConfirmReset;

    const [tempPassword, setTempPassword] = useState("");
    const [copied, setCopied] = useState(false);
    const [requireChangeOnLogin, setRequireChangeOnLogin] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const generateRandomPassword = () => {
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
        let res = "CineMeow@";
        for (let i = 0; i < 4; i++) {
            res += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        setTempPassword(res);
        setCopied(false);
    };

    useEffect(() => {
        if (open) {
            generateRandomPassword();
            setCopied(false);
            setRequireChangeOnLogin(true);
        }
    }, [open]);

    const handleCopy = () => {
        if (!tempPassword) return;
        navigator.clipboard.writeText(tempPassword);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleSubmit = (e) => {
        if (e) e.preventDefault();
        if (!tempPassword) return;

        setIsSubmitting(true);
        setTimeout(() => {
            if (submitHandler) {
                submitHandler(account, tempPassword, requireChangeOnLogin);
            }
            setIsSubmitting(false);
            onClose();
        }, 300);
    };

    if (!account) return null;

    return (
        <AdminModalLayout
            open={open}
            onClose={onClose}
            maxWidth="sm"
            mode="edit"
            icon={<LockResetOutlinedIcon />}
            title="Đặt lại mật khẩu quản trị"
            subtitle={`Cấp phát mật khẩu tạm thời cho tài khoản @${account.username} (${account.fullName})`}
            badgeText="Bảo mật"
            isSubmitting={isSubmitting}
            onSubmit={handleSubmit}
            submitLabel="Xác nhận cấp lại"
            requiredHint="* Vui lòng sao chép mật khẩu gửi nhân sự"
        >
            <form onSubmit={handleSubmit} className="p-6 space-y-5 bg-white">
                <div className="p-3.5 rounded-lg border border-[#a86f0c]/25 bg-[#fffbeb] text-[#92400e] text-xs flex items-start gap-2.5">
                    <WarningAmberOutlinedIcon sx={{ fontSize: 18 }} className="text-[#a86f0c] shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                        Mật khẩu cũ của quản trị viên sẽ bị vô hiệu hóa ngay lập tức. Hãy sao chép mật khẩu mới bên dưới và bàn giao an toàn qua kênh nội bộ.
                    </p>
                </div>

                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#131416]">
                            Mật khẩu tạm thời mới
                        </label>
                        <button
                            type="button"
                            onClick={generateRandomPassword}
                            className="text-[11px] font-semibold text-[#1d5fbf] hover:text-[#174ca0] flex items-center gap-1 cursor-pointer transition-colors"
                        >
                            <AutorenewOutlinedIcon sx={{ fontSize: 14 }} />
                            <span>Tạo chuỗi ngẫu nhiên</span>
                        </button>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                            <input
                                type="text"
                                value={tempPassword}
                                onChange={(e) => setTempPassword(e.target.value)}
                                className="w-full px-3.5 py-2 text-sm font-semibold text-[#131416] rounded-lg border border-[#e8eaec] bg-[#f9fbfc] focus:bg-white focus:border-[#1d5fbf] focus:outline-none transition-colors tracking-wider"
                            />
                        </div>

                        <Tooltip title={copied ? "Đã sao chép!" : "Sao chép mật khẩu"} arrow>
                            <button
                                type="button"
                                onClick={handleCopy}
                                className={`h-9 px-3.5 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 cursor-pointer ${
                                    copied
                                        ? "bg-[#dcfae5] text-[#04250e] border-[#1e7b4f]/30"
                                        : "bg-white text-[#131416] border-[#e8eaec] hover:bg-[#f4f6f8]"
                                }`}
                            >
                                {copied ? (
                                    <>
                                        <CheckOutlinedIcon sx={{ fontSize: 16 }} />
                                        <span>Đã chép</span>
                                    </>
                                ) : (
                                    <>
                                        <ContentCopyOutlinedIcon sx={{ fontSize: 16 }} />
                                        <span>Sao chép</span>
                                    </>
                                )}
                            </button>
                        </Tooltip>
                    </div>
                </div>

                <div className="p-3.5 rounded-lg border border-[#e8eaec] bg-[#f4f6f8] flex items-center justify-between gap-3">
                    <div className="space-y-0.5">
                        <span className="text-xs font-semibold text-[#131416]">
                            Bắt buộc đổi mật khẩu ở lần đăng nhập tới
                        </span>
                        <p className="text-[11px] text-[#5d5f60]">
                            Người dùng sẽ phải thiết lập mật khẩu cá nhân mới trước khi được truy cập dashboard.
                        </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                            type="checkbox"
                            checked={requireChangeOnLogin}
                            onChange={(e) => setRequireChangeOnLogin(e.target.checked)}
                            className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-[#e8eaec] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#cdced1] after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[#1d5fbf]" />
                    </label>
                </div>
            </form>
        </AdminModalLayout>
    );
}
