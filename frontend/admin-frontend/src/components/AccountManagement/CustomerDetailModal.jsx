import React from "react";
import AdminModalLayout from "../AdminModalLayout.jsx";
import { MEMBERSHIP_TIERS, ACCOUNT_STATUS_CONFIG } from "../../constants/accountConstants.js";
import dayjs from "dayjs";

// Icons
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import StarsOutlinedIcon from "@mui/icons-material/StarsOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";

export default function CustomerDetailModal({
    open,
    onClose,
    customer,
    onToggleStatus,
}) {
    if (!customer) return null;

    const tier = MEMBERSHIP_TIERS[customer.membershipTier] || MEMBERSHIP_TIERS.STANDARD;
    const statusConfig = ACCOUNT_STATUS_CONFIG[customer.status] || ACCOUNT_STATUS_CONFIG.ACTIVE;
    const isActive = customer.status === "ACTIVE";

    return (
        <AdminModalLayout
            open={open}
            onClose={onClose}
            maxWidth="sm"
            mode="edit"
            title="Hồ sơ khách hàng thành viên"
            subtitle={`Chi tiết thông tin tài khoản người dùng #${customer.id}`}
            badgeText={customer.id}
            icon={<PersonOutlineOutlinedIcon sx={{ fontSize: 20 }} />}
            showSubmit={false}
            cancelLabel="Đóng"
        >
            <div className="p-6 space-y-5 bg-white">
                {/* Header Profile Card */}
                <div className="p-4 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <div className="relative w-11 h-11 rounded-lg bg-[#eef4fc] text-[#1d5fbf] border border-[#1d5fbf]/20 font-semibold text-sm flex items-center justify-center shrink-0">
                            {customer.fullName
                                ? customer.fullName
                                      .split(" ")
                                      .filter(Boolean)
                                      .slice(-2)
                                      .map((w) => w[0])
                                      .join("")
                                      .toUpperCase()
                                : "KH"}
                            <span
                                className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ring-2 ring-[#f4f6f8]"
                                style={{ backgroundColor: statusConfig.dotColor }}
                            />
                        </div>

                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-sm font-semibold text-[#131416] leading-snug truncate">
                                    {customer.fullName}
                                </h3>
                                <code className="text-[11px] font-medium text-[#5d5f60] bg-white border border-[#e8eaec] px-1.5 py-0.5 rounded shrink-0">
                                    {customer.id}
                                </code>
                            </div>
                            <p className="text-xs text-[#5d5f60] mt-0.5 truncate">
                                @{customer.username} • {customer.email}
                            </p>
                        </div>
                    </div>

                    <div
                        className="px-3 py-1 rounded-md border text-xs font-semibold flex items-center gap-1.5 shrink-0"
                        style={{
                            backgroundColor: tier.bgColor,
                            color: tier.color,
                            borderColor: tier.borderColor,
                            height: "fit-content",
                        }}
                    >
                        <WorkspacePremiumOutlinedIcon sx={{ fontSize: 15 }} />
                        <span>{tier.label}</span>
                    </div>
                </div>

                {/* Loyalty & Financial Metrics */}
                <div className="grid grid-cols-3 gap-3 tabular-nums">
                    <div className="p-3 rounded-lg bg-[#eef4fc] border border-[#1d5fbf]/20 text-center">
                        <span className="text-[11px] font-semibold text-[#1d5fbf] flex items-center justify-center gap-1">
                            <StarsOutlinedIcon sx={{ fontSize: 14 }} />
                            <span>Điểm CinePoints</span>
                        </span>
                        <p className="text-base font-bold text-[#131416] mt-1">
                            {Number(customer.points).toLocaleString("vi-VN")}
                        </p>
                    </div>

                    <div className="p-3 rounded-lg bg-[#dcfae5] border border-[#1e7b4f]/20 text-center">
                        <span className="text-[11px] font-semibold text-[#1e7b4f] flex items-center justify-center gap-1">
                            <PaymentsOutlinedIcon sx={{ fontSize: 14 }} />
                            <span>Tổng chi tiêu</span>
                        </span>
                        <p className="text-base font-bold text-[#04250e] mt-1">
                            {Number(customer.totalSpent).toLocaleString("vi-VN")} ₫
                        </p>
                    </div>

                    <div className="p-3 rounded-lg bg-[#fffbeb] border border-[#a86f0c]/25 text-center">
                        <span className="text-[11px] font-semibold text-[#92400e] flex items-center justify-center gap-1">
                            <ConfirmationNumberOutlinedIcon sx={{ fontSize: 14 }} />
                            <span>Số vé đã mua</span>
                        </span>
                        <p className="text-base font-bold text-[#92400e] mt-1">
                            {customer.totalBookings} vé
                        </p>
                    </div>
                </div>

                {/* Detail Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1">
                        <span className="text-[11px] text-[#5d5f60] flex items-center gap-1">
                            <EmailOutlinedIcon sx={{ fontSize: 14 }} />
                            <span>Email liên hệ:</span>
                        </span>
                        <p className="font-semibold text-[#131416] break-all">{customer.email}</p>
                    </div>

                    <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1">
                        <span className="text-[11px] text-[#5d5f60] flex items-center gap-1">
                            <PhoneOutlinedIcon sx={{ fontSize: 14 }} />
                            <span>Số điện thoại:</span>
                        </span>
                        <p className="font-semibold text-[#131416] tabular-nums">{customer.phoneNumber}</p>
                    </div>

                    <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1">
                        <span className="text-[11px] text-[#5d5f60] flex items-center gap-1">
                            <StorefrontOutlinedIcon sx={{ fontSize: 14 }} />
                            <span>Rạp xem thường xuyên:</span>
                        </span>
                        <p className="font-semibold text-[#131416]">{customer.preferredCinema || "Chưa xác định"}</p>
                    </div>

                    <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1 tabular-nums">
                        <span className="text-[11px] text-[#5d5f60] flex items-center gap-1">
                            <AccessTimeOutlinedIcon sx={{ fontSize: 14 }} />
                            <span>Lần đăng nhập cuối:</span>
                        </span>
                        <p className="font-semibold text-[#131416]">
                            {dayjs(customer.lastLogin).format("HH:mm - DD/MM/YYYY")}
                        </p>
                    </div>

                    <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1 sm:col-span-2 tabular-nums">
                        <span className="text-[11px] text-[#5d5f60] flex items-center gap-1">
                            <CalendarMonthOutlinedIcon sx={{ fontSize: 14 }} />
                            <span>Ngày đăng ký tài khoản:</span>
                        </span>
                        <p className="font-semibold text-[#131416]">
                            {dayjs(customer.createdAt).format("DD/MM/YYYY [lúc] HH:mm")}
                        </p>
                    </div>
                </div>

                {customer.notes && (
                    <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] text-xs">
                        <span className="font-semibold text-[#131416] block mb-1">Ghi chú quản trị:</span>
                        <p className="text-[#5d5f60] leading-relaxed">{customer.notes}</p>
                    </div>
                )}

                <div className="pt-3 flex items-center justify-between border-t border-[#f0f1f2]">
                    <span className="text-xs text-[#5d5f60]">
                        Tình trạng hiện tại:{" "}
                        <strong className={isActive ? "text-[#1e7b4f]" : "text-[#c4242a]"}>
                            {statusConfig.label}
                        </strong>
                    </span>

                    <button
                        type="button"
                        onClick={() => {
                            onToggleStatus(customer);
                            onClose();
                        }}
                        className={`h-8 inline-flex items-center gap-1.5 px-3.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                            isActive
                                ? "bg-[#ffedea] text-[#c4242a] border-[#c4242a]/30 hover:bg-[#ffdcd6]"
                                : "bg-[#dcfae5] text-[#04250e] border-[#1e7b4f]/30 hover:bg-[#c8f3d5]"
                        }`}
                    >
                        {isActive ? (
                            <>
                                <BlockOutlinedIcon sx={{ fontSize: 15 }} />
                                <span>Khóa tài khoản</span>
                            </>
                        ) : (
                            <>
                                <CheckCircleOutlineOutlinedIcon sx={{ fontSize: 15 }} />
                                <span>Mở khóa tài khoản</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </AdminModalLayout>
    );
}
