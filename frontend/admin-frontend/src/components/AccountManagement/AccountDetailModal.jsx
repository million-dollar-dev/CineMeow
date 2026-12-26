import React from "react";
import AdminModalLayout from "../AdminModalLayout.jsx";
import { ADMIN_ROLES, ACCOUNT_STATUS_CONFIG } from "../../constants/accountConstants.js";
import dayjs from "dayjs";

// Icons
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import LockResetOutlinedIcon from "@mui/icons-material/LockResetOutlined";

export default function AccountDetailModal({
    open,
    onClose,
    account,
    onEdit,
    onResetPassword,
}) {
    if (!account) return null;

    const roleInfo = ADMIN_ROLES[account.role] || ADMIN_ROLES.CINEMA_MANAGER;
    const statusInfo = ACCOUNT_STATUS_CONFIG[account.status] || ACCOUNT_STATUS_CONFIG.ACTIVE;

    const initials = account.fullName
        ? account.fullName
              .split(" ")
              .filter(Boolean)
              .slice(-2)
              .map((w) => w[0])
              .join("")
              .toUpperCase()
        : "AD";

    return (
        <AdminModalLayout
            open={open}
            onClose={onClose}
            maxWidth="sm"
            mode="edit"
            icon={<AccountCircleOutlinedIcon />}
            title="Hồ sơ quản trị viên"
            subtitle={`Chi tiết phân quyền và tình trạng tài khoản @${account.username}`}
            badgeText={account.id}
            showSubmit={false}
            cancelLabel="Đóng"
        >
            <div className="p-6 space-y-5 bg-white">
                {/* Profile Hero Card */}
                <div className="p-4 rounded-lg bg-[#131416] border border-[#353736] text-white flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                        <div className="relative w-12 h-12 rounded-lg bg-[#1d5fbf] text-white font-semibold text-base flex items-center justify-center shrink-0">
                            {initials}
                            <span
                                className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ring-2 ring-[#131416]"
                                style={{ backgroundColor: statusInfo.dotColor }}
                            />
                        </div>

                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-base font-semibold text-white">{account.fullName}</h3>
                                <code className="text-[11px] text-[#cdced1] bg-white/10 px-2 py-0.5 rounded">
                                    @{account.username}
                                </code>
                            </div>
                            <p className="text-xs text-[#cdced1] mt-1 flex items-center gap-1.5">
                                <StorefrontOutlinedIcon sx={{ fontSize: 14 }} className="text-[#eef4fc]" />
                                <span>{account.assignedCinema}</span>
                            </p>
                        </div>
                    </div>

                    <span
                        className="px-2.5 py-1 rounded text-[11px] font-semibold border shrink-0"
                        style={{
                            backgroundColor: statusInfo.bgColor,
                            color: statusInfo.textColor,
                            borderColor: statusInfo.borderColor,
                        }}
                    >
                        {statusInfo.label}
                    </span>
                </div>

                {/* Role & Permissions Banner */}
                <div
                    className="p-4 rounded-lg border text-xs space-y-1.5"
                    style={{
                        backgroundColor: roleInfo.bgColor,
                        borderColor: roleInfo.borderColor,
                        color: roleInfo.color,
                    }}
                >
                    <div className="flex items-center gap-2 font-semibold text-xs">
                        <AdminPanelSettingsOutlinedIcon sx={{ fontSize: 17 }} />
                        <span>{roleInfo.label}</span>
                    </div>
                    <p className="text-xs text-[#5d5f60] leading-relaxed font-normal">
                        {roleInfo.description}
                    </p>
                </div>

                {/* Detail Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1">
                        <span className="text-[11px] text-[#5d5f60] flex items-center gap-1">
                            <EmailOutlinedIcon sx={{ fontSize: 14 }} />
                            <span>Email công vụ:</span>
                        </span>
                        <p className="font-semibold text-[#131416] break-all">{account.email}</p>
                    </div>

                    <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1">
                        <span className="text-[11px] text-[#5d5f60] flex items-center gap-1">
                            <PhoneOutlinedIcon sx={{ fontSize: 14 }} />
                            <span>Số điện thoại:</span>
                        </span>
                        <p className="font-semibold text-[#131416] tabular-nums">{account.phoneNumber}</p>
                    </div>

                    <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1 tabular-nums">
                        <span className="text-[11px] text-[#5d5f60] flex items-center gap-1">
                            <AccessTimeOutlinedIcon sx={{ fontSize: 14 }} />
                            <span>Lần đăng nhập cuối:</span>
                        </span>
                        <p className="font-semibold text-[#131416]">
                            {dayjs(account.lastLogin).format("HH:mm - DD/MM/YYYY")}
                        </p>
                    </div>

                    <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1 tabular-nums">
                        <span className="text-[11px] text-[#5d5f60] flex items-center gap-1">
                            <CalendarMonthOutlinedIcon sx={{ fontSize: 14 }} />
                            <span>Ngày khởi tạo tài khoản:</span>
                        </span>
                        <p className="font-semibold text-[#131416]">
                            {dayjs(account.createdAt).format("DD/MM/YYYY [lúc] HH:mm")}
                        </p>
                    </div>
                </div>

                {account.notes && (
                    <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] text-xs">
                        <span className="text-[11px] font-semibold text-[#131416] block mb-1">
                            Ghi chú nội bộ:
                        </span>
                        <p className="text-[#5d5f60] leading-relaxed">{account.notes}</p>
                    </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#f0f1f2]">
                    <button
                        type="button"
                        onClick={() => {
                            onClose();
                            onResetPassword(account);
                        }}
                        className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                        <LockResetOutlinedIcon sx={{ fontSize: 15 }} className="text-[#a86f0c]" />
                        <span>Đặt lại mật khẩu</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            onClose();
                            onEdit(account);
                        }}
                        className="h-8 px-4 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                        <EditOutlinedIcon sx={{ fontSize: 15 }} />
                        <span>Chỉnh sửa tài khoản</span>
                    </button>
                </div>
            </div>
        </AdminModalLayout>
    );
}
