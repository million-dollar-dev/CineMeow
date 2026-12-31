import React, { useState, useMemo, useRef } from "react";
import { useDispatch } from "react-redux";
import {
    Button,
    Tooltip,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
} from "@mui/material";

// Redux
import { openSnackbar } from "../redux/slices/snackbarSlice.js";

// Constants & Defaults
import {
    SETTINGS_STORAGE_KEY,
    DEFAULT_APP_SETTINGS,
    SETTINGS_TABS,
} from "../constants/settingsConstants.js";

// Components
import StatCard from "../components/OverviewStats/StatCard.jsx";

// Icons
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import RestartAltOutlinedIcon from "@mui/icons-material/RestartAltOutlined";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import FileUploadOutlinedIcon from "@mui/icons-material/FileUploadOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import LoyaltyOutlinedIcon from "@mui/icons-material/LoyaltyOutlined";
import NotificationsActiveOutlinedIcon from "@mui/icons-material/NotificationsActiveOutlined";
import TuneOutlinedIcon from "@mui/icons-material/TuneOutlined";
import TimerOutlinedIcon from "@mui/icons-material/TimerOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import PhoneInTalkOutlinedIcon from "@mui/icons-material/PhoneInTalkOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import QrCode2OutlinedIcon from "@mui/icons-material/QrCode2Outlined";
import EventSeatOutlinedIcon from "@mui/icons-material/EventSeatOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import HelpOutlineOutlinedIcon from "@mui/icons-material/HelpOutlineOutlined";
import FastfoodOutlinedIcon from "@mui/icons-material/FastfoodOutlined";
import LockResetOutlinedIcon from "@mui/icons-material/LockResetOutlined";
import CampaignOutlinedIcon from "@mui/icons-material/CampaignOutlined";
import BuildCircleOutlinedIcon from "@mui/icons-material/BuildCircleOutlined";
import CheckOutlinedIcon from "@mui/icons-material/CheckOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";

export default function SettingsPage() {
    const dispatch = useDispatch();
    const fileInputRef = useRef(null);

    // 1. Initial State from localStorage with fallback
    const [settings, setSettings] = useState(() => {
        try {
            const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                return {
                    ...DEFAULT_APP_SETTINGS,
                    ...parsed,
                    booking: { ...DEFAULT_APP_SETTINGS.booking, ...(parsed.booking || {}) },
                    payment: {
                        ...DEFAULT_APP_SETTINGS.payment,
                        ...(parsed.payment || {}),
                        gateways: parsed.payment?.gateways || DEFAULT_APP_SETTINGS.payment.gateways,
                    },
                    loyalty: { ...DEFAULT_APP_SETTINGS.loyalty, ...(parsed.loyalty || {}) },
                    notifications: { ...DEFAULT_APP_SETTINGS.notifications, ...(parsed.notifications || {}) },
                    general: { ...DEFAULT_APP_SETTINGS.general, ...(parsed.general || {}) },
                };
            }
        } catch (e) {
            console.error("Failed to parse settings from localStorage:", e);
        }
        return DEFAULT_APP_SETTINGS;
    });

    const [activeTab, setActiveTab] = useState("booking");
    const [isSaving, setIsSaving] = useState(false);
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    const [confirmResetOpen, setConfirmResetOpen] = useState(false);

    // Calculate active payment gateways count
    const activeGatewaysCount = useMemo(() => {
        return settings.payment?.gateways?.filter((g) => g.enabled).length || 0;
    }, [settings.payment]);

    // Top Stat KPI Cards
    const stats = useMemo(
        () => [
            {
                title: "Thời gian giữ ghế",
                value: `${settings.booking.seatHoldTimeoutMinutes} Phút`,
                subtitle: "Tự động hoàn trả khi hết hạn",
                icon: <TimerOutlinedIcon fontSize="medium" />,
                bigIcon: <TimerOutlinedIcon fontSize="inherit" />,
                bgColor: "#1976d2",
            },
            {
                title: "Cổng thanh toán",
                value: `${activeGatewaysCount} Cổng bật`,
                subtitle: "VNPay, MoMo, ZaloPay, Thẻ QT",
                icon: <PaymentsOutlinedIcon fontSize="medium" />,
                bigIcon: <PaymentsOutlinedIcon fontSize="inherit" />,
                bgColor: "#2e7d32",
            },
            {
                title: "Tỷ lệ tích điểm",
                value: `${settings.loyalty.earnPointRate}% Hóa đơn`,
                subtitle: `1 Điểm = ${(settings.loyalty.pointRedeemValue || 1000).toLocaleString("vi-VN")} ₫`,
                icon: <LoyaltyOutlinedIcon fontSize="medium" />,
                bigIcon: <LoyaltyOutlinedIcon fontSize="inherit" />,
                bgColor: "#f57c00",
            },
            {
                title: "Trạng thái vận hành",
                value: settings.general.maintenanceMode ? "Đang bảo trì" : "Trực tuyến 100%",
                subtitle: settings.general.maintenanceMode ? "Tạm đóng kênh đặt vé" : "Mọi dịch vụ hoạt động",
                icon: <ShieldOutlinedIcon fontSize="medium" />,
                bigIcon: <ShieldOutlinedIcon fontSize="inherit" />,
                bgColor: settings.general.maintenanceMode ? "#e11d48" : "#0284c7",
            },
        ],
        [settings, activeGatewaysCount]
    );

    // Helpers to update nested state
    const updateSection = (section, key, value) => {
        setSettings((prev) => ({
            ...prev,
            [section]: {
                ...prev[section],
                [key]: value,
            },
        }));
        setHasUnsavedChanges(true);
    };

    // Helper to toggle or update a specific gateway
    const updateGateway = (gatewayId, key, value) => {
        setSettings((prev) => {
            const updated = prev.payment.gateways.map((g) =>
                g.id === gatewayId ? { ...g, [key]: value } : g
            );
            return {
                ...prev,
                payment: {
                    ...prev.payment,
                    gateways: updated,
                },
            };
        });
        setHasUnsavedChanges(true);
    };

    // Save settings to localStorage
    const handleSaveSettings = () => {
        setIsSaving(true);
        setTimeout(() => {
            try {
                localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
                setIsSaving(false);
                setHasUnsavedChanges(false);
                dispatch(
                    openSnackbar({
                        message: "Lưu cấu hình hệ thống ứng dụng CineMeow thành công!",
                        type: "success",
                    })
                );
            } catch (error) {
                setIsSaving(false);
                dispatch(
                    openSnackbar({
                        message: "Lỗi lưu cấu hình: " + error.message,
                        type: "error",
                    })
                );
            }
        }, 350);
    };

    // Reset to defaults
    const handleConfirmReset = () => {
        setSettings(DEFAULT_APP_SETTINGS);
        localStorage.removeItem(SETTINGS_STORAGE_KEY);
        setConfirmResetOpen(false);
        setHasUnsavedChanges(false);
        dispatch(
            openSnackbar({
                message: "Đã khôi phục toàn bộ cấu hình về giá trị mặc định của nhà sản xuất!",
                type: "info",
            })
        );
    };

    // Export configuration to JSON file
    const handleExportConfig = () => {
        try {
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(settings, null, 2));
            const downloadAnchor = document.createElement("a");
            downloadAnchor.setAttribute("href", dataStr);
            downloadAnchor.setAttribute("download", `cinemeow_settings_${new Date().toISOString().slice(0, 10)}.json`);
            document.body.appendChild(downloadAnchor);
            downloadAnchor.click();
            downloadAnchor.remove();
            dispatch(
                openSnackbar({
                    message: "Đã xuất file cấu hình JSON thành công!",
                    type: "success",
                })
            );
        } catch (error) {
            dispatch(
                openSnackbar({
                    message: "Lỗi xuất file: " + error.message,
                    type: "error",
                })
            );
        }
    };

    // Import configuration from JSON file
    const handleImportConfig = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const imported = JSON.parse(event.target?.result);
                if (!imported.booking || !imported.payment) {
                    throw new Error("File cấu hình không đúng định dạng CineMeow.");
                }
                setSettings({
                    ...DEFAULT_APP_SETTINGS,
                    ...imported,
                    booking: { ...DEFAULT_APP_SETTINGS.booking, ...(imported.booking || {}) },
                    payment: {
                        ...DEFAULT_APP_SETTINGS.payment,
                        ...(imported.payment || {}),
                        gateways: imported.payment?.gateways || DEFAULT_APP_SETTINGS.payment.gateways,
                    },
                    loyalty: { ...DEFAULT_APP_SETTINGS.loyalty, ...(imported.loyalty || {}) },
                    notifications: { ...DEFAULT_APP_SETTINGS.notifications, ...(imported.notifications || {}) },
                    general: { ...DEFAULT_APP_SETTINGS.general, ...(imported.general || {}) },
                });
                setHasUnsavedChanges(true);
                dispatch(
                    openSnackbar({
                        message: "Đã tải cấu hình từ file! Vui lòng bấm 'Lưu cấu hình' để áp dụng.",
                        type: "success",
                    })
                );
            } catch (err) {
                dispatch(
                    openSnackbar({
                        message: "Không thể nhập cấu hình: " + err.message,
                        type: "error",
                    })
                );
            }
        };
        reader.readAsText(file);
        // Reset file input
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    return (
        <div className="w-full py-6 space-y-6">
            {/* Hidden file input for import */}
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleImportConfig}
                accept=".json"
                className="hidden"
            />

            {/* 1. HEADER BANNER */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-6">
                <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <h2 className="text-2xl font-bold text-[#131416] tracking-tight flex items-center gap-2.5">
                            <SettingsOutlinedIcon className="text-[#1d5fbf]" sx={{ fontSize: 26 }} />
                            <span>Cấu hình hệ thống</span>
                        </h2>
                        {hasUnsavedChanges && (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#fffbeb] text-[#92400e] border border-[#a86f0c]/25 flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#a86f0c]" />
                                Có thay đổi chưa lưu
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-[#5d5f60] mt-1">
                        Quản lý quy tắc giữ chỗ, cổng thanh toán trực tuyến, điểm thưởng thành viên, vé điện tử và vận hành hệ thống CineMeow
                    </p>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 sm:flex sm:flex-nowrap sm:items-center gap-2 w-full xl:w-auto shrink-0 justify-start xl:justify-end">
                    <Button
                        variant="outlined"
                        onClick={() => setConfirmResetOpen(true)}
                        startIcon={<RestartAltOutlinedIcon sx={{ fontSize: 17 }} />}
                        sx={{
                            height: "36px",
                            minHeight: "36px",
                            whiteSpace: "nowrap",
                            textTransform: "none",
                            fontWeight: 600,
                            fontSize: "12px",
                            borderRadius: "8px",
                            borderColor: "#e8eaec",
                            backgroundColor: "#ffffff",
                            color: "#131416",
                            px: { xs: 1.5, sm: 2 },
                            "&:hover": { borderColor: "#cdced1", backgroundColor: "#f4f6f8" },
                        }}
                    >
                        Đặt lại mặc định
                    </Button>

                    <Button
                        variant="outlined"
                        onClick={handleExportConfig}
                        startIcon={<FileDownloadOutlinedIcon sx={{ fontSize: 17 }} />}
                        sx={{
                            height: "36px",
                            minHeight: "36px",
                            whiteSpace: "nowrap",
                            textTransform: "none",
                            fontWeight: 600,
                            fontSize: "12px",
                            borderRadius: "8px",
                            borderColor: "#e8eaec",
                            backgroundColor: "#ffffff",
                            color: "#131416",
                            px: { xs: 1.5, sm: 2 },
                            "&:hover": { borderColor: "#cdced1", backgroundColor: "#f4f6f8" },
                        }}
                    >
                        Xuất JSON
                    </Button>

                    <Button
                        variant="outlined"
                        onClick={() => fileInputRef.current?.click()}
                        startIcon={<FileUploadOutlinedIcon sx={{ fontSize: 17 }} />}
                        sx={{
                            height: "36px",
                            minHeight: "36px",
                            whiteSpace: "nowrap",
                            textTransform: "none",
                            fontWeight: 600,
                            fontSize: "12px",
                            borderRadius: "8px",
                            borderColor: "#e8eaec",
                            backgroundColor: "#ffffff",
                            color: "#131416",
                            px: { xs: 1.5, sm: 2 },
                            "&:hover": { borderColor: "#cdced1", backgroundColor: "#f4f6f8" },
                        }}
                    >
                        Nhập file
                    </Button>

                    <Button
                        variant="contained"
                        disableElevation
                        onClick={handleSaveSettings}
                        disabled={isSaving}
                        startIcon={
                            isSaving ? (
                                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                                <SaveOutlinedIcon sx={{ fontSize: 17 }} />
                            )
                        }
                        sx={{
                            height: "36px",
                            minHeight: "36px",
                            whiteSpace: "nowrap",
                            textTransform: "none",
                            fontWeight: 600,
                            fontSize: "12px",
                            borderRadius: "8px",
                            px: { xs: 2, sm: 2.5 },
                            backgroundColor: "#1d5fbf",
                            "&:hover": {
                                backgroundColor: "#174ca0",
                            },
                        }}
                    >
                        {isSaving ? "Đang lưu..." : "Lưu cấu hình"}
                    </Button>
                </div>
            </div>

            {/* 2. STATS KPI OVERVIEW GRID (Strict CSS Grid Standard) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {stats.map((stat, index) => (
                    <StatCard
                        key={index}
                        title={stat.title}
                        value={stat.value}
                        subtitle={stat.subtitle}
                        icon={stat.icon}
                        bigIcon={stat.bigIcon}
                        bgColor={stat.bgColor}
                        loading={false}
                    />
                ))}
            </div>

            {/* 3. MAIN WORKSPACE */}
            <div className="w-full flex flex-col gap-6">
                {/* TAB NAVIGATION PILLS */}
                <div className="bg-white p-1.5 rounded-lg border border-[#e8eaec] flex flex-wrap gap-1">
                    {SETTINGS_TABS.map((tab) => {
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                                    isActive
                                        ? "bg-[#1d5fbf] text-white"
                                        : "text-[#5d5f60] hover:text-[#131416] hover:bg-[#f4f6f8]"
                                }`}
                            >
                                <span>{tab.label}</span>
                                <span
                                    className={`px-1.5 py-0.5 rounded text-[11px] font-semibold tabular-nums ${
                                        isActive
                                            ? "bg-white/20 text-white"
                                            : "bg-[#f4f6f8] text-[#5d5f60]"
                                    }`}
                                >
                                    {tab.badge}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* TAB PANEL 1: ĐẶT VÉ & GIỮ GHẾ */}
                {activeTab === "booking" && (
                    <div className="bg-white rounded-lg border border-[#e8eaec] p-6 space-y-6">
                        <div className="border-b border-[#f0f1f2] pb-4">
                            <h3 className="text-base font-bold text-[#131416] flex items-center gap-2">
                                <ConfirmationNumberOutlinedIcon className="text-[#1d5fbf]" sx={{ fontSize: 20 }} />
                                <span>Quy tắc đặt vé & Khóa giữ chỗ</span>
                            </h3>
                            <p className="text-xs text-[#5d5f60] mt-1">
                                Cấu hình cơ chế giải phóng ghế tự động, số vé tối đa và các thuật toán xếp chỗ thông minh
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {/* Seat Hold Timeout */}
                            <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] hover:bg-white hover:border-[#1d5fbf]/40 transition-colors space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-[#131416] flex items-center gap-1.5">
                                        <TimerOutlinedIcon sx={{ fontSize: 16 }} className="text-[#1d5fbf]" />
                                        <span>Thời gian giữ ghế tạm thời</span>
                                    </label>
                                    <span className="text-xs font-semibold text-[#1d5fbf] bg-[#eef4fc] px-2 py-0.5 rounded-md tabular-nums">
                                        {settings.booking.seatHoldTimeoutMinutes} phút
                                    </span>
                                </div>
                                <p className="text-[11px] text-[#5d5f60]">
                                    Thời gian tối đa khách hàng có để hoàn tất thanh toán trước khi ghế tự động mở lại cho người khác.
                                </p>
                                <div className="flex items-center gap-3 pt-2">
                                    <input
                                        type="range"
                                        min="3"
                                        max="20"
                                        step="1"
                                        value={settings.booking.seatHoldTimeoutMinutes}
                                        onChange={(e) => updateSection("booking", "seatHoldTimeoutMinutes", Number(e.target.value))}
                                        className="w-full accent-[#1d5fbf] cursor-pointer"
                                    />
                                </div>
                                <div className="flex items-center gap-1.5 pt-1">
                                    {[5, 10, 15].map((val) => (
                                        <button
                                            key={val}
                                            type="button"
                                            onClick={() => updateSection("booking", "seatHoldTimeoutMinutes", val)}
                                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer tabular-nums ${
                                                settings.booking.seatHoldTimeoutMinutes === val
                                                    ? "border-[#1d5fbf] bg-[#eef4fc] text-[#1d5fbf]"
                                                    : "border-[#e8eaec] text-[#5d5f60] hover:bg-[#f4f6f8]"
                                            }`}
                                        >
                                            {val} phút
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Max Tickets Per Order */}
                            <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] hover:bg-white hover:border-[#1d5fbf]/40 transition-colors space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-[#131416] flex items-center gap-1.5">
                                        <EventSeatOutlinedIcon sx={{ fontSize: 16 }} className="text-[#1d5fbf]" />
                                        <span>Số vé tối đa / 1 đơn hàng</span>
                                    </label>
                                    <span className="text-xs font-semibold text-[#1d5fbf] bg-[#eef4fc] px-2 py-0.5 rounded-md tabular-nums">
                                        {settings.booking.maxTicketsPerOrder} vé
                                    </span>
                                </div>
                                <p className="text-[11px] text-[#5d5f60]">
                                    Hạn chế đầu cơ vé đối với các phim bom tấn và suất chiếu đặc biệt vào dịp cao điểm.
                                </p>
                                <div className="flex items-center gap-3 pt-2">
                                    <input
                                        type="range"
                                        min="2"
                                        max="16"
                                        step="1"
                                        value={settings.booking.maxTicketsPerOrder}
                                        onChange={(e) => updateSection("booking", "maxTicketsPerOrder", Number(e.target.value))}
                                        className="w-full accent-[#1d5fbf] cursor-pointer"
                                    />
                                </div>
                                <div className="flex items-center gap-1.5 pt-1">
                                    {[4, 6, 8, 10].map((val) => (
                                        <button
                                            key={val}
                                            type="button"
                                            onClick={() => updateSection("booking", "maxTicketsPerOrder", val)}
                                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer tabular-nums ${
                                                settings.booking.maxTicketsPerOrder === val
                                                    ? "border-[#1d5fbf] bg-[#eef4fc] text-[#1d5fbf]"
                                                    : "border-[#e8eaec] text-[#5d5f60] hover:bg-[#f4f6f8]"
                                            }`}
                                        >
                                            {val} vé
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Stop Online Booking Before Showtime */}
                            <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] hover:bg-white hover:border-[#1d5fbf]/40 transition-colors space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-[#131416] flex items-center gap-1.5">
                                        <LockResetOutlinedIcon sx={{ fontSize: 16 }} className="text-[#a86f0c]" />
                                        <span>Ngừng bán online trước giờ chiếu</span>
                                    </label>
                                    <span className="text-xs font-semibold text-[#92400e] bg-[#fffbeb] px-2 py-0.5 rounded-md tabular-nums">
                                        {settings.booking.stopBookingBeforeShowtimeMinutes} phút
                                    </span>
                                </div>
                                <p className="text-[11px] text-[#5d5f60]">
                                    Sau mốc thời gian này, vé chỉ còn được bán trực tiếp tại quầy vé POS của rạp.
                                </p>
                                <div className="flex items-center gap-3 pt-2">
                                    <input
                                        type="range"
                                        min="0"
                                        max="60"
                                        step="5"
                                        value={settings.booking.stopBookingBeforeShowtimeMinutes}
                                        onChange={(e) => updateSection("booking", "stopBookingBeforeShowtimeMinutes", Number(e.target.value))}
                                        className="w-full accent-[#a86f0c] cursor-pointer"
                                    />
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                    {[0, 10, 15, 30].map((val) => (
                                        <button
                                            key={val}
                                            type="button"
                                            onClick={() => updateSection("booking", "stopBookingBeforeShowtimeMinutes", val)}
                                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                                                settings.booking.stopBookingBeforeShowtimeMinutes === val
                                                    ? "border-[#a86f0c] bg-[#fffbeb] text-[#92400e]"
                                                    : "border-[#e8eaec] text-[#5d5f60] hover:bg-[#f4f6f8]"
                                            }`}
                                        >
                                            {val === 0 ? "Sát giờ" : `${val} phút`}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Cleaning Buffer Minutes */}
                            <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] hover:bg-white hover:border-[#1d5fbf]/40 transition-colors space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-[#131416] flex items-center gap-1.5">
                                        <BuildCircleOutlinedIcon sx={{ fontSize: 16 }} className="text-[#1e7b4f]" />
                                        <span>Khoảng nghỉ dọn phòng giữa 2 suất</span>
                                    </label>
                                    <span className="text-xs font-semibold text-[#04250e] bg-[#dcfae5] px-2 py-0.5 rounded-md tabular-nums">
                                        {settings.booking.cleaningBufferMinutes} phút
                                    </span>
                                </div>
                                <p className="text-[11px] text-[#5d5f60]">
                                    Thời gian đệm tối thiểu để nhân viên vệ sinh rạp, kiểm tra thiết bị âm thanh và chuẩn bị suất kế tiếp.
                                </p>
                                <div className="flex items-center gap-3 pt-2">
                                    <input
                                        type="range"
                                        min="10"
                                        max="45"
                                        step="5"
                                        value={settings.booking.cleaningBufferMinutes}
                                        onChange={(e) => updateSection("booking", "cleaningBufferMinutes", Number(e.target.value))}
                                        className="w-full accent-[#1e7b4f] cursor-pointer"
                                    />
                                </div>
                                <div className="flex items-center gap-1.5 pt-1">
                                    {[15, 20, 25, 30].map((val) => (
                                        <button
                                            key={val}
                                            type="button"
                                            onClick={() => updateSection("booking", "cleaningBufferMinutes", val)}
                                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer tabular-nums ${
                                                settings.booking.cleaningBufferMinutes === val
                                                    ? "border-[#1e7b4f] bg-[#dcfae5] text-[#04250e]"
                                                    : "border-[#e8eaec] text-[#5d5f60] hover:bg-[#f4f6f8]"
                                            }`}
                                        >
                                            {val} phút
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Feature Toggles */}
                        <div className="pt-2 space-y-3">
                            <h4 className="text-xs font-semibold text-[#131416]">
                                Tính năng thuật toán thông minh
                            </h4>

                            {/* Toggle: Chống tạo ghế cô đơn */}
                            <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] flex items-center justify-between gap-4">
                                <div className="space-y-0.5">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-[#131416]">
                                            Thuật toán chống để lại ghế cô đơn (Orphan Seat Prevention)
                                        </span>
                                        <span className="px-2 py-0.5 text-[11px] font-semibold bg-[#dcfae5] text-[#04250e] rounded-md">
                                            Khuyên dùng
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-[#5d5f60]">
                                        Ngăn người dùng để lại đúng 1 ghế trống đơn độc giữa 2 ghế đã đặt hoặc cạnh lối đi, giúp tối ưu 100% công suất rạp.
                                    </p>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                    <input
                                        type="checkbox"
                                        checked={settings.booking.preventSingleOrphanSeat}
                                        onChange={(e) => updateSection("booking", "preventSingleOrphanSeat", e.target.checked)}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-[#e8eaec] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#cdced1] after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[#1d5fbf]" />
                                </label>
                            </div>

                            {/* Toggle: Gợi ý bán kèm F&B */}
                            <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] flex items-center justify-between gap-4">
                                <div className="space-y-0.5">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-[#131416]">
                                            Bán kèm Combo Bắp Nước (F&B Cross-Sell)
                                        </span>
                                        <FastfoodOutlinedIcon className="text-[#a86f0c]" sx={{ fontSize: 16 }} />
                                    </div>
                                    <p className="text-[11px] text-[#5d5f60]">
                                        Tự động hiển thị màn hình chọn bắp nước ưu đãi ngay sau bước chọn ghế trước khi vào cổng thanh toán.
                                    </p>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                    <input
                                        type="checkbox"
                                        checked={settings.booking.enableComboUpsell}
                                        onChange={(e) => updateSection("booking", "enableComboUpsell", e.target.checked)}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-[#e8eaec] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#cdced1] after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[#1d5fbf]" />
                                </label>
                            </div>

                            {/* Toggle: Chuyển nhượng vé qua số điện thoại */}
                            <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] flex items-center justify-between gap-4">
                                <div className="space-y-0.5">
                                    <span className="text-xs font-semibold text-[#131416]">
                                        Cho phép khách hàng chuyển nhượng vé online
                                    </span>
                                    <p className="text-[11px] text-[#5d5f60]">
                                        Người mua có thể tặng vé cho bạn bè thông qua số điện thoại hoặc email đã đăng ký thành viên CineMeow.
                                    </p>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                    <input
                                        type="checkbox"
                                        checked={settings.booking.allowTicketTransfer}
                                        onChange={(e) => updateSection("booking", "allowTicketTransfer", e.target.checked)}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-[#e8eaec] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#cdced1] after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[#1d5fbf]" />
                                </label>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB PANEL 2: CỔNG THANH TOÁN & TÀI CHÍNH */}
                {activeTab === "payment" && (
                    <div className="bg-white rounded-lg border border-[#e8eaec] p-6 space-y-6">
                        <div className="border-b border-[#f0f1f2] pb-4">
                            <h3 className="text-base font-bold text-[#131416] flex items-center gap-2">
                                <PaymentsOutlinedIcon className="text-[#1e7b4f]" sx={{ fontSize: 20 }} />
                                <span>Cổng thanh toán & Chính sách tài chính</span>
                            </h3>
                            <p className="text-xs text-[#5d5f60] mt-1">
                                Kích hoạt các cổng thanh toán trực tuyến, thuế VAT và cơ chế tự động hoàn tiền
                            </p>
                        </div>

                        {/* Gateways List */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h4 className="text-xs font-semibold text-[#131416]">
                                    Danh sách cổng thanh toán trực tuyến ({activeGatewaysCount}/5 đang bật)
                                </h4>
                            </div>

                            {settings.payment.gateways.map((gw) => (
                                <div
                                    key={gw.id}
                                    className={`p-4 rounded-lg border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                                        gw.enabled
                                            ? "border-[#e8eaec] bg-white hover:border-[#1d5fbf]/40"
                                            : "border-[#e8eaec] bg-[#f9fbfc] opacity-70"
                                    }`}
                                >
                                    <div className="flex items-start gap-3.5">
                                        <div
                                            className="w-11 h-11 rounded-lg flex items-center justify-center font-bold text-xs text-white shrink-0"
                                            style={{ backgroundColor: gw.color }}
                                        >
                                            {gw.code}
                                        </div>

                                        <div className="space-y-0.5">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-xs font-semibold text-[#131416]">{gw.name}</span>
                                                <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#f4f6f8] text-[#5d5f60]">
                                                    {gw.badge}
                                                </span>
                                                {gw.isSandbox ? (
                                                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#fffbeb] text-[#92400e] border border-[#a86f0c]/25">
                                                        Sandbox Test
                                                    </span>
                                                ) : (
                                                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#dcfae5] text-[#04250e] border border-[#1e7b4f]/25">
                                                        Production Live
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-[11px] text-[#5d5f60]">{gw.description}</p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-4 self-end sm:self-center shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => updateGateway(gw.id, "isSandbox", !gw.isSandbox)}
                                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                                                gw.isSandbox
                                                    ? "border-[#a86f0c]/30 bg-[#fffbeb] text-[#92400e]"
                                                    : "border-[#e8eaec] bg-[#f4f6f8] text-[#5d5f60] hover:bg-[#ebedee]"
                                            }`}
                                        >
                                            {gw.isSandbox ? "Chế độ Test" : "Chế độ Live"}
                                        </button>

                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={gw.enabled}
                                                onChange={(e) => updateGateway(gw.id, "enabled", e.target.checked)}
                                                className="sr-only peer"
                                            />
                                            <div className="w-11 h-6 bg-[#e8eaec] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#cdced1] after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[#1e7b4f]" />
                                        </label>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Financial & Invoicing Rules */}
                        <div className="pt-2 border-t border-[#f0f1f2] grid grid-cols-1 md:grid-cols-2 gap-5">
                            {/* VAT Rate */}
                            <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-[#131416] flex items-center gap-1.5">
                                        <ReceiptLongOutlinedIcon sx={{ fontSize: 16 }} className="text-[#1d5fbf]" />
                                        <span>Thuế suất VAT xuất hóa đơn</span>
                                    </label>
                                    <span className="text-xs font-semibold text-[#1d5fbf] bg-[#eef4fc] px-2 py-0.5 rounded-md tabular-nums">
                                        {settings.payment.vatRatePercent}%
                                    </span>
                                </div>
                                <p className="text-[11px] text-[#5d5f60]">
                                    Mức thuế suất giá trị gia tăng áp dụng khi xuất hóa đơn bán vé và dịch vụ bắp nước.
                                </p>
                                <div className="flex items-center gap-2 pt-2">
                                    {[0, 5, 8, 10].map((rate) => (
                                        <button
                                            key={rate}
                                            type="button"
                                            onClick={() => updateSection("payment", "vatRatePercent", rate)}
                                            className={`flex-1 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                                                settings.payment.vatRatePercent === rate
                                                    ? "border-[#1d5fbf] bg-[#eef4fc] text-[#1d5fbf]"
                                                    : "border-[#e8eaec] bg-white text-[#5d5f60] hover:bg-[#f4f6f8]"
                                            }`}
                                        >
                                            {rate}% VAT
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Payment Timeout */}
                            <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-[#131416] flex items-center gap-1.5">
                                        <TimerOutlinedIcon sx={{ fontSize: 16 }} className="text-[#1d5fbf]" />
                                        <span>Thời gian chờ cổng thanh toán</span>
                                    </label>
                                    <span className="text-xs font-semibold text-[#1d5fbf] bg-[#eef4fc] px-2 py-0.5 rounded-md tabular-nums">
                                        {settings.payment.paymentTimeoutSeconds} giây
                                    </span>
                                </div>
                                <p className="text-[11px] text-[#5d5f60]">
                                    Thời gian tối đa chờ phản hồi webhook IPN từ VNPay, MoMo trước khi hủy giao dịch.
                                </p>
                                <div className="flex items-center gap-2 pt-2">
                                    {[180, 300, 480, 600].map((sec) => (
                                        <button
                                            key={sec}
                                            type="button"
                                            onClick={() => updateSection("payment", "paymentTimeoutSeconds", sec)}
                                            className={`flex-1 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                                                settings.payment.paymentTimeoutSeconds === sec
                                                    ? "border-[#1d5fbf] bg-[#eef4fc] text-[#1d5fbf]"
                                                    : "border-[#e8eaec] bg-white text-[#5d5f60] hover:bg-[#f4f6f8]"
                                            }`}
                                        >
                                            {sec / 60} phút
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Additional Payment Toggles */}
                        <div className="space-y-3">
                            <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] flex items-center justify-between gap-4">
                                <div className="space-y-0.5">
                                    <span className="text-xs font-semibold text-[#131416]">
                                        Tự động hoàn tiền khi giao dịch giữ chỗ thất bại
                                    </span>
                                    <p className="text-[11px] text-[#5d5f60]">
                                        Nếu tiền đã trừ từ tài khoản ngân hàng nhưng hệ thống ghi nhận quá hạn giữ ghế, tự động hoàn trả 100% tiền vào ví CinePoint hoặc tài khoản gốc.
                                    </p>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                    <input
                                        type="checkbox"
                                        checked={settings.payment.autoRefundOnFailure}
                                        onChange={(e) => updateSection("payment", "autoRefundOnFailure", e.target.checked)}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-[#e8eaec] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#cdced1] after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[#1e7b4f]" />
                                </label>
                            </div>

                            <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] flex items-center justify-between gap-4">
                                <div className="space-y-0.5">
                                    <span className="text-xs font-semibold text-[#131416]">
                                        Tự động phát hành Hóa đơn điện tử (E-Invoice)
                                    </span>
                                    <p className="text-[11px] text-[#5d5f60]">
                                        Tự động tạo số hóa đơn GTGT hợp lệ của Tổng cục Thuế và gửi link tra cứu về email người đặt.
                                    </p>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                    <input
                                        type="checkbox"
                                        checked={settings.payment.enableEInvoice}
                                        onChange={(e) => updateSection("payment", "enableEInvoice", e.target.checked)}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-[#e8eaec] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#cdced1] after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[#1e7b4f]" />
                                </label>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB PANEL 3: THÀNH VIÊN & TÍCH ĐIỂM (CineMeow Rewards) */}
                {activeTab === "loyalty" && (
                    <div className="bg-white rounded-lg border border-[#e8eaec] p-6 space-y-6">
                        <div className="border-b border-[#f0f1f2] pb-4">
                            <h3 className="text-base font-bold text-[#131416] flex items-center gap-2">
                                <LoyaltyOutlinedIcon className="text-[#a86f0c]" sx={{ fontSize: 20 }} />
                                <span>Hội viên CineMeow Club & Điểm thưởng CinePoint</span>
                            </h3>
                            <p className="text-xs text-[#5d5f60] mt-1">
                                Cấu hình tỷ lệ hoàn điểm, quy đổi điểm sang tiền mặt và chính sách quà tặng thành viên mới
                            </p>
                        </div>

                        {/* Loyalty Master Switch */}
                        <div className="p-4 rounded-lg border border-[#a86f0c]/25 bg-[#fffbeb]/60 flex items-center justify-between gap-4">
                            <div className="space-y-0.5">
                                <span className="text-xs font-semibold text-[#131416]">
                                    Kích hoạt chương trình khách hàng thân thiết CineMeow Club
                                </span>
                                <p className="text-[11px] text-[#5d5f60]">
                                    Khi bật, khách hàng đăng nhập sẽ được tự động tích lũy CinePoint khi mua vé và bắp nước.
                                </p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                <input
                                    type="checkbox"
                                    checked={settings.loyalty.enableLoyaltyProgram}
                                    onChange={(e) => updateSection("loyalty", "enableLoyaltyProgram", e.target.checked)}
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-[#e8eaec] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#cdced1] after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[#a86f0c]" />
                            </label>
                        </div>

                        {/* Loyalty Rates Form */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {/* Earn Point Rate */}
                            <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-[#131416]">
                                        Tỷ lệ tích điểm (% Hóa đơn)
                                    </label>
                                    <span className="text-xs font-semibold text-[#92400e] bg-[#fffbeb] px-2 py-0.5 rounded-md tabular-nums">
                                        {settings.loyalty.earnPointRate}%
                                    </span>
                                </div>
                                <p className="text-[11px] text-[#5d5f60]">
                                    Ví dụ: Hóa đơn 100.000 ₫ với tỷ lệ 5% sẽ tích được 5 điểm CinePoint.
                                </p>
                                <div className="flex items-center gap-2 pt-2">
                                    {[3, 5, 7, 10].map((rate) => (
                                        <button
                                            key={rate}
                                            type="button"
                                            onClick={() => updateSection("loyalty", "earnPointRate", rate)}
                                            className={`flex-1 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                                                settings.loyalty.earnPointRate === rate
                                                    ? "border-[#a86f0c] bg-[#fffbeb] text-[#92400e]"
                                                    : "border-[#e8eaec] bg-white text-[#5d5f60] hover:bg-[#f4f6f8]"
                                            }`}
                                        >
                                            {rate}%
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Point Redeem Value */}
                            <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-[#131416]">
                                        Giá trị quy đổi (1 CinePoint)
                                    </label>
                                    <span className="text-xs font-semibold text-[#1d5fbf] bg-[#eef4fc] px-2 py-0.5 rounded-md tabular-nums">
                                        {settings.loyalty.pointRedeemValue.toLocaleString("vi-VN")} ₫
                                    </span>
                                </div>
                                <p className="text-[11px] text-[#5d5f60]">
                                    Giá trị quy đổi trực tiếp khi dùng điểm để khấu trừ tiền mua vé xem phim.
                                </p>
                                <div className="flex items-center gap-2 pt-2">
                                    {[500, 1000, 2000].map((val) => (
                                        <button
                                            key={val}
                                            type="button"
                                            onClick={() => updateSection("loyalty", "pointRedeemValue", val)}
                                            className={`flex-1 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                                                settings.loyalty.pointRedeemValue === val
                                                    ? "border-[#1d5fbf] bg-[#eef4fc] text-[#1d5fbf]"
                                                    : "border-[#e8eaec] bg-white text-[#5d5f60] hover:bg-[#f4f6f8]"
                                            }`}
                                        >
                                            {val.toLocaleString("vi-VN")} ₫
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Max Point Redeem Percent */}
                            <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-[#131416]">
                                        Mức khấu trừ điểm tối đa / 1 đơn
                                    </label>
                                    <span className="text-xs font-semibold text-[#131416] bg-[#ebedee] px-2 py-0.5 rounded-md tabular-nums">
                                        Tối đa {settings.loyalty.maxPointRedeemPercent}%
                                    </span>
                                </div>
                                <p className="text-[11px] text-[#5d5f60]">
                                    Khách hàng chỉ được dùng điểm thanh toán tối đa tỷ lệ này trên tổng giá trị đơn hàng.
                                </p>
                                <div className="flex items-center gap-2 pt-2">
                                    {[30, 50, 70, 100].map((pct) => (
                                        <button
                                            key={pct}
                                            type="button"
                                            onClick={() => updateSection("loyalty", "maxPointRedeemPercent", pct)}
                                            className={`flex-1 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                                                settings.loyalty.maxPointRedeemPercent === pct
                                                    ? "border-[#131416] bg-[#131416] text-white"
                                                    : "border-[#e8eaec] bg-white text-[#5d5f60] hover:bg-[#f4f6f8]"
                                            }`}
                                        >
                                            {pct}%
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Welcome Points */}
                            <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-[#131416]">
                                        Điểm thưởng chào mừng thành viên mới
                                    </label>
                                    <span className="text-xs font-semibold text-[#04250e] bg-[#dcfae5] px-2 py-0.5 rounded-md tabular-nums">
                                        +{settings.loyalty.welcomePoints} Điểm
                                    </span>
                                </div>
                                <p className="text-[11px] text-[#5d5f60]">
                                    Tặng ngay vào ví điểm khi tài khoản mới xác thực số điện thoại và email thành công.
                                </p>
                                <div className="flex items-center gap-2 pt-2">
                                    {[10, 20, 50, 100].map((pts) => (
                                        <button
                                            key={pts}
                                            type="button"
                                            onClick={() => updateSection("loyalty", "welcomePoints", pts)}
                                            className={`flex-1 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                                                settings.loyalty.welcomePoints === pts
                                                    ? "border-[#1e7b4f] bg-[#dcfae5] text-[#04250e]"
                                                    : "border-[#e8eaec] bg-white text-[#5d5f60] hover:bg-[#f4f6f8]"
                                            }`}
                                        >
                                            +{pts}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Additional Loyalty Toggles */}
                        <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] flex items-center justify-between gap-4">
                            <div className="space-y-0.5">
                                <span className="text-xs font-semibold text-[#131416]">
                                    Tự động nâng hạng thẻ thành viên theo chi tiêu năm (Auto-tiering)
                                </span>
                                <p className="text-[11px] text-[#5d5f60]">
                                    Tự động nâng cấp hạng thẻ: Member → Silver (tích lũy &gt; 1 triệu) → Gold (&gt; 3 triệu) → Diamond (&gt; 7 triệu).
                                </p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                <input
                                    type="checkbox"
                                    checked={settings.loyalty.autoTierUpgrade}
                                    onChange={(e) => updateSection("loyalty", "autoTierUpgrade", e.target.checked)}
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-[#e8eaec] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#cdced1] after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[#a86f0c]" />
                            </label>
                        </div>
                    </div>
                )}

                {/* TAB PANEL 4: VÉ ĐIỆN TỬ & THÔNG BÁO */}
                {activeTab === "notifications" && (
                    <div className="bg-white rounded-lg border border-[#e8eaec] p-6 space-y-6">
                        <div className="border-b border-[#f0f1f2] pb-4">
                            <h3 className="text-base font-bold text-[#131416] flex items-center gap-2">
                                <NotificationsActiveOutlinedIcon className="text-[#1d5fbf]" sx={{ fontSize: 20 }} />
                                <span>Vé điện tử QR & Kênh thông báo khách hàng</span>
                            </h3>
                            <p className="text-xs text-[#5d5f60] mt-1">
                                Quản lý mã QR động chống gian lận, gửi thông báo qua ZNS/Email và chính sách tự hủy vé
                            </p>
                        </div>

                        {/* E-Ticket QR Configuration */}
                        <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] space-y-3">
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-[#131416]">
                                            Kích hoạt Vé điện tử với mã QR động chống gian lận
                                        </span>
                                        <QrCode2OutlinedIcon className="text-[#1d5fbf]" sx={{ fontSize: 18 }} />
                                    </div>
                                    <p className="text-[11px] text-[#5d5f60]">
                                        Mã QR trên app sẽ tự động xoay vòng mã bảo mật định kỳ để chống chụp ảnh màn hình bán lại vé giả.
                                    </p>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                    <input
                                        type="checkbox"
                                        checked={settings.notifications.enableQrTicket}
                                        onChange={(e) => updateSection("notifications", "enableQrTicket", e.target.checked)}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-[#e8eaec] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#cdced1] after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[#1d5fbf]" />
                                </label>
                            </div>

                            {settings.notifications.enableQrTicket && (
                                <div className="pt-2 border-t border-[#e8eaec] flex items-center justify-between">
                                    <span className="text-xs font-medium text-[#5d5f60]">
                                        Chu kỳ đổi mới mã QR bảo mật:
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        {[15, 30, 60].map((interval) => (
                                            <button
                                                key={interval}
                                                type="button"
                                                onClick={() => updateSection("notifications", "dynamicQrIntervalSeconds", interval)}
                                                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer tabular-nums ${
                                                    settings.notifications.dynamicQrIntervalSeconds === interval
                                                        ? "border-[#1d5fbf] bg-[#eef4fc] text-[#1d5fbf]"
                                                        : "border-[#e8eaec] bg-white text-[#5d5f60] hover:bg-[#f4f6f8]"
                                                }`}
                                            >
                                                {interval} giây
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Notification Channels */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] flex items-center justify-between gap-3">
                                <div className="space-y-0.5">
                                    <span className="text-xs font-semibold text-[#131416] flex items-center gap-1.5">
                                        <EmailOutlinedIcon sx={{ fontSize: 16 }} className="text-[#1d5fbf]" />
                                        <span>Gửi vé điện tử qua Email</span>
                                    </span>
                                    <p className="text-[11px] text-[#5d5f60]">
                                        Tự động gửi email kèm file PDF vé và mã barcode khi thanh toán thành công.
                                    </p>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                    <input
                                        type="checkbox"
                                        checked={settings.notifications.sendEmailTicket}
                                        onChange={(e) => updateSection("notifications", "sendEmailTicket", e.target.checked)}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-[#e8eaec] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#cdced1] after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[#1d5fbf]" />
                                </label>
                            </div>

                            <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] flex items-center justify-between gap-3">
                                <div className="space-y-0.5">
                                    <span className="text-xs font-semibold text-[#131416] flex items-center gap-1.5">
                                        <PhoneInTalkOutlinedIcon sx={{ fontSize: 16 }} className="text-[#1e7b4f]" />
                                        <span>Gửi tin nhắn Zalo ZNS / SMS</span>
                                    </span>
                                    <p className="text-[11px] text-[#5d5f60]">
                                        Gửi tin nhắn xác nhận mã đơn và số ghế qua Official Account Zalo CineMeow.
                                    </p>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                    <input
                                        type="checkbox"
                                        checked={settings.notifications.sendSmsZnsNotification}
                                        onChange={(e) => updateSection("notifications", "sendSmsZnsNotification", e.target.checked)}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-[#e8eaec] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#cdced1] after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[#1e7b4f]" />
                                </label>
                            </div>
                        </div>

                        {/* Ticket Cancellation Policy */}
                        <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <span className="text-xs font-semibold text-[#131416]">
                                        Chính sách cho phép khách hàng tự hủy vé trên App
                                    </span>
                                    <p className="text-[11px] text-[#5d5f60]">
                                        Cho phép người dùng bấm "Hủy vé" trực tiếp trên lịch sử đơn hàng để nhận hoàn tiền hoặc điểm CinePoint.
                                    </p>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                    <input
                                        type="checkbox"
                                        checked={settings.notifications.allowTicketCancellation}
                                        onChange={(e) => updateSection("notifications", "allowTicketCancellation", e.target.checked)}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-[#e8eaec] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#cdced1] after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[#c4242a]" />
                                </label>
                            </div>

                            {settings.notifications.allowTicketCancellation && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#e8eaec]">
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <label className="text-xs font-medium text-[#5d5f60]">
                                                Hạn hủy vé tối thiểu trước giờ chiếu:
                                            </label>
                                            <span className="text-xs font-semibold text-[#c4242a] tabular-nums">
                                                {settings.notifications.cancellationCutoffMinutes} phút
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            {[60, 120, 180].map((val) => (
                                                <button
                                                    key={val}
                                                    type="button"
                                                    onClick={() => updateSection("notifications", "cancellationCutoffMinutes", val)}
                                                    className={`flex-1 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer tabular-nums ${
                                                        settings.notifications.cancellationCutoffMinutes === val
                                                            ? "border-[#c4242a] bg-[#ffedea] text-[#831c1e]"
                                                            : "border-[#e8eaec] bg-white text-[#5d5f60] hover:bg-[#f4f6f8]"
                                                    }`}
                                                >
                                                    {val / 60} tiếng
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <label className="text-xs font-medium text-[#5d5f60]">
                                                Phí khấu trừ khi hủy vé (% giá vé):
                                            </label>
                                            <span className="text-xs font-semibold text-[#131416] tabular-nums">
                                                {settings.notifications.cancellationFeePercent}%
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            {[0, 10, 20, 30].map((val) => (
                                                <button
                                                    key={val}
                                                    type="button"
                                                    onClick={() => updateSection("notifications", "cancellationFeePercent", val)}
                                                    className={`flex-1 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer tabular-nums ${
                                                        settings.notifications.cancellationFeePercent === val
                                                            ? "border-[#131416] bg-[#131416] text-white"
                                                            : "border-[#e8eaec] bg-white text-[#5d5f60] hover:bg-[#f4f6f8]"
                                                    }`}
                                                >
                                                    {val === 0 ? "Miễn phí" : `${val}%`}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* TAB PANEL 5: THƯƠNG HIỆU & VẬN HÀNH */}
                {activeTab === "general" && (
                    <div className="bg-white rounded-lg border border-[#e8eaec] p-6 space-y-6">
                        <div className="border-b border-[#f0f1f2] pb-4">
                            <h3 className="text-base font-bold text-[#131416] flex items-center gap-2">
                                <TuneOutlinedIcon className="text-[#1d5fbf]" sx={{ fontSize: 20 }} />
                                <span>Thông tin thương hiệu & Trạng thái vận hành</span>
                            </h3>
                            <p className="text-xs text-[#5d5f60] mt-1">
                                Cấu hình tổng đài hỗ trợ, email CSKH, chế độ bảo trì khẩn cấp và thông báo toàn hệ thống
                            </p>
                        </div>

                        {/* Brand Info Form */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div>
                                <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                    Tên nền tảng hiển thị
                                </label>
                                <input
                                    type="text"
                                    value={settings.general.appName}
                                    onChange={(e) => updateSection("general", "appName", e.target.value)}
                                    className="w-full px-3.5 py-2 text-xs font-medium rounded-lg border border-[#e8eaec] bg-[#f9fbfc] focus:bg-white focus:border-[#1d5fbf] focus:outline-none transition-colors"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                    Hotline hỗ trợ khách hàng
                                </label>
                                <input
                                    type="text"
                                    value={settings.general.hotline}
                                    onChange={(e) => updateSection("general", "hotline", e.target.value)}
                                    className="w-full px-3.5 py-2 text-xs font-medium rounded-lg border border-[#e8eaec] bg-[#f9fbfc] focus:bg-white focus:border-[#1d5fbf] focus:outline-none transition-colors tabular-nums"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                    Email chăm sóc khách hàng
                                </label>
                                <input
                                    type="email"
                                    value={settings.general.supportEmail}
                                    onChange={(e) => updateSection("general", "supportEmail", e.target.value)}
                                    className="w-full px-3.5 py-2 text-xs font-medium rounded-lg border border-[#e8eaec] bg-[#f9fbfc] focus:bg-white focus:border-[#1d5fbf] focus:outline-none transition-colors"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                    Đường dẫn Điều khoản & Chính sách
                                </label>
                                <input
                                    type="text"
                                    value={settings.general.termsUrl}
                                    onChange={(e) => updateSection("general", "termsUrl", e.target.value)}
                                    className="w-full px-3.5 py-2 text-xs font-medium rounded-lg border border-[#e8eaec] bg-[#f9fbfc] focus:bg-white focus:border-[#1d5fbf] focus:outline-none transition-colors"
                                />
                            </div>
                        </div>

                        {/* Maintenance Mode */}
                        <div className={`p-4 rounded-lg border transition-colors ${
                            settings.general.maintenanceMode
                                ? "border-[#c4242a]/35 bg-[#ffedea]/60"
                                : "border-[#e8eaec] bg-[#f9fbfc]"
                        }`}>
                            <div className="flex items-center justify-between gap-4">
                                <div className="space-y-0.5">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-[#131416]">
                                            Chế độ bảo trì hệ thống (Maintenance Mode)
                                        </span>
                                        {settings.general.maintenanceMode && (
                                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#c4242a] text-white">
                                                Đang kích hoạt
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[11px] text-[#5d5f60]">
                                        Khi bật, toàn bộ ứng dụng Client sẽ tạm dừng cho phép đặt vé mới và hiển thị màn hình bảo trì nâng cấp.
                                    </p>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                    <input
                                        type="checkbox"
                                        checked={settings.general.maintenanceMode}
                                        onChange={(e) => updateSection("general", "maintenanceMode", e.target.checked)}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-[#e8eaec] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#cdced1] after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[#c4242a]" />
                                </label>
                            </div>

                            {settings.general.maintenanceMode && (
                                <div className="mt-3 pt-3 border-t border-[#c4242a]/20">
                                    <label className="block text-[11px] font-semibold text-[#831c1e] mb-1">
                                        Thông điệp bảo trì hiển thị tới khách hàng:
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={settings.general.maintenanceMessage}
                                        onChange={(e) => updateSection("general", "maintenanceMessage", e.target.value)}
                                        className="w-full p-2.5 text-xs font-medium rounded-lg border border-[#c4242a]/30 bg-white focus:outline-none focus:border-[#c4242a] text-[#131416]"
                                    />
                                </div>
                            )}
                        </div>

                        {/* Broadcast Alert Banner */}
                        <div className="p-4 rounded-lg border border-[#e8eaec] bg-[#f9fbfc] space-y-3">
                            <div className="flex items-center justify-between gap-4">
                                <div className="space-y-0.5">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-[#131416]">
                                            Thông báo khẩn cấp toàn hệ thống (Broadcast Announcement)
                                        </span>
                                        <CampaignOutlinedIcon className="text-[#a86f0c]" sx={{ fontSize: 18 }} />
                                    </div>
                                    <p className="text-[11px] text-[#5d5f60]">
                                        Hiển thị một thanh banner nổi bật ở đầu trang ứng dụng khách hàng (khuyến mãi đặc biệt, bão tuyết hoặc cập nhật).
                                    </p>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                    <input
                                        type="checkbox"
                                        checked={settings.general.broadcastAlertEnabled}
                                        onChange={(e) => updateSection("general", "broadcastAlertEnabled", e.target.checked)}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-[#e8eaec] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#cdced1] after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-[#a86f0c]" />
                                </label>
                            </div>

                            {settings.general.broadcastAlertEnabled && (
                                <div className="pt-2 border-t border-[#e8eaec]">
                                    <label className="block text-[11px] font-semibold text-[#131416] mb-1">
                                        Nội dung thông báo phát thanh:
                                    </label>
                                    <input
                                        type="text"
                                        value={settings.general.broadcastAlertMessage}
                                        onChange={(e) => updateSection("general", "broadcastAlertMessage", e.target.value)}
                                        className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-[#e8eaec] bg-white focus:outline-none focus:border-[#a86f0c] text-[#131416]"
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* FLOATING BOTTOM SAVE BAR WHEN HAS UNSAVED CHANGES */}
            {hasUnsavedChanges && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#131416] text-white px-5 py-2.5 rounded-lg border border-[#353736] flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#f57c00]" />
                        <span className="text-xs font-semibold text-white">
                            Bạn có thay đổi cấu hình chưa lưu
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setConfirmResetOpen(true)}
                            className="h-8 px-3 rounded-md text-xs font-semibold text-[#cdced1] hover:text-white hover:bg-[#232528] transition-colors cursor-pointer"
                        >
                            Khôi phục
                        </button>
                        <button
                            type="button"
                            onClick={handleSaveSettings}
                            disabled={isSaving}
                            className="h-8 px-4 rounded-md text-xs font-semibold text-white bg-[#1d5fbf] hover:bg-[#174ca0] transition-colors cursor-pointer flex items-center gap-1.5"
                        >
                            {isSaving && <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                            <span>{isSaving ? "Đang lưu..." : "Lưu thay đổi"}</span>
                        </button>
                    </div>
                </div>
            )}

            {/* CONFIRM RESET DIALOG */}
            <Dialog
                open={confirmResetOpen}
                onClose={() => setConfirmResetOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{
                    elevation: 0,
                    sx: {
                        borderRadius: "12px",
                        border: "1px solid #e8eaec",
                        overflow: "hidden",
                    },
                }}
            >
                <div className="px-6 py-4 border-b border-[#f0f1f2] bg-white flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#fffbeb] text-[#a86f0c] flex items-center justify-center shrink-0">
                        <WarningAmberOutlinedIcon sx={{ fontSize: 19 }} />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-[#131416] leading-snug">
                            Khôi phục cấu hình mặc định?
                        </h3>
                        <p className="text-xs text-[#5d5f60]">
                            Tất cả thông số tùy chỉnh sẽ trở về giá trị ban đầu
                        </p>
                    </div>
                </div>

                <div className="px-6 py-4 bg-white">
                    <p className="text-xs text-[#5d5f60] leading-relaxed">
                        Thao tác này sẽ đặt lại tất cả các thông số đặt vé, cổng thanh toán, điểm thưởng và thông báo về giá trị tiêu chuẩn ban đầu. Bạn có chắc chắn muốn thực hiện?
                    </p>
                </div>

                <div className="px-6 py-3.5 border-t border-[#f0f1f2] bg-[#f4f6f8]/60 flex items-center justify-end gap-2">
                    <Button
                        onClick={() => setConfirmResetOpen(false)}
                        sx={{
                            height: "32px",
                            textTransform: "none",
                            fontSize: "12px",
                            fontWeight: 600,
                            color: "#5d5f60",
                            borderRadius: "6px",
                            border: "1px solid #e8eaec",
                            backgroundColor: "#ffffff",
                            px: 2,
                            "&:hover": { backgroundColor: "#f4f6f8" },
                        }}
                    >
                        Hủy bỏ
                    </Button>
                    <Button
                        onClick={handleConfirmReset}
                        variant="contained"
                        disableElevation
                        sx={{
                            height: "32px",
                            textTransform: "none",
                            fontSize: "12px",
                            fontWeight: 600,
                            borderRadius: "6px",
                            bgcolor: "#c4242a",
                            px: 2.5,
                            "&:hover": { bgcolor: "#a61c22" },
                        }}
                    >
                        Đặt lại ngay
                    </Button>
                </div>
            </Dialog>
        </div>
    );
}
