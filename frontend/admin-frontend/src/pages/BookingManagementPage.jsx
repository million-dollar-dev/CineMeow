import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
    Dialog,
    Tooltip,
    IconButton,
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import { useDispatch } from "react-redux";
import dayjs from "dayjs";

// Redux
import { openSnackbar } from "../redux/slices/snackbarSlice.js";

// Constants & Mock
import {
    BOOKING_STORAGE_KEY,
    BOOKING_STATUS_CONFIG,
    PAYMENT_METHODS,
    BOOKING_QUICK_TABS,
    BOOKING_SORT_OPTIONS,
    CINEMA_BRANCH_FILTERS,
} from "../constants/bookingConstants.js";
import { MOCK_BOOKINGS } from "../mock/mockBookings.js";

// Components
import StatCard from "../components/OverviewStats/StatCard.jsx";
import StatusChip from "../components/StatusChip.jsx";
import BookingDetailModal from "../components/BookingManagement/BookingDetailModal.jsx";
import QuickLookupModal from "../components/BookingManagement/QuickLookupModal.jsx";
import {
    FilterToolbar,
    FilterToolbarHeader,
    FilterToolbarControls,
    FilterTabs,
    ResetFilterButton,
    ResultCountBadge,
    SearchInput,
    FilterSelect,
} from "../components/common/FilterToolbar/index.js";

// Icons
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import QrCodeScannerOutlinedIcon from "@mui/icons-material/QrCodeScannerOutlined";
import FilterListOutlinedIcon from "@mui/icons-material/FilterListOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import CurrencyExchangeOutlinedIcon from "@mui/icons-material/CurrencyExchangeOutlined";
import MailOutlineOutlinedIcon from "@mui/icons-material/MailOutlineOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import AttachMoneyOutlinedIcon from "@mui/icons-material/AttachMoneyOutlined";
import DoneAllOutlinedIcon from "@mui/icons-material/DoneAllOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import CreditCardOutlinedIcon from "@mui/icons-material/CreditCardOutlined";

export default function BookingManagementPage() {
    const dispatch = useDispatch();

    // 1. Data State & Local Storage Initialization
    const [bookings, setBookings] = useState(() => {
        try {
            const saved = localStorage.getItem(BOOKING_STORAGE_KEY);
            if (saved) return JSON.parse(saved);
        } catch (e) {
            console.error("Failed to parse saved bookings:", e);
        }
        return MOCK_BOOKINGS;
    });

    useEffect(() => {
        try {
            localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(bookings));
        } catch (e) {
            console.error("Failed to save bookings to localStorage:", e);
        }
    }, [bookings]);

    // 2. Filter & Search State
    const [statusTab, setStatusTab] = useState("ALL");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCinema, setSelectedCinema] = useState("ALL");
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("ALL");
    const [sortBy, setSortBy] = useState("NEWEST");
    const [isRefreshing, setIsRefreshing] = useState(false);

    // 3. Modals & Dialogs State
    const [selectedBooking, setSelectedBooking] = useState(null);
    const [openDetailModal, setOpenDetailModal] = useState(false);
    const [openLookupModal, setOpenLookupModal] = useState(false);

    // Check-in Confirmation Dialog
    const [bookingToCheckIn, setBookingToCheckIn] = useState(null);
    const [openCheckInDialog, setOpenCheckInDialog] = useState(false);

    // Refund Confirmation Dialog
    const [bookingToRefund, setBookingToRefund] = useState(null);
    const [openRefundDialog, setOpenRefundDialog] = useState(false);
    const [refundReason, setRefundReason] = useState("");

    // 4. Reset Filters Handler
    const handleResetFilters = () => {
        setStatusTab("ALL");
        setSearchQuery("");
        setSelectedCinema("ALL");
        setSelectedPaymentMethod("ALL");
        setSortBy("NEWEST");
    };

    // 5. Refresh Data Handler
    const handleRefresh = () => {
        setIsRefreshing(true);
        setBookings(MOCK_BOOKINGS);
        localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(MOCK_BOOKINGS));
        dispatch(
            openSnackbar({
                message: "Đã làm mới và đồng bộ toàn bộ đơn đặt vé từ máy chủ!",
                type: "success",
            })
        );
        setTimeout(() => setIsRefreshing(false), 600);
    };

    // 11. KPI Statistics Calculation
    const stats = useMemo(() => {
        const total = bookings.length;
        const totalRevenue = bookings
            .filter((b) => b.orderStatus === "PAID" || b.orderStatus === "CHECKED_IN")
            .reduce((sum, b) => sum + (b.totalAmount || 0), 0);
        const successCount = bookings.filter(
            (b) => b.orderStatus === "PAID" || b.orderStatus === "CHECKED_IN"
        ).length;
        const checkedInCount = bookings.filter((b) => b.orderStatus === "CHECKED_IN").length;

        const successRate = total > 0 ? ((successCount / total) * 100).toFixed(1) : 0;

        return [
            {
                title: "Tổng đơn đặt vé",
                value: `${total.toLocaleString()} đơn`,
                subtitle: "+14.2% so với hôm qua",
                icon: <ReceiptLongOutlinedIcon fontSize="medium" />,
                bigIcon: <ReceiptLongOutlinedIcon fontSize="inherit" />,
                bgColor: "#1976d2",
            },
            {
                title: "Doanh thu bán vé",
                value: `${totalRevenue.toLocaleString("vi-VN")} ₫`,
                subtitle: "+18.5% tăng trưởng doanh số",
                icon: <AttachMoneyOutlinedIcon fontSize="medium" />,
                bigIcon: <AttachMoneyOutlinedIcon fontSize="inherit" />,
                bgColor: "#2e7d32",
            },
            {
                title: "Thanh toán thành công",
                value: `${successRate}%`,
                subtitle: `${successCount} đơn giao dịch hợp lệ`,
                icon: <DoneAllOutlinedIcon fontSize="medium" />,
                bigIcon: <DoneAllOutlinedIcon fontSize="inherit" />,
                bgColor: "#0284c7",
            },
            {
                title: "Đã check-in vào rạp",
                value: `${checkedInCount.toLocaleString()} vé`,
                subtitle: `Tỷ lệ vào rạp: ${total > 0 ? Math.round((checkedInCount / total) * 100) : 0}%`,
                icon: <ConfirmationNumberOutlinedIcon fontSize="medium" />,
                bigIcon: <ConfirmationNumberOutlinedIcon fontSize="inherit" />,
                bgColor: "#f57c00",
            },
        ];
    }, [bookings]);

    // 12. Filter & Sort Logic
    const filteredBookings = useMemo(() => {
        let result = [...bookings];

        if (statusTab !== "ALL") {
            result = result.filter((b) => b.orderStatus === statusTab);
        }

        if (selectedCinema !== "ALL") {
            result = result.filter((b) => b.cinema?.name === selectedCinema);
        }

        if (selectedPaymentMethod !== "ALL") {
            result = result.filter((b) => b.paymentMethod === selectedPaymentMethod);
        }

        if (searchQuery.trim()) {
            const q = searchQuery.trim().toLowerCase();
            result = result.filter(
                (b) =>
                    b.orderCode.toLowerCase().includes(q) ||
                    b.ticketCode.toLowerCase().includes(q) ||
                    b.customer?.name.toLowerCase().includes(q) ||
                    b.customer?.phone.includes(q) ||
                    b.customer?.email.toLowerCase().includes(q) ||
                    b.movie?.title.toLowerCase().includes(q) ||
                    b.cinema?.name.toLowerCase().includes(q)
            );
        }

        result.sort((a, b) => {
            if (sortBy === "NEWEST") {
                return new Date(b.createdAt) - new Date(a.createdAt);
            }
            if (sortBy === "OLDEST") {
                return new Date(a.createdAt) - new Date(b.createdAt);
            }
            if (sortBy === "AMOUNT_DESC") {
                return (b.totalAmount || 0) - (a.totalAmount || 0);
            }
            if (sortBy === "AMOUNT_ASC") {
                return (a.totalAmount || 0) - (b.totalAmount || 0);
            }
            return 0;
        });

        return result;
    }, [bookings, statusTab, selectedCinema, selectedPaymentMethod, searchQuery, sortBy]);

    // 6. Export Report Handler (JSON)
    const handleExportData = () => {
        const dataStr =
            "data:text/json;charset=utf-8," +
            encodeURIComponent(JSON.stringify(filteredBookings, null, 2));
        const downloadAnchor = document.createElement("a");
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute(
            "download",
            `CineMeow_Bookings_Report_${dayjs().format("YYYYMMDD_HHmmss")}.json`
        );
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();

        dispatch(
            openSnackbar({
                message: `Đã xuất báo cáo ${filteredBookings.length} đơn đặt vé thành công!`,
                type: "success",
            })
        );
    };

    // 7. Check-in Ticket Action
    const handleConfirmCheckIn = () => {
        if (!bookingToCheckIn) return;

        const now = dayjs().format("YYYY-MM-DD HH:mm:ss");
        const updated = bookings.map((b) => {
            if (b.id === bookingToCheckIn.id) {
                const newHistory = [
                    ...(b.history || []),
                    {
                        timestamp: now,
                        action: "In vé & Check-in tại quầy",
                        actor: "Quản trị viên (Admin Portal)",
                        notes: "Xác nhận soát vé hợp lệ và in vé giấy vào phòng chiếu.",
                        status: "CHECKED_IN",
                    },
                ];
                return {
                    ...b,
                    orderStatus: "CHECKED_IN",
                    checkedInAt: now,
                    checkedInBy: "Admin Portal",
                    history: newHistory,
                };
            }
            return b;
        });

        setBookings(updated);
        setOpenCheckInDialog(false);

        if (selectedBooking && selectedBooking.id === bookingToCheckIn.id) {
            setSelectedBooking(updated.find((b) => b.id === bookingToCheckIn.id));
        }

        dispatch(
            openSnackbar({
                message: `Đã check-in và in vé thành công cho mã vé ${bookingToCheckIn.ticketCode}!`,
                type: "success",
            })
        );
        setBookingToCheckIn(null);
    };

    // 8. Refund Action
    const handleConfirmRefund = () => {
        if (!bookingToRefund) return;

        const now = dayjs().format("YYYY-MM-DD HH:mm:ss");
        const updated = bookings.map((b) => {
            if (b.id === bookingToRefund.id) {
                const newHistory = [
                    ...(b.history || []),
                    {
                        timestamp: now,
                        action: "Hủy đơn & Hoàn tiền vé",
                        actor: "Quản trị viên (Admin Portal)",
                        notes: `Lý do hoàn tiền: ${refundReason || "Khách hàng yêu cầu hủy vé hợp lệ trước giờ chiếu"}. Số tiền hoàn: ${(b.totalAmount || 0).toLocaleString("vi-VN")} ₫.`,
                        status: "REFUNDED",
                    },
                ];
                return {
                    ...b,
                    orderStatus: "REFUNDED",
                    paymentStatus: "REFUNDED",
                    history: newHistory,
                };
            }
            return b;
        });

        setBookings(updated);
        setOpenRefundDialog(false);

        if (selectedBooking && selectedBooking.id === bookingToRefund.id) {
            setSelectedBooking(updated.find((b) => b.id === bookingToRefund.id));
        }

        dispatch(
            openSnackbar({
                message: `Đã hoàn tiền ${(bookingToRefund.totalAmount || 0).toLocaleString("vi-VN")} ₫ cho đơn ${bookingToRefund.orderCode}!`,
                type: "info",
            })
        );
        setBookingToRefund(null);
        setRefundReason("");
    };

    // 9. Resend Ticket Action
    const handleResendTicket = useCallback(
        (booking) => {
            dispatch(
                openSnackbar({
                    message: `Đã gửi lại vé điện tử ${booking.ticketCode} qua Email (${booking.customer?.email}) và SMS (${booking.customer?.phone}) thành công!`,
                    type: "success",
                })
            );
        },
        [dispatch]
    );

    // 10. Copy ticket code helper
    const handleCopyCode = useCallback(
        (code, e) => {
            e.stopPropagation();
            navigator.clipboard.writeText(code);
            dispatch(
                openSnackbar({
                    message: `Đã sao chép mã ${code} vào bộ nhớ tạm!`,
                    type: "info",
                })
            );
        },
        [dispatch]
    );

    const hasActiveFilters =
        statusTab !== "ALL" ||
        Boolean(searchQuery.trim()) ||
        selectedCinema !== "ALL" ||
        selectedPaymentMethod !== "ALL" ||
        sortBy !== "NEWEST";

    // 13. DataGrid Columns Definition
    const columns = useMemo(
        () => [
            {
                field: "orderTicketCode",
                headerName: "Mã đơn & Mã vé",
                flex: 1.1,
                minWidth: 190,
                sortable: false,
                renderCell: (params) => {
                    const row = params.row;
                    return (
                        <div className="flex flex-col justify-center gap-1 w-full py-1">
                            <code className="text-xs font-bold text-[#131416] leading-tight">
                                {row.orderCode}
                            </code>
                            <div className="flex items-center gap-1">
                                <span
                                    className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#eef4fc] text-[#1d5fbf] border border-[#1d5fbf]/20 inline-flex items-center gap-1 shrink-0 self-start"
                                    style={{ height: "fit-content", lineHeight: "1.2" }}
                                >
                                    <code>{row.ticketCode}</code>
                                    <Tooltip title="Sao chép mã vé" arrow>
                                        <button
                                            type="button"
                                            onClick={(e) => handleCopyCode(row.ticketCode, e)}
                                            className="text-[#1d5fbf]/70 hover:text-[#1d5fbf] cursor-pointer p-0.5"
                                        >
                                            <ContentCopyOutlinedIcon sx={{ fontSize: 11 }} />
                                        </button>
                                    </Tooltip>
                                </span>
                            </div>
                            <span className="text-[11px] text-[#5d5f60] tabular-nums leading-none">
                                {dayjs(row.createdAt).format("HH:mm - DD/MM/YYYY")}
                            </span>
                        </div>
                    );
                },
            },
            {
                field: "customerInfo",
                headerName: "Khách hàng",
                flex: 1.4,
                minWidth: 250,
                sortable: false,
                renderCell: (params) => {
                    const row = params.row;
                    const cust = row.customer || {};
                    const initials = cust.name
                        ? cust.name
                              .split(" ")
                              .filter(Boolean)
                              .slice(-2)
                              .map((w) => w[0])
                              .join("")
                              .toUpperCase()
                        : "KH";

                    return (
                        <div className="flex items-center gap-3 w-full h-full min-w-0">
                            <div className="w-8.5 h-8.5 rounded-lg bg-[#eef4fc] text-[#1d5fbf] border border-[#1d5fbf]/20 font-semibold text-xs flex items-center justify-center shrink-0 self-center">
                                {initials}
                            </div>

                            <div className="min-w-0 flex-1 flex flex-col justify-center overflow-hidden">
                                <div className="flex items-center gap-1.5 leading-none">
                                    <span className="text-xs font-semibold text-[#131416] truncate">
                                        {cust.name}
                                    </span>
                                    <code className="text-[11px] font-semibold text-[#5d5f60] bg-[#f5f7fb] border border-[#e8eaec] px-1.5 py-0.5 rounded shrink-0">
                                        {cust.membershipCode || "MEM"}
                                    </code>
                                </div>
                                <div className="text-[11px] text-[#5d5f60] truncate mt-1 leading-tight tabular-nums">
                                    {cust.phone} • {cust.email}
                                </div>
                            </div>
                        </div>
                    );
                },
            },
            {
                field: "movieShowtime",
                headerName: "Phim & Suất chiếu",
                flex: 1.6,
                minWidth: 260,
                sortable: false,
                renderCell: (params) => {
                    const row = params.row;
                    return (
                        <div className="flex items-center gap-2.5 w-full py-1 min-w-0">
                            <img
                                src={row.movie?.poster}
                                alt={row.movie?.title}
                                className="w-10 h-14 rounded-md object-cover border border-[#e8eaec] shrink-0"
                                onError={(e) => {
                                    e.currentTarget.src =
                                        "https://placehold.co/100x150/1d5fbf/ffffff?text=Movie";
                                }}
                            />
                            <div className="min-w-0 flex-1 flex flex-col justify-center gap-1">
                                <h4 className="text-xs font-semibold text-[#131416] truncate leading-tight">
                                    {row.movie?.title}
                                </h4>
                                <div className="text-[11px] text-[#5d5f60] truncate leading-none">
                                    {row.cinema?.name} • {row.cinema?.roomName}
                                </div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                    <span
                                        className="text-[11px] font-semibold text-[#1d5fbf] bg-[#eef4fc] px-1.5 py-0.5 rounded border border-[#1d5fbf]/20 shrink-0 tabular-nums"
                                        style={{ height: "fit-content", lineHeight: "1.2" }}
                                    >
                                        {row.showtime?.startTime} ({dayjs(row.showtime?.date).format("DD/MM")})
                                    </span>
                                    <div className="flex items-center gap-1">
                                        {row.seats?.map((s, idx) => (
                                            <code
                                                key={idx}
                                                className="px-1.5 py-0.5 rounded bg-[#f5f7fb] border border-[#e8eaec] text-[#131416] font-semibold text-[11px] shrink-0"
                                                style={{ height: "fit-content", lineHeight: "1.2" }}
                                            >
                                                {s.code}
                                            </code>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                },
            },
            {
                field: "paymentAmount",
                headerName: "Thanh toán",
                flex: 1,
                minWidth: 165,
                align: "right",
                headerAlign: "right",
                sortable: false,
                renderCell: (params) => {
                    const row = params.row;
                    const method = PAYMENT_METHODS[row.paymentMethod] || {
                        shortLabel: row.paymentMethod,
                        bgLight: "bg-[#f5f7fb] text-[#5d5f60] border-[#e8eaec]",
                    };
                    return (
                        <div className="flex flex-col items-end justify-center gap-1 w-full py-1">
                            <span className="font-semibold text-xs text-[#131416] leading-tight tabular-nums">
                                {(row.totalAmount || 0).toLocaleString("vi-VN")} ₫
                            </span>
                            <div className="flex items-center gap-1.5">
                                {row.discountAmount > 0 && (
                                    <span className="text-[11px] text-[#1e7b4f] font-semibold leading-none tabular-nums">
                                        -{row.discountAmount.toLocaleString("vi-VN")}₫
                                    </span>
                                )}
                                <span
                                    className={`px-1.5 py-0.5 rounded text-[11px] font-semibold border ${method.bgLight} shrink-0`}
                                    style={{ height: "fit-content", lineHeight: "1.2" }}
                                >
                                    {method.shortLabel}
                                </span>
                            </div>
                        </div>
                    );
                },
            },
            {
                field: "orderStatus",
                headerName: "Trạng thái",
                minWidth: 150,
                align: "center",
                headerAlign: "center",
                sortable: false,
                renderCell: (params) => (
                    <div className="flex items-center justify-center w-full h-full">
                        <StatusChip status={params.value} configs={BOOKING_STATUS_CONFIG} />
                    </div>
                ),
            },
            {
                field: "actions",
                headerName: "Thao tác",
                width: 150,
                align: "right",
                headerAlign: "right",
                sortable: false,
                renderCell: (params) => {
                    const row = params.row;
                    return (
                        <div className="flex items-center justify-end gap-1 h-full w-full">
                            <Tooltip title="Xem chi tiết đơn vé" arrow>
                                <IconButton
                                    size="small"
                                    onClick={() => {
                                        setSelectedBooking(row);
                                        setOpenDetailModal(true);
                                    }}
                                    sx={{
                                        color: "#5d5f60",
                                        borderRadius: "8px",
                                        "&:hover": { backgroundColor: "#f5f7fb", color: "#131416" },
                                    }}
                                >
                                    <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />
                                </IconButton>
                            </Tooltip>

                            {row.orderStatus === "PAID" && (
                                <Tooltip title="In vé & Check-in vào rạp" arrow>
                                    <IconButton
                                        size="small"
                                        onClick={() => {
                                            setBookingToCheckIn(row);
                                            setOpenCheckInDialog(true);
                                        }}
                                        sx={{
                                            color: "#1d5fbf",
                                            borderRadius: "8px",
                                            "&:hover": { backgroundColor: "#eef4fc", color: "#174ca0" },
                                        }}
                                    >
                                        <PrintOutlinedIcon sx={{ fontSize: 18 }} />
                                    </IconButton>
                                </Tooltip>
                            )}

                            {(row.orderStatus === "PAID" || row.orderStatus === "CHECKED_IN") && (
                                <Tooltip title="Gửi lại vé điện tử (Email/SMS)" arrow>
                                    <IconButton
                                        size="small"
                                        onClick={() => handleResendTicket(row)}
                                        sx={{
                                            color: "#1e7b4f",
                                            borderRadius: "8px",
                                            "&:hover": { backgroundColor: "#dcfae5", color: "#04250e" },
                                        }}
                                    >
                                        <MailOutlineOutlinedIcon sx={{ fontSize: 18 }} />
                                    </IconButton>
                                </Tooltip>
                            )}

                            {(row.orderStatus === "PAID" || row.orderStatus === "CHECKED_IN") && (
                                <Tooltip title="Hủy & Hoàn tiền vé" arrow>
                                    <IconButton
                                        size="small"
                                        onClick={() => {
                                            setBookingToRefund(row);
                                            setOpenRefundDialog(true);
                                        }}
                                        sx={{
                                            color: "#c4242a",
                                            borderRadius: "8px",
                                            "&:hover": { backgroundColor: "#ffedea", color: "#831c1e" },
                                        }}
                                    >
                                        <CurrencyExchangeOutlinedIcon sx={{ fontSize: 18 }} />
                                    </IconButton>
                                </Tooltip>
                            )}
                        </div>
                    );
                },
            },
        ],
        [handleCopyCode, handleResendTicket]
    );

    return (
        <div className="space-y-5">
            {/* 1. PAGE HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#f0f1f2]">
                <div>
                    <h2 className="text-[20px] font-bold text-[#131416] tracking-tight flex items-center gap-2">
                        <ReceiptLongOutlinedIcon className="text-[#1d5fbf]" sx={{ fontSize: 22 }} />
                        <span>Quản lý đơn đặt vé</span>
                    </h2>
                    <p className="text-xs text-[#5d5f60] mt-0.5">
                        Tra cứu đơn đặt vé, trạng thái thanh toán, mã vé điện tử và lịch sử xử lý tại cụm rạp CineMeow
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={handleRefresh}
                        className="h-8 px-3 rounded-lg border border-[#e8eaec] bg-white hover:bg-[#f5f7fb] text-[#131416] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <RefreshOutlinedIcon sx={{ fontSize: 15 }} className={isRefreshing ? "animate-spin" : ""} />
                        <span>Làm mới</span>
                    </button>

                    <button
                        type="button"
                        onClick={handleExportData}
                        className="h-8 px-3 rounded-lg border border-[#e8eaec] bg-white hover:bg-[#f5f7fb] text-[#131416] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <FileDownloadOutlinedIcon sx={{ fontSize: 15 }} />
                        <span>Xuất báo cáo</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setOpenLookupModal(true)}
                        className="h-8 px-3.5 rounded-lg bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <QrCodeScannerOutlinedIcon sx={{ fontSize: 15 }} />
                        <span>Tra cứu nhanh mã vé</span>
                    </button>
                </div>
            </div>

            {/* 2. STATS KPI GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((item, idx) => (
                    <StatCard key={idx} {...item} />
                ))}
            </div>

            {/* 3. TOOLBAR CONTROLS */}
            <FilterToolbar>
                <FilterToolbarHeader>
                    <FilterTabs
                        tabs={BOOKING_QUICK_TABS}
                        activeTab={statusTab}
                        onChange={setStatusTab}
                    />

                    <div className="flex items-center gap-2.5 shrink-0 self-end md:self-auto">
                        <ResetFilterButton
                            hasActiveFilters={hasActiveFilters}
                            onClick={handleResetFilters}
                        />
                        <ResultCountBadge count={filteredBookings.length} unit="đơn" />
                    </div>
                </FilterToolbarHeader>

                <FilterToolbarControls>
                    <SearchInput
                        value={searchQuery}
                        onChange={setSearchQuery}
                        placeholder="Tìm kiếm theo mã đơn, mã vé, tên khách, số điện thoại, phim, rạp..."
                    />

                    <FilterSelect
                        icon={<StorefrontOutlinedIcon sx={{ fontSize: 16 }} />}
                        value={selectedCinema}
                        onChange={setSelectedCinema}
                        ariaLabel="Chi nhánh cụm rạp"
                        options={CINEMA_BRANCH_FILTERS}
                        className="relative w-full md:w-56 shrink-0"
                    />

                    <FilterSelect
                        icon={<CreditCardOutlinedIcon sx={{ fontSize: 16 }} />}
                        value={selectedPaymentMethod}
                        onChange={setSelectedPaymentMethod}
                        ariaLabel="Cổng thanh toán"
                        className="relative w-full md:w-48 shrink-0"
                    >
                        <option value="ALL">Cổng thanh toán: Tất cả</option>
                        {Object.values(PAYMENT_METHODS).map((p) => (
                            <option key={p.value} value={p.value}>
                                {p.label}
                            </option>
                        ))}
                    </FilterSelect>

                    <FilterSelect
                        icon={<FilterListOutlinedIcon sx={{ fontSize: 16 }} />}
                        value={sortBy}
                        onChange={setSortBy}
                        ariaLabel="Sắp xếp đơn vé"
                        options={BOOKING_SORT_OPTIONS}
                        className="relative w-full md:w-48 shrink-0"
                    />
                </FilterToolbarControls>
            </FilterToolbar>

            {/* 4. DATAGRID TABLE */}
            <div className="rounded-xl bg-white border border-[#e8eaec] overflow-hidden">
                <DataGrid
                    rows={filteredBookings}
                    columns={columns}
                    autoHeight
                    rowHeight={80}
                    pageSizeOptions={[10, 25, 50]}
                    initialState={{
                        pagination: { paginationModel: { pageSize: 10 } },
                    }}
                    disableRowSelectionOnClick
                    sx={{
                        border: "none",
                        "& .MuiDataGrid-columnHeaders": {
                            backgroundColor: "#f9fbfc",
                            borderBottom: "1px solid #e8eaec",
                            fontWeight: 600,
                            fontSize: "12px",
                            color: "#5d5f60",
                        },
                        "& .MuiDataGrid-row": {
                            borderBottom: "1px solid #f0f1f2",
                            "&:hover": {
                                backgroundColor: "#f9fbfc",
                            },
                        },
                        "& .MuiDataGrid-cell": {
                            borderBottom: "1px solid #f0f1f2",
                            fontSize: "13px",
                            display: "flex",
                            alignItems: "center",
                            lineHeight: "normal !important",
                            outline: "none !important",
                        },
                    }}
                />
            </div>

            {/* 5. BOOKING DETAIL MODAL */}
            <BookingDetailModal
                open={openDetailModal}
                onClose={() => {
                    setOpenDetailModal(false);
                    setSelectedBooking(null);
                }}
                booking={selectedBooking}
                onCheckIn={(b) => {
                    setBookingToCheckIn(b);
                    setOpenCheckInDialog(true);
                }}
                onRefund={(b) => {
                    setBookingToRefund(b);
                    setOpenRefundDialog(true);
                }}
                onResendTicket={handleResendTicket}
            />

            {/* 6. QUICK LOOKUP MODAL */}
            <QuickLookupModal
                open={openLookupModal}
                onClose={() => setOpenLookupModal(false)}
                bookings={bookings}
                onSelectBooking={(b) => {
                    setSelectedBooking(b);
                    setOpenDetailModal(true);
                }}
                onCheckIn={(b) => {
                    setBookingToCheckIn(b);
                    setOpenCheckInDialog(true);
                }}
            />

            {/* 7. CHECK-IN CONFIRMATION DIALOG */}
            <Dialog
                open={openCheckInDialog}
                onClose={() => setOpenCheckInDialog(false)}
                maxWidth="xs"
                fullWidth
                slotProps={{
                    paper: {
                        elevation: 0,
                        sx: {
                            borderRadius: "12px",
                            overflow: "hidden",
                            background: "#ffffff",
                            border: "1px solid #e8eaec",
                        },
                    },
                }}
            >
                <div className="px-6 py-4 border-b border-[#f0f1f2] bg-white">
                    <h3 className="text-base font-semibold text-[#131416]">
                        Xác nhận in vé &amp; Check-in?
                    </h3>
                </div>
                <div className="px-6 py-5 bg-white">
                    <p className="text-xs text-[#5d5f60] leading-relaxed">
                        Bạn đang chuẩn bị check-in và in vé cho khách hàng{" "}
                        <strong className="text-[#131416]">{bookingToCheckIn?.customer?.name}</strong>.
                    </p>
                    <div className="mt-3 p-3 rounded-lg bg-[#eef4fc] border border-[#1d5fbf]/20 text-xs text-[#131416] space-y-1">
                        <div>
                            Mã vé: <code className="font-semibold text-[#1d5fbf]">{bookingToCheckIn?.ticketCode}</code>
                        </div>
                        <div>
                            Phim: <strong>{bookingToCheckIn?.movie?.title}</strong>
                        </div>
                        <div>
                            Ghế: <code>{bookingToCheckIn?.seats?.map((s) => s.code).join(", ")}</code>
                        </div>
                    </div>
                </div>
                <div className="px-6 py-3.5 border-t border-[#f0f1f2] bg-[#f4f6f8]/60 flex items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => setOpenCheckInDialog(false)}
                        className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium cursor-pointer transition-colors"
                    >
                        Hủy bỏ
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirmCheckIn}
                        className="h-8 px-4 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold cursor-pointer transition-colors"
                    >
                        Xác nhận In vé
                    </button>
                </div>
            </Dialog>

            {/* 8. REFUND CONFIRMATION DIALOG */}
            <Dialog
                open={openRefundDialog}
                onClose={() => setOpenRefundDialog(false)}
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
                        },
                    },
                }}
            >
                <div className="px-6 py-4 border-b border-[#f0f1f2] bg-white">
                    <h3 className="text-base font-semibold text-[#c4242a]">
                        Xác nhận Hủy đơn &amp; Hoàn tiền vé?
                    </h3>
                </div>
                <div className="px-6 py-5 bg-white space-y-3">
                    <p className="text-xs text-[#5d5f60] leading-relaxed">
                        Hành động này sẽ hủy hiệu lực của vé và hoàn trả số tiền{" "}
                        <strong className="text-[#c4242a] tabular-nums">
                            {(bookingToRefund?.totalAmount || 0).toLocaleString("vi-VN")} ₫
                        </strong>{" "}
                        lại cho khách hàng{" "}
                        <strong className="text-[#131416]">{bookingToRefund?.customer?.name}</strong>.
                    </p>

                    <div>
                        <label className="text-xs font-semibold text-[#131416] block mb-1">
                            Lý do hoàn vé:
                        </label>
                        <textarea
                            value={refundReason}
                            onChange={(e) => setRefundReason(e.target.value)}
                            rows={3}
                            placeholder="Nhập lý do hoàn tiền (VD: Đổi suất chiếu, sự cố phòng chiếu, yêu cầu hủy hợp lệ)..."
                            className="w-full p-2.5 text-xs rounded-lg border border-[#e8eaec] bg-[#f9fbfc] focus:bg-white focus:border-[#c4242a] focus:outline-none transition-colors resize-none placeholder:text-[#787a7d]"
                        />
                    </div>
                </div>
                <div className="px-6 py-3.5 border-t border-[#f0f1f2] bg-[#f4f6f8]/60 flex items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => setOpenRefundDialog(false)}
                        className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium cursor-pointer transition-colors"
                    >
                        Quay lại
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirmRefund}
                        className="h-8 px-4 rounded-md bg-[#c4242a] hover:bg-[#831c1e] text-white text-xs font-semibold cursor-pointer transition-colors"
                    >
                        Xác nhận Hoàn tiền
                    </button>
                </div>
            </Dialog>
        </div>
    );
}
