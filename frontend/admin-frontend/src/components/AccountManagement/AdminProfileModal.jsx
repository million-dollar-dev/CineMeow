import React, { useState, useEffect } from "react";
import AdminModalLayout from "../AdminModalLayout.jsx";
import { ADMIN_ROLES } from "../../constants/accountConstants.js";
import dayjs from "dayjs";

// Material UI Icons
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import LockResetOutlinedIcon from "@mui/icons-material/LockResetOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";

export default function AdminProfileModal({
    open,
    onClose,
    user,
    onUpdateProfile,
    onOpenChangePassword,
}) {
    const [formData, setFormData] = useState({
        fullName: "",
        email: "",
        phoneNumber: "",
    });
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (open && user) {
            setFormData({
                fullName: user.fullName || "",
                email: user.email || "",
                phoneNumber: user.phoneNumber || "",
            });
            setErrors({});
            setIsSubmitting(false);
        }
    }, [open, user]);

    if (!user) return null;

    const roleInfo = ADMIN_ROLES[user.role] || ADMIN_ROLES.SUPER_ADMIN;

    const initials = user.fullName
        ? user.fullName
              .split(" ")
              .filter(Boolean)
              .slice(-2)
              .map((w) => w[0])
              .join("")
              .toUpperCase()
        : "AD";

    const validate = () => {
        const nextErrors = {};
        if (!formData.fullName.trim()) {
            nextErrors.fullName = "Vui lòng nhập họ và tên";
        }
        if (!formData.email.trim()) {
            nextErrors.email = "Vui lòng nhập email";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
            nextErrors.email = "Email không hợp lệ";
        }
        if (!formData.phoneNumber.trim()) {
            nextErrors.phoneNumber = "Vui lòng nhập số điện thoại";
        }
        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = (e) => {
        if (e) e.preventDefault();
        if (!validate()) return;

        setIsSubmitting(true);
        setTimeout(() => {
            setIsSubmitting(false);
            if (onUpdateProfile) {
                onUpdateProfile(formData);
            }
        }, 300);
    };

    return (
        <AdminModalLayout
            open={open}
            onClose={onClose}
            maxWidth="sm"
            mode="edit"
            icon={<PersonOutlineOutlinedIcon />}
            title="Thông tin tài khoản"
            subtitle="Hồ sơ quản trị viên và thông tin liên hệ công vụ"
            badgeText={user.id || "Cá nhân"}
            isSubmitting={isSubmitting}
            onSubmit={handleSubmit}
            submitLabel="Lưu thay đổi"
            submitIcon={<SaveOutlinedIcon sx={{ fontSize: 16 }} />}
            requiredHint="* Các trường có dấu sao đỏ là bắt buộc nhập"
        >
            <form onSubmit={handleSubmit} className="p-6 space-y-5 bg-white">
                {/* Profile Hero Card */}
                <div className="p-4 rounded-lg bg-[#131416] border border-[#353736] text-white flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                        <div className="relative w-12 h-12 rounded-lg bg-[#1d5fbf] text-white font-semibold text-base flex items-center justify-center shrink-0">
                            {initials}
                            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#1e7b4f] ring-2 ring-[#131416]" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-sm font-semibold text-white truncate">{user.fullName}</h3>
                                <code className="text-[11px] text-[#cdced1] bg-white/10 px-2 py-0.5 rounded">
                                    @{user.username}
                                </code>
                            </div>
                            <p className="text-xs text-[#cdced1] mt-1 flex items-center gap-1.5 truncate">
                                <StorefrontOutlinedIcon sx={{ fontSize: 14 }} className="text-[#eef4fc] shrink-0" />
                                <span className="truncate">{user.assignedCinema || "Toàn bộ hệ thống"}</span>
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onOpenChangePassword}
                        className="h-8 px-3 rounded-md border border-white/20 hover:border-white/40 bg-white/10 hover:bg-white/20 text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                        <LockResetOutlinedIcon sx={{ fontSize: 15 }} className="text-amber-300" />
                        <span>Đổi mật khẩu</span>
                    </button>
                </div>

                {/* Role Info Box */}
                <div
                    className="p-3.5 rounded-lg border text-xs flex items-center justify-between gap-3"
                    style={{
                        backgroundColor: roleInfo.bgColor,
                        borderColor: roleInfo.borderColor,
                        color: roleInfo.color,
                    }}
                >
                    <div className="flex items-center gap-2">
                        <BadgeOutlinedIcon sx={{ fontSize: 17 }} />
                        <span className="font-semibold">{roleInfo.label}</span>
                    </div>
                    <span className="text-[11px] opacity-80 truncate">{roleInfo.description}</span>
                </div>

                {/* Editable Fields */}
                <div className="space-y-4">
                    <div>
                        <label className="text-xs font-semibold text-[#131416] flex items-center gap-1 mb-1.5">
                            <PersonOutlineOutlinedIcon sx={{ fontSize: 15 }} className="text-[#5d5f60]" />
                            <span>Họ và tên</span>
                            <span className="text-[#c4242a]">*</span>
                        </label>
                        <input
                            type="text"
                            value={formData.fullName}
                            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                            placeholder="Nhập họ và tên đầy đủ"
                            className={`w-full px-3.5 py-2 rounded-lg border text-xs font-medium outline-none transition-colors bg-[#f9fbfc] ${
                                errors.fullName
                                    ? "border-[#c4242a]"
                                    : "border-[#e8eaec] focus:bg-white focus:border-[#1d5fbf]"
                            }`}
                        />
                        {errors.fullName && (
                            <p className="text-[11px] font-medium text-[#c4242a] mt-1">{errors.fullName}</p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                            <label className="text-xs font-semibold text-[#131416] flex items-center gap-1 mb-1.5">
                                <EmailOutlinedIcon sx={{ fontSize: 15 }} className="text-[#5d5f60]" />
                                <span>Email công vụ</span>
                                <span className="text-[#c4242a]">*</span>
                            </label>
                            <input
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                placeholder="name@cinemeow.vn"
                                className={`w-full px-3.5 py-2 rounded-lg border text-xs font-medium outline-none transition-colors bg-[#f9fbfc] ${
                                    errors.email
                                        ? "border-[#c4242a]"
                                        : "border-[#e8eaec] focus:bg-white focus:border-[#1d5fbf]"
                                }`}
                            />
                            {errors.email && (
                                <p className="text-[11px] font-medium text-[#c4242a] mt-1">{errors.email}</p>
                            )}
                        </div>

                        <div>
                            <label className="text-xs font-semibold text-[#131416] flex items-center gap-1 mb-1.5">
                                <PhoneOutlinedIcon sx={{ fontSize: 15 }} className="text-[#5d5f60]" />
                                <span>Số điện thoại</span>
                                <span className="text-[#c4242a]">*</span>
                            </label>
                            <input
                                type="text"
                                value={formData.phoneNumber}
                                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                                placeholder="0988 123 456"
                                className={`w-full px-3.5 py-2 rounded-lg border text-xs font-medium outline-none transition-colors bg-[#f9fbfc] tabular-nums ${
                                    errors.phoneNumber
                                        ? "border-[#c4242a]"
                                        : "border-[#e8eaec] focus:bg-white focus:border-[#1d5fbf]"
                                }`}
                            />
                            {errors.phoneNumber && (
                                <p className="text-[11px] font-medium text-[#c4242a] mt-1">{errors.phoneNumber}</p>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] text-xs">
                            <span className="text-[11px] text-[#5d5f60] flex items-center gap-1">
                                <LockOutlinedIcon sx={{ fontSize: 14 }} />
                                <span>Tên đăng nhập:</span>
                            </span>
                            <p className="font-semibold text-[#131416] mt-0.5">@{user.username}</p>
                        </div>

                        <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] text-xs tabular-nums">
                            <span className="text-[11px] text-[#5d5f60] flex items-center gap-1">
                                <AccessTimeOutlinedIcon sx={{ fontSize: 14 }} />
                                <span>Đăng nhập gần nhất:</span>
                            </span>
                            <p className="font-semibold text-[#131416] mt-0.5">
                                {user.lastLogin ? dayjs(user.lastLogin).format("HH:mm - DD/MM/YYYY") : "Hôm nay"}
                            </p>
                        </div>
                    </div>
                </div>
            </form>
        </AdminModalLayout>
    );
}
