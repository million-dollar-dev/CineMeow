import React from "react";
import { Dialog, CircularProgress } from "@mui/material";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";

/**
 * Standard Dialog Paper configuration adhering to CineMeow Design System
 */
const ADMIN_MODAL_PAPER_PROPS = {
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
};

/**
 * Retained empty component for caller compatibility (flat framed-sheet modals omit decorative stripes)
 */
export function AdminModalTopStripe() {
    return null;
}

/**
 * Standard Modal Header Component
 */
export function AdminModalHeader({
    icon,
    title,
    subtitle,
    mode = "add",
    badgeText,
    onClose,
    children, // Additional actions such as tab switchers or sample templates
}) {
    const isAdd = mode === "add";
    const badgeLabel = badgeText || (isAdd ? "Tạo mới" : "Cập nhật");

    return (
        <div className="px-6 py-4 border-b border-[#f0f1f2] flex items-center justify-between bg-white shrink-0">
            {/* Left: Icon & Title info */}
            <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#f4f6f8] text-[#1d5fbf] flex items-center justify-center shrink-0">
                    {icon}
                </div>

                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <h2 className="text-base font-semibold text-[#131416] tracking-tight truncate">
                            {title}
                        </h2>
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#f4f6f8] text-[#5d5f60] shrink-0">
                            {badgeLabel}
                        </span>
                    </div>

                    {subtitle && (
                        <p className="text-xs text-[#5d5f60] mt-0.5 truncate">
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>

            {/* Right: Actions & Close Button */}
            <div className="flex items-center gap-2 shrink-0">
                {children}

                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-md hover:bg-[#ebedee] text-[#5d5f60] hover:text-[#131416] flex items-center justify-center transition-colors cursor-pointer"
                        title="Đóng cửa sổ"
                        aria-label="Đóng cửa sổ"
                    >
                        <CloseOutlinedIcon sx={{ fontSize: 18 }} />
                    </button>
                )}
            </div>
        </div>
    );
}

/**
 * Standard Modal Footer Component
 */
export function AdminModalFooter({
    onClose,
    onSubmit,
    isSubmitting = false,
    cancelLabel = "Hủy bỏ",
    submitLabel = "Lưu thay đổi",
    submitIcon = <CheckCircleOutlineOutlinedIcon sx={{ fontSize: 16 }} />,
    requiredHint = "* Các trường có dấu sao đỏ là bắt buộc nhập",
    showSubmit = true,
    submitDisabled = false,
}) {
    return (
        <div className="px-6 py-3.5 border-t border-[#f0f1f2] bg-[#f4f6f8]/60 flex items-center justify-between gap-3 shrink-0">
            <span className="text-xs text-[#5d5f60]">
                {requiredHint}
            </span>

            <div className="flex items-center gap-2">
                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium cursor-pointer transition-colors"
                    >
                        {cancelLabel}
                    </button>
                )}

                {showSubmit && (
                    <button
                        type={onSubmit ? "button" : "submit"}
                        onClick={onSubmit}
                        disabled={isSubmitting || submitDisabled}
                        className="h-8 px-4 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
                    >
                        {isSubmitting ? (
                            <>
                                <CircularProgress size={14} color="inherit" />
                                <span>Đang xử lý...</span>
                            </>
                        ) : (
                            <>
                                {submitIcon}
                                <span>{submitLabel}</span>
                            </>
                        )}
                    </button>
                )}
            </div>
        </div>
    );
}

/**
 * Complete Plug-and-Play Admin Modal Component
 */
export default function AdminModalLayout({
    open,
    onClose,
    maxWidth = "lg",
    mode = "add",
    icon,
    title,
    subtitle,
    badgeText,
    isSubmitting = false,
    onSubmit, // If wrapped in a form, pass null and wrap children in <form> with onSubmit
    cancelLabel = "Hủy bỏ",
    submitLabel,
    requiredHint,
    showFooter = true,
    showSubmit = true,
    submitDisabled = false,
    extraHeaderActions,
    children,
}) {
    const isAdd = mode === "add";
    const defaultSubmitLabel = isAdd ? "Tạo Mới" : "Lưu Thay Đổi";

    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullWidth
            maxWidth={maxWidth}
            slotProps={{ paper: ADMIN_MODAL_PAPER_PROPS }}
        >
            <AdminModalTopStripe />

            <AdminModalHeader
                icon={icon}
                title={title}
                subtitle={subtitle}
                mode={mode}
                badgeText={badgeText}
                onClose={onClose}
            >
                {extraHeaderActions}
            </AdminModalHeader>

            <div className="flex-1 overflow-y-auto">
                {children}
            </div>

            {showFooter && (
                <AdminModalFooter
                    onClose={onClose}
                    onSubmit={onSubmit}
                    isSubmitting={isSubmitting}
                    cancelLabel={cancelLabel}
                    submitLabel={submitLabel || defaultSubmitLabel}
                    requiredHint={requiredHint}
                    showSubmit={showSubmit}
                    submitDisabled={submitDisabled}
                />
            )}
        </Dialog>
    );
}
