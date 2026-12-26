import React, { useState, useEffect } from "react";
import AdminModalLayout from "../AdminModalLayout.jsx";

// Material UI Icons
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";

export default function ChangePasswordModal({
    open,
    onClose,
    user,
    onSuccess,
}) {
    const [formData, setFormData] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    });

    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            setFormData({
                currentPassword: "",
                newPassword: "",
                confirmPassword: "",
            });
            setShowCurrentPassword(false);
            setShowNewPassword(false);
            setShowConfirmPassword(false);
            setErrors({});
            setIsSubmitting(false);
        }
    }, [open]);

    const validate = () => {
        const nextErrors = {};

        if (!formData.currentPassword) {
            nextErrors.currentPassword = "Vui lòng nhập mật khẩu hiện tại";
        }

        if (!formData.newPassword) {
            nextErrors.newPassword = "Vui lòng nhập mật khẩu mới";
        } else if (formData.newPassword.length < 6) {
            nextErrors.newPassword = "Mật khẩu mới phải có ít nhất 6 ký tự";
        } else if (formData.currentPassword && formData.newPassword === formData.currentPassword) {
            nextErrors.newPassword = "Mật khẩu mới không được trùng với mật khẩu hiện tại";
        }

        if (!formData.confirmPassword) {
            nextErrors.confirmPassword = "Vui lòng xác nhận mật khẩu mới";
        } else if (formData.newPassword && formData.confirmPassword !== formData.newPassword) {
            nextErrors.confirmPassword = "Mật khẩu xác nhận không trùng khớp";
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
            if (onSuccess) {
                onSuccess();
            }
            onClose();
        }, 350);
    };

    return (
        <AdminModalLayout
            open={open}
            onClose={onClose}
            maxWidth="sm"
            mode="edit"
            icon={<VerifiedUserOutlinedIcon />}
            title="Đổi mật khẩu quản trị"
            subtitle={`Cập nhật mật khẩu đăng nhập an toàn cho tài khoản @${user?.username || "admin"}`}
            badgeText="Bảo mật"
            isSubmitting={isSubmitting}
            onSubmit={handleSubmit}
            submitLabel="Cập nhật mật khẩu"
            submitIcon={<CheckCircleOutlineOutlinedIcon sx={{ fontSize: 16 }} />}
            requiredHint="* Mật khẩu tối thiểu 6 ký tự"
        >
            <form onSubmit={handleSubmit} className="p-6 space-y-4 bg-white">
                <div className="p-3.5 rounded-lg border border-[#1d5fbf]/25 bg-[#eef4fc] text-[#131416] text-xs flex items-start gap-2.5">
                    <ShieldOutlinedIcon sx={{ fontSize: 18 }} className="text-[#1d5fbf] shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                        Để bảo vệ an toàn cho hệ thống rạp CineMeow, mật khẩu nên bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt.
                    </p>
                </div>

                <div>
                    <label className="text-xs font-semibold text-[#131416] flex items-center gap-1 mb-1.5">
                        <LockOutlinedIcon sx={{ fontSize: 15 }} className="text-[#5d5f60]" />
                        <span>Mật khẩu hiện tại</span>
                        <span className="text-[#c4242a]">*</span>
                    </label>
                    <div className="relative">
                        <input
                            type={showCurrentPassword ? "text" : "password"}
                            value={formData.currentPassword}
                            onChange={(e) =>
                                setFormData({ ...formData, currentPassword: e.target.value })
                            }
                            placeholder="Nhập mật khẩu hiện tại"
                            className={`w-full px-3.5 py-2 pr-10 rounded-lg border text-xs font-medium outline-none transition-colors bg-[#f9fbfc] ${
                                errors.currentPassword
                                    ? "border-[#c4242a]"
                                    : "border-[#e8eaec] focus:bg-white focus:border-[#1d5fbf]"
                            }`}
                        />
                        <button
                            type="button"
                            onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5d5f60] hover:text-[#131416] cursor-pointer p-0.5"
                            title={showCurrentPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                        >
                            {showCurrentPassword ? (
                                <VisibilityOffOutlinedIcon sx={{ fontSize: 18 }} />
                            ) : (
                                <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />
                            )}
                        </button>
                    </div>
                    {errors.currentPassword && (
                        <p className="text-[11px] font-medium text-[#c4242a] mt-1">
                            {errors.currentPassword}
                        </p>
                    )}
                </div>

                <div>
                    <label className="text-xs font-semibold text-[#131416] flex items-center gap-1 mb-1.5">
                        <LockOutlinedIcon sx={{ fontSize: 15 }} className="text-[#5d5f60]" />
                        <span>Mật khẩu mới</span>
                        <span className="text-[#c4242a]">*</span>
                    </label>
                    <div className="relative">
                        <input
                            type={showNewPassword ? "text" : "password"}
                            value={formData.newPassword}
                            onChange={(e) =>
                                setFormData({ ...formData, newPassword: e.target.value })
                            }
                            placeholder="Tối thiểu 6 ký tự"
                            className={`w-full px-3.5 py-2 pr-10 rounded-lg border text-xs font-medium outline-none transition-colors bg-[#f9fbfc] ${
                                errors.newPassword
                                    ? "border-[#c4242a]"
                                    : "border-[#e8eaec] focus:bg-white focus:border-[#1d5fbf]"
                            }`}
                        />
                        <button
                            type="button"
                            onClick={() => setShowNewPassword(!showNewPassword)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5d5f60] hover:text-[#131416] cursor-pointer p-0.5"
                            title={showNewPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                        >
                            {showNewPassword ? (
                                <VisibilityOffOutlinedIcon sx={{ fontSize: 18 }} />
                            ) : (
                                <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />
                            )}
                        </button>
                    </div>
                    {errors.newPassword && (
                        <p className="text-[11px] font-medium text-[#c4242a] mt-1">
                            {errors.newPassword}
                        </p>
                    )}
                </div>

                <div>
                    <label className="text-xs font-semibold text-[#131416] flex items-center gap-1 mb-1.5">
                        <LockOutlinedIcon sx={{ fontSize: 15 }} className="text-[#5d5f60]" />
                        <span>Xác nhận mật khẩu mới</span>
                        <span className="text-[#c4242a]">*</span>
                    </label>
                    <div className="relative">
                        <input
                            type={showConfirmPassword ? "text" : "password"}
                            value={formData.confirmPassword}
                            onChange={(e) =>
                                setFormData({ ...formData, confirmPassword: e.target.value })
                            }
                            placeholder="Nhập lại mật khẩu mới"
                            className={`w-full px-3.5 py-2 pr-10 rounded-lg border text-xs font-medium outline-none transition-colors bg-[#f9fbfc] ${
                                errors.confirmPassword
                                    ? "border-[#c4242a]"
                                    : "border-[#e8eaec] focus:bg-white focus:border-[#1d5fbf]"
                            }`}
                        />
                        <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5d5f60] hover:text-[#131416] cursor-pointer p-0.5"
                            title={showConfirmPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                        >
                            {showConfirmPassword ? (
                                <VisibilityOffOutlinedIcon sx={{ fontSize: 18 }} />
                            ) : (
                                <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />
                            )}
                        </button>
                    </div>
                    {errors.confirmPassword && (
                        <p className="text-[11px] font-medium text-[#c4242a] mt-1">
                            {errors.confirmPassword}
                        </p>
                    )}
                </div>
            </form>
        </AdminModalLayout>
    );
}
