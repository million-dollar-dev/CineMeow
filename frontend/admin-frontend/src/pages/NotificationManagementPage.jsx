import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Tooltip,
    Pagination,
} from "@mui/material";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import "dayjs/locale/vi";

dayjs.extend(relativeTime);
dayjs.locale("vi");

// Redux
import { openSnackbar } from "../redux/slices/snackbarSlice.js";

// Constants & Mock
import {
    NOTIFICATION_STORAGE_KEY,
    NOTIFICATION_CATEGORIES,
    NOTIFICATION_PRIORITIES,
} from "../constants/notificationConstants.js";
import { MOCK_NOTIFICATIONS } from "../mock/mockNotifications.js";
import { CINEMA_BRANCH_OPTIONS } from "../constants/accountConstants.js";

// Components
import StatCard from "../components/OverviewStats/StatCard.jsx";
import NotificationDetailModal from "../components/NotificationManagement/NotificationDetailModal.jsx";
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
import FilterListOutlinedIcon from "@mui/icons-material/FilterListOutlined";
import PriorityHighOutlinedIcon from "@mui/icons-material/PriorityHighOutlined";

// Icons
import NotificationsActiveOutlinedIcon from "@mui/icons-material/NotificationsActiveOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import MarkEmailReadOutlinedIcon from "@mui/icons-material/MarkEmailReadOutlined";
import DeleteSweepOutlinedIcon from "@mui/icons-material/DeleteSweepOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import RestartAltOutlinedIcon from "@mui/icons-material/RestartAltOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import FastfoodOutlinedIcon from "@mui/icons-material/FastfoodOutlined";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import LoyaltyOutlinedIcon from "@mui/icons-material/LoyaltyOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import DoneAllOutlinedIcon from "@mui/icons-material/DoneAllOutlined";
import ErrorOutlineOutlinedIcon from "@mui/icons-material/ErrorOutlineOutlined";

export default function NotificationManagementPage() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    // 1. Notifications State with LocalStorage Persistence
    const [notifications, setNotifications] = useState(() => {
        try {
            const saved = localStorage.getItem(NOTIFICATION_STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch (e) {
            console.error("Failed to load notifications from storage:", e);
        }
        return MOCK_NOTIFICATIONS;
    });

    useEffect(() => {
        try {
            localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(notifications));
        } catch (e) {
            console.error("Failed to persist notifications:", e);
        }
    }, [notifications]);

    // 2. Modals state
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedNotification, setSelectedNotification] = useState(null);

    // Delete single confirmation dialog
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [notificationToDelete, setNotificationToDelete] = useState(null);

    // Delete all read confirmation dialog
    const [clearReadDialogOpen, setClearReadDialogOpen] = useState(false);

    // 3. Selection state for batch actions
    const [selectedIds, setSelectedIds] = useState([]);

    // 4. Search & Filter states
    const [categoryTab, setCategoryTab] = useState("ALL"); // "ALL" | "UNREAD" | "BOOKING" | "SHOWTIME" | ...
    const [searchQuery, setSearchQuery] = useState("");
    const [priorityFilter, setPriorityFilter] = useState("ALL");
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [branchFilter, setBranchFilter] = useState("ALL");
    const [sortBy, setSortBy] = useState("NEWEST"); // "NEWEST" | "OLDEST" | "PRIORITY"

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const pageSize = 8;

    // 5. Statistics Calculation
    const totalCount = notifications.length;
    const unreadCount = useMemo(() => notifications.filter((n) => n.unread).length, [notifications]);
    const criticalCount = useMemo(
        () => notifications.filter((n) => n.priority === "CRITICAL" || n.priority === "HIGH").length,
        [notifications]
    );
    const todayCount = useMemo(() => {
        const todayStr = dayjs().format("YYYY-MM-DD");
        return notifications.filter((n) => dayjs(n.createdAt).format("YYYY-MM-DD") === todayStr).length;
    }, [notifications]);

    const stats = useMemo(
        () => [
            {
                title: "Tổng thông báo",
                value: `${totalCount} Tin nhắn`,
                subtitle: "Nhật ký vận hành rạp chiếu",
                icon: <NotificationsNoneOutlinedIcon fontSize="medium" />,
                bigIcon: <NotificationsNoneOutlinedIcon fontSize="inherit" />,
                bgColor: "#1976d2",
            },
            {
                title: "Thông báo chưa đọc",
                value: `${unreadCount} Chưa đọc`,
                subtitle: "Cần phản hồi hoặc xem xét",
                icon: <NotificationsActiveOutlinedIcon fontSize="medium" />,
                bigIcon: <NotificationsActiveOutlinedIcon fontSize="inherit" />,
                bgColor: "#e11d48",
            },
            {
                title: "Cảnh báo khẩn & quan trọng",
                value: `${criticalCount} Cảnh báo`,
                subtitle: "Ưu tiên xử lý ngay trong ca trực",
                icon: <ErrorOutlineOutlinedIcon fontSize="medium" />,
                bigIcon: <ErrorOutlineOutlinedIcon fontSize="inherit" />,
                bgColor: "#f57c00",
            },
            {
                title: "Nhận trong hôm nay",
                value: `${todayCount} Thông báo`,
                subtitle: `Ngày ${dayjs().format("DD/MM/YYYY")}`,
                icon: <AccessTimeOutlinedIcon fontSize="medium" />,
                bigIcon: <AccessTimeOutlinedIcon fontSize="inherit" />,
                bgColor: "#0284c7",
            },
        ],
        [totalCount, unreadCount, criticalCount, todayCount]
    );

    // 6. Filter & Sort Logic
    const filteredNotifications = useMemo(() => {
        let list = notifications.filter((item) => {
            // Category Tab Filter
            if (categoryTab === "UNREAD" && !item.unread) return false;
            if (categoryTab !== "ALL" && categoryTab !== "UNREAD" && item.category !== categoryTab) return false;

            // Search Query
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                const matchTitle = item.title?.toLowerCase().includes(q);
                const matchDesc = item.desc?.toLowerCase().includes(q);
                const matchId = item.id?.toLowerCase().includes(q);
                const matchBranch = item.branch?.toLowerCase().includes(q);
                if (!matchTitle && !matchDesc && !matchId && !matchBranch) return false;
            }

            // Priority Filter
            if (priorityFilter !== "ALL" && item.priority !== priorityFilter) return false;

            // Branch Filter
            if (branchFilter !== "ALL" && !item.branch?.includes(branchFilter)) return false;

            return true;
        });

        // Sorting
        if (sortBy === "NEWEST") {
            list = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        } else if (sortBy === "OLDEST") {
            list = [...list].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        } else if (sortBy === "PRIORITY") {
            const priorityWeight = { CRITICAL: 4, HIGH: 3, NORMAL: 2, SUCCESS: 1 };
            list = [...list].sort(
                (a, b) => (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0)
            );
        }

        return list;
    }, [notifications, categoryTab, searchQuery, priorityFilter, branchFilter, sortBy]);

    // Paginated subset
    const totalPages = Math.ceil(filteredNotifications.length / pageSize) || 1;
    const paginatedNotifications = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredNotifications.slice(start, start + pageSize);
    }, [filteredNotifications, currentPage]);

    const isFiltered =
        categoryTab !== "ALL" ||
        searchQuery.trim() !== "" ||
        priorityFilter !== "ALL" ||
        branchFilter !== "ALL" ||
        sortBy !== "NEWEST";

    const handleResetFilters = () => {
        setCategoryTab("ALL");
        setSearchQuery("");
        setPriorityFilter("ALL");
        setBranchFilter("ALL");
        setSortBy("NEWEST");
        setCurrentPage(1);
    };

    // 7. Actions Handlers
    const handleViewDetail = (item) => {
        // Mark as read when opened
        if (item.unread) {
            setNotifications((prev) =>
                prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n))
            );
        }
        setSelectedNotification(item);
        setDetailModalOpen(true);
    };

    const handleToggleRead = (item) => {
        const nextUnread = !item.unread;
        setNotifications((prev) =>
            prev.map((n) => (n.id === item.id ? { ...n, unread: nextUnread } : n))
        );
        dispatch(
            openSnackbar({
                message: nextUnread ? "Đã đánh dấu là chưa đọc" : "Đã đánh dấu là đã đọc",
                type: "info",
            })
        );
    };

    const handleMarkAllAsRead = () => {
        setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
        dispatch(
            openSnackbar({
                message: "Đã đánh dấu tất cả thông báo là đã đọc!",
                type: "success",
            })
        );
    };

    const handleDeleteSingle = (item) => {
        setNotificationToDelete(item);
        setDeleteDialogOpen(true);
    };

    const handleConfirmDeleteSingle = () => {
        if (!notificationToDelete) return;
        setNotifications((prev) => prev.filter((n) => n.id !== notificationToDelete.id));
        setSelectedIds((prev) => prev.filter((id) => id !== notificationToDelete.id));
        dispatch(
            openSnackbar({
                message: `Đã xóa thông báo #${notificationToDelete.id}!`,
                type: "success",
            })
        );
        setDeleteDialogOpen(false);
        setNotificationToDelete(null);
    };

    const handleClearAllRead = () => {
        const unreadOnly = notifications.filter((n) => n.unread);
        const removedCount = notifications.length - unreadOnly.length;
        if (removedCount === 0) {
            dispatch(
                openSnackbar({
                    message: "Không có thông báo đã đọc nào để xóa!",
                    type: "info",
                })
            );
            return;
        }
        setNotifications(unreadOnly);
        setSelectedIds([]);
        setClearReadDialogOpen(false);
        dispatch(
            openSnackbar({
                message: `Đã dọn dẹp ${removedCount} thông báo đã đọc thành công!`,
                type: "success",
            })
        );
    };

    // Batch Actions
    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedIds(paginatedNotifications.map((n) => n.id));
        } else {
            setSelectedIds([]);
        }
    };

    const handleToggleSelectOne = (id) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const handleBatchMarkAsRead = () => {
        setNotifications((prev) =>
            prev.map((n) => (selectedIds.includes(n.id) ? { ...n, unread: false } : n))
        );
        dispatch(
            openSnackbar({
                message: `Đã đánh dấu ${selectedIds.length} thông báo là đã đọc!`,
                type: "success",
            })
        );
        setSelectedIds([]);
    };

    const handleBatchDelete = () => {
        setNotifications((prev) => prev.filter((n) => !selectedIds.includes(n.id)));
        dispatch(
            openSnackbar({
                message: `Đã xóa ${selectedIds.length} thông báo đã chọn!`,
                type: "success",
            })
        );
        setSelectedIds([]);
    };

    const handleRefresh = () => {
        setIsRefreshing(true);
        dispatch(
            openSnackbar({
                message: "Đang kiểm tra và đồng bộ thông báo mới từ hệ thống...",
                type: "info",
            })
        );
        setTimeout(() => setIsRefreshing(false), 600);
    };

    const getCategoryIcon = (category) => {
        switch (category) {
            case "BOOKING":
                return <ConfirmationNumberOutlinedIcon sx={{ fontSize: 18 }} />;
            case "SHOWTIME":
                return <CalendarMonthOutlinedIcon sx={{ fontSize: 18 }} />;
            case "INVENTORY":
                return <FastfoodOutlinedIcon sx={{ fontSize: 18 }} />;
            case "REVENUE":
                return <TrendingUpOutlinedIcon sx={{ fontSize: 18 }} />;
            case "PROMOTION":
                return <LoyaltyOutlinedIcon sx={{ fontSize: 18 }} />;
            default:
                return <SettingsOutlinedIcon sx={{ fontSize: 18 }} />;
        }
    };

    return (
        <div className="py-6 space-y-6">
            {/* 1. PAGE HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-[#131416] tracking-tight flex items-center gap-2.5">
                        <NotificationsActiveOutlinedIcon className="text-[#1d5fbf]" />
                        <span>Thông Báo Hệ Thống & Vận Hành</span>
                    </h2>
                    <p className="text-xs text-[#5d5f60] mt-1">
                        Cập nhật tức thời các đơn vé mới, biến động suất chiếu, cảnh báo kho bắp nước và báo cáo tài chính
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        variant="outlined"
                        onClick={handleRefresh}
                        startIcon={<RefreshOutlinedIcon className={isRefreshing ? "animate-spin" : ""} />}
                        sx={{
                            height: "36px",
                            textTransform: "none",
                            fontWeight: 600,
                            fontSize: "12px",
                            borderRadius: "8px",
                            borderColor: "#e8eaec",
                            backgroundColor: "#ffffff",
                            color: "#131416",
                            "&:hover": { borderColor: "#cdced1", backgroundColor: "#f4f6f8" },
                        }}
                    >
                        Làm mới
                    </Button>

                    <Button
                        variant="outlined"
                        onClick={handleMarkAllAsRead}
                        disabled={unreadCount === 0}
                        startIcon={<DoneAllOutlinedIcon />}
                        sx={{
                            height: "36px",
                            textTransform: "none",
                            fontWeight: 600,
                            fontSize: "12px",
                            borderRadius: "8px",
                            borderColor: "#e8eaec",
                            backgroundColor: "#ffffff",
                            color: "#131416",
                            "&:hover": { borderColor: "#cdced1", backgroundColor: "#f4f6f8" },
                            "&:disabled": {
                                color: "#9aa0a6",
                                borderColor: "#e8eaec",
                            },
                        }}
                    >
                        Đã đọc tất cả
                    </Button>

                    <Button
                        variant="contained"
                        disableElevation
                        onClick={() => setClearReadDialogOpen(true)}
                        startIcon={<DeleteSweepOutlinedIcon />}
                        sx={{
                            height: "36px",
                            textTransform: "none",
                            fontWeight: 600,
                            fontSize: "12px",
                            borderRadius: "8px",
                            backgroundColor: "#1d5fbf",
                            "&:hover": {
                                backgroundColor: "#174ca0",
                            },
                        }}
                    >
                        Dọn dẹp đã đọc
                    </Button>
                </div>
            </div>

            {/* 2. OVERVIEW STATS CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((stat, idx) => (
                    <StatCard
                        key={idx}
                        title={stat.title}
                        value={stat.value}
                        subtitle={stat.subtitle}
                        icon={stat.icon}
                        bigIcon={stat.bigIcon}
                        bgColor={stat.bgColor}
                    />
                ))}
            </div>

            {/* 3. MULTI-FILTER TOOLBAR (2-ROW DESIGN) */}
            <FilterToolbar className="mb-5">
                {/* Row 1: Quick Status / Category Filter Tabs */}
                <FilterToolbarHeader>
                    <FilterTabs
                        tabs={[
                            { id: "ALL", label: "Tất cả", count: notifications.length },
                            { id: "BOOKING", label: "Vé & Đơn", count: notifications.filter((n) => n.category === "BOOKING").length },
                            { id: "SHOWTIME", label: "Suất chiếu", count: notifications.filter((n) => n.category === "SHOWTIME").length },
                            { id: "INVENTORY", label: "Kho F&B", count: notifications.filter((n) => n.category === "INVENTORY").length },
                            { id: "REVENUE", label: "Doanh thu", count: notifications.filter((n) => n.category === "REVENUE").length },
                            { id: "PROMOTION", label: "Khuyến mãi", count: notifications.filter((n) => n.category === "PROMOTION").length },
                            { id: "SYSTEM", label: "Hệ thống", count: notifications.filter((n) => n.category === "SYSTEM").length },
                        ]}
                        activeTab={categoryTab}
                        onChange={(tabId) => {
                            setCategoryTab(tabId);
                            setCurrentPage(1);
                        }}
                    />

                    {/* Right side: Reset + Result Counter */}
                    <div className="flex items-center gap-2.5 shrink-0 self-end md:self-auto">
                        <ResetFilterButton
                            hasActiveFilters={isFiltered}
                            onClick={handleResetFilters}
                        />
                        <ResultCountBadge count={filteredNotifications.length} unit="thông báo" />
                    </div>
                </FilterToolbarHeader>

                {/* Row 2: Search Input & Dropdowns */}
                <FilterToolbarControls>
                    {/* Search Input */}
                    <SearchInput
                        value={searchQuery}
                        onChange={(val) => {
                            setSearchQuery(val);
                            setCurrentPage(1);
                        }}
                        placeholder="Tìm thông báo theo tiêu đề, nội dung, mã thông báo hoặc chi nhánh..."
                        className="relative flex-1 w-full min-w-[240px]"
                    />

                    {/* Priority Dropdown */}
                    <FilterSelect
                        icon={<PriorityHighOutlinedIcon sx={{ fontSize: 16 }} />}
                        value={priorityFilter}
                        onChange={(val) => {
                            setPriorityFilter(val);
                            setCurrentPage(1);
                        }}
                        ariaLabel="Mức độ ưu tiên"
                        className="relative w-full md:w-56 shrink-0"
                    >
                        <option value="ALL">Tất cả mức độ ưu tiên</option>
                        {Object.values(NOTIFICATION_PRIORITIES).map((p) => (
                            <option key={p.code} value={p.code}>
                                {p.badge} ({p.label})
                            </option>
                        ))}
                    </FilterSelect>

                    {/* Branch Dropdown */}
                    <FilterSelect
                        icon={<StorefrontOutlinedIcon sx={{ fontSize: 16 }} />}
                        value={branchFilter}
                        onChange={(val) => {
                            setBranchFilter(val);
                            setCurrentPage(1);
                        }}
                        ariaLabel="Chi nhánh rạp"
                        className="relative w-full md:w-56 shrink-0"
                    >
                        <option value="ALL">Tất cả chi nhánh rạp</option>
                        {CINEMA_BRANCH_OPTIONS.map((b) => (
                            <option key={b.id} value={b.name.split(" (")[0]}>
                                {b.name}
                            </option>
                        ))}
                    </FilterSelect>

                    {/* Sort Dropdown */}
                    <FilterSelect
                        icon={<FilterListOutlinedIcon sx={{ fontSize: 16 }} />}
                        value={sortBy}
                        onChange={(val) => setSortBy(val)}
                        ariaLabel="Sắp xếp thông báo"
                        className="relative w-full md:w-48 shrink-0"
                    >
                        <option value="NEWEST">Mới nhất trước</option>
                        <option value="OLDEST">Cũ nhất trước</option>
                        <option value="PRIORITY">Ưu tiên cao nhất</option>
                    </FilterSelect>
                </FilterToolbarControls>
            </FilterToolbar>

            {/* 4. BATCH ACTIONS BAR (Appears when items are checked) */}
            {selectedIds.length > 0 && (
                <div className="p-3 rounded-lg bg-[#eef4fc] border border-[#1d5fbf]/25 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#131416] tabular-nums">
                            Đã chọn {selectedIds.length} thông báo
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleBatchMarkAsRead}
                            className="h-8 inline-flex items-center gap-1.5 px-3 rounded-md text-xs font-semibold bg-white text-[#1d5fbf] border border-[#1d5fbf]/30 hover:bg-[#dfeafa] transition-colors cursor-pointer"
                        >
                            <MarkEmailReadOutlinedIcon sx={{ fontSize: 15 }} />
                            <span>Đánh dấu đã đọc</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleBatchDelete}
                            className="h-8 inline-flex items-center gap-1.5 px-3 rounded-md text-xs font-semibold bg-[#c4242a] text-white hover:bg-[#a61c22] transition-colors cursor-pointer"
                        >
                            <DeleteOutlineOutlinedIcon sx={{ fontSize: 15 }} />
                            <span>Xóa các mục chọn</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setSelectedIds([])}
                            className="text-xs font-semibold text-[#5d5f60] hover:text-[#131416] px-2 py-1 transition-colors cursor-pointer"
                        >
                            Bỏ chọn
                        </button>
                    </div>
                </div>
            )}

            {/* 5. NOTIFICATIONS FEED LIST */}
            <div className="bg-white rounded-lg border border-[#e8eaec] overflow-hidden">
                {/* Table Header Row with Select All */}
                <div className="px-5 py-3 border-b border-[#f0f1f2] bg-[#f4f6f8] flex items-center justify-between text-xs font-semibold text-[#5d5f60]">
                    <div className="flex items-center gap-3">
                        <input
                            type="checkbox"
                            checked={
                                paginatedNotifications.length > 0 &&
                                paginatedNotifications.every((n) => selectedIds.includes(n.id))
                            }
                            onChange={handleSelectAll}
                            className="w-4 h-4 rounded border-[#cdced1] accent-[#1d5fbf] cursor-pointer"
                        />
                        <span>Danh sách thông báo ({filteredNotifications.length})</span>
                    </div>

                    <span className="hidden sm:block text-[11px] font-medium text-[#787a7d] tabular-nums">
                        Trang {currentPage} / {totalPages}
                    </span>
                </div>

                {/* Notification Items List */}
                {paginatedNotifications.length > 0 ? (
                    <div className="divide-y divide-[#f0f1f2]">
                        {paginatedNotifications.map((item) => {
                            const isChecked = selectedIds.includes(item.id);
                            const category = NOTIFICATION_CATEGORIES[item.category] || NOTIFICATION_CATEGORIES.SYSTEM;
                            const priority = NOTIFICATION_PRIORITIES[item.priority] || NOTIFICATION_PRIORITIES.NORMAL;

                            return (
                                <div
                                    key={item.id}
                                    className={`p-4 md:p-5 flex items-start gap-4 transition-colors group ${
                                        item.unread
                                            ? "bg-[#eef4fc]/35 hover:bg-[#eef4fc]/60"
                                            : "hover:bg-[#f9fbfc]"
                                    } ${isChecked ? "bg-[#eef4fc]/60" : ""}`}
                                >
                                    {/* Selection Checkbox */}
                                    <div className="pt-1">
                                        <input
                                            type="checkbox"
                                            checked={isChecked}
                                            onChange={() => handleToggleSelectOne(item.id)}
                                            className="w-4 h-4 rounded border-[#cdced1] accent-[#1d5fbf] cursor-pointer"
                                        />
                                    </div>

                                    {/* Category Icon Badge */}
                                    <div
                                        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border ${
                                            category.bgColor ? "" : "bg-[#f4f6f8] text-[#131416] border-[#e8eaec]"
                                        }`}
                                        style={{
                                            backgroundColor: category.bgColor,
                                            color: category.color,
                                            borderColor: category.borderColor,
                                        }}
                                    >
                                        {getCategoryIcon(item.category)}
                                    </div>

                                    {/* Content Body */}
                                    <div className="flex-1 min-w-0 space-y-1.5">
                                        {/* Top Tags & Title */}
                                        <div className="flex items-center gap-2 flex-wrap">
                                            {/* Unread indicator */}
                                            {item.unread && (
                                                <span className="w-2 h-2 rounded-full bg-[#1d5fbf] shrink-0" />
                                            )}

                                            <h4
                                                onClick={() => handleViewDetail(item)}
                                                className={`text-xs md:text-sm leading-snug cursor-pointer transition-colors ${
                                                    item.unread
                                                        ? "font-bold text-[#131416] hover:text-[#1d5fbf]"
                                                        : "font-semibold text-[#5d5f60] hover:text-[#1d5fbf]"
                                                }`}
                                            >
                                                {item.title}
                                            </h4>

                                            {/* Category Pill */}
                                            <span
                                                className="px-2 py-0.5 rounded-md text-[11px] font-semibold border shrink-0"
                                                style={{
                                                    backgroundColor: category.bgColor,
                                                    color: category.color,
                                                    borderColor: category.borderColor,
                                                }}
                                            >
                                                {category.shortLabel}
                                            </span>

                                            {/* Priority Pill */}
                                            <span
                                                className="px-2 py-0.5 rounded-md text-[11px] font-semibold border shrink-0"
                                                style={{
                                                    backgroundColor: priority.bgColor,
                                                    color: priority.color,
                                                    borderColor: priority.borderColor,
                                                }}
                                            >
                                                {priority.badge}
                                            </span>

                                            <code className="text-[11px] font-semibold text-[#5d5f60] bg-[#f4f6f8] border border-[#e8eaec] px-1.5 py-0.5 rounded shrink-0">
                                                {item.id}
                                            </code>
                                        </div>

                                        {/* Description */}
                                        <p className="text-xs text-[#5d5f60] leading-relaxed">
                                            {item.desc}
                                        </p>

                                        {/* Bottom Meta & Branch info */}
                                        <div className="flex items-center gap-4 text-[11px] text-[#787a7d] font-medium flex-wrap pt-0.5 tabular-nums">
                                            <span className="flex items-center gap-1">
                                                <AccessTimeOutlinedIcon sx={{ fontSize: 13 }} />
                                                <span>{dayjs(item.createdAt).fromNow()}</span>
                                                <span className="text-[#cdced1]">•</span>
                                                <span>{dayjs(item.createdAt).format("HH:mm - DD/MM/YYYY")}</span>
                                            </span>

                                            <span className="flex items-center gap-1 text-[#5d5f60]">
                                                <StorefrontOutlinedIcon sx={{ fontSize: 13 }} />
                                                <span>{item.branch}</span>
                                            </span>
                                        </div>
                                    </div>

                                    {/* Right Action Icons */}
                                    <div className="flex items-center gap-1 shrink-0">
                                        {/* View Detail Button */}
                                        <Tooltip title="Xem chi tiết" arrow>
                                            <button
                                                type="button"
                                                onClick={() => handleViewDetail(item)}
                                                className="p-1.5 text-[#5d5f60] hover:text-[#131416] hover:bg-[#f4f6f8] rounded-md transition-colors cursor-pointer"
                                            >
                                                <VisibilityOutlinedIcon sx={{ fontSize: 17 }} />
                                            </button>
                                        </Tooltip>

                                        {/* Toggle Read */}
                                        <Tooltip title={item.unread ? "Đánh dấu đã đọc" : "Đánh dấu chưa đọc"} arrow>
                                            <button
                                                type="button"
                                                onClick={() => handleToggleRead(item)}
                                                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                                                    item.unread
                                                        ? "text-[#1d5fbf] hover:bg-[#eef4fc]"
                                                        : "text-[#5d5f60] hover:text-[#131416] hover:bg-[#f4f6f8]"
                                                }`}
                                            >
                                                <MarkEmailReadOutlinedIcon sx={{ fontSize: 17 }} />
                                            </button>
                                        </Tooltip>

                                        {/* Quick Jump */}
                                        {category.targetRoute && (
                                            <Tooltip title={`Chuyển tới ${category.label}`} arrow>
                                                <button
                                                    type="button"
                                                    onClick={() => navigate(category.targetRoute)}
                                                    className="p-1.5 text-[#5d5f60] hover:text-[#1d5fbf] hover:bg-[#eef4fc] rounded-md transition-colors cursor-pointer"
                                                >
                                                    <ArrowForwardOutlinedIcon sx={{ fontSize: 17 }} />
                                                </button>
                                            </Tooltip>
                                        )}

                                        {/* Delete */}
                                        <Tooltip title="Xóa thông báo" arrow>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteSingle(item)}
                                                className="p-1.5 text-[#5d5f60] hover:text-[#c4242a] hover:bg-[#ffedea] rounded-md transition-colors cursor-pointer"
                                            >
                                                <DeleteOutlineOutlinedIcon sx={{ fontSize: 17 }} />
                                            </button>
                                        </Tooltip>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    /* Empty State */
                    <div className="p-12 text-center space-y-3">
                        <div className="w-12 h-12 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] text-[#787a7d] flex items-center justify-center mx-auto">
                            <NotificationsNoneOutlinedIcon sx={{ fontSize: 26 }} />
                        </div>
                        <h4 className="text-sm font-bold text-[#131416]">
                            Không tìm thấy thông báo nào
                        </h4>
                        <p className="text-xs text-[#5d5f60] max-w-sm mx-auto leading-relaxed">
                            {isFiltered
                                ? "Không có thông báo nào phù hợp với bộ lọc hiện tại. Thử đặt lại bộ lọc để xem toàn bộ danh sách."
                                : "Hệ thống vận hành trơn tru! Hiện chưa có thông báo mới nào phát sinh."}
                        </p>
                        {isFiltered && (
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className="h-8 px-3.5 rounded-md text-xs font-semibold text-[#1d5fbf] bg-[#eef4fc] hover:bg-[#dfeafa] transition-colors cursor-pointer"
                            >
                                Đặt lại bộ lọc
                            </button>
                        )}
                    </div>
                )}

                {/* Pagination Footer */}
                {totalPages > 1 && (
                    <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
                        <span className="text-xs text-slate-500 font-medium">
                            Hiển thị {paginatedNotifications.length} trên tổng số {filteredNotifications.length} thông báo
                        </span>

                        <Pagination
                            count={totalPages}
                            page={currentPage}
                            onChange={(e, page) => setCurrentPage(page)}
                            color="primary"
                            size="small"
                            sx={{
                                "& .MuiPaginationItem-root": {
                                    fontSize: "12px",
                                    fontWeight: 700,
                                    borderRadius: "8px",
                                },
                            }}
                        />
                    </div>
                )}
            </div>

            {/* 6. MODALS & DIALOGS */}
            {/* Notification Detail Modal */}
            <NotificationDetailModal
                open={detailModalOpen}
                onClose={() => setDetailModalOpen(false)}
                notification={selectedNotification}
                onToggleRead={handleToggleRead}
                onDelete={handleDeleteSingle}
            />

            {/* Delete Single Notification Dialog */}
            <Dialog
                open={deleteDialogOpen}
                onClose={() => setDeleteDialogOpen(false)}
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
                    <div className="w-9 h-9 rounded-lg bg-[#ffedea] text-[#c4242a] flex items-center justify-center shrink-0">
                        <WarningAmberOutlinedIcon sx={{ fontSize: 19 }} />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-[#131416] leading-snug">
                            Xóa thông báo
                        </h3>
                        <p className="text-xs text-[#5d5f60]">
                            Hành động này không thể hoàn tác
                        </p>
                    </div>
                </div>

                <div className="px-6 py-4 bg-white">
                    <p className="text-xs text-[#5d5f60] leading-relaxed">
                        Bạn có chắc chắn muốn xóa thông báo{" "}
                        <code className="px-1.5 py-0.5 rounded bg-[#f4f6f8] border border-[#e8eaec] text-[#131416] font-semibold">
                            #{notificationToDelete?.id}
                        </code>{" "}
                        khỏi nhật ký vận hành không?
                    </p>
                </div>

                <div className="px-6 py-3.5 border-t border-[#f0f1f2] bg-[#f4f6f8]/60 flex items-center justify-end gap-2">
                    <Button
                        onClick={() => setDeleteDialogOpen(false)}
                        sx={{
                            height: "32px",
                            color: "#5d5f60",
                            textTransform: "none",
                            fontWeight: 600,
                            fontSize: "12px",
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
                        variant="contained"
                        disableElevation
                        onClick={handleConfirmDeleteSingle}
                        sx={{
                            height: "32px",
                            backgroundColor: "#c4242a",
                            "&:hover": { backgroundColor: "#a61c22" },
                            textTransform: "none",
                            fontWeight: 600,
                            fontSize: "12px",
                            borderRadius: "6px",
                            px: 2.5,
                        }}
                    >
                        Xác nhận xóa
                    </Button>
                </div>
            </Dialog>

            {/* Clear All Read Notifications Dialog */}
            <Dialog
                open={clearReadDialogOpen}
                onClose={() => setClearReadDialogOpen(false)}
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
                    <div className="w-9 h-9 rounded-lg bg-[#eef4fc] text-[#1d5fbf] flex items-center justify-center shrink-0">
                        <DeleteSweepOutlinedIcon sx={{ fontSize: 19 }} />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-[#131416] leading-snug">
                            Dọn dẹp thông báo đã đọc
                        </h3>
                        <p className="text-xs text-[#5d5f60]">
                            Giữ lại các thông báo chưa xử lý
                        </p>
                    </div>
                </div>

                <div className="px-6 py-4 bg-white">
                    <p className="text-xs text-[#5d5f60] leading-relaxed">
                        Hệ thống sẽ xóa toàn bộ các thông báo đã đọc để nhật ký vận hành gọn gàng hơn. Các thông báo chưa đọc sẽ được giữ nguyên. Bạn có muốn tiếp tục?
                    </p>
                </div>

                <div className="px-6 py-3.5 border-t border-[#f0f1f2] bg-[#f4f6f8]/60 flex items-center justify-end gap-2">
                    <Button
                        onClick={() => setClearReadDialogOpen(false)}
                        sx={{
                            height: "32px",
                            color: "#5d5f60",
                            textTransform: "none",
                            fontWeight: 600,
                            fontSize: "12px",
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
                        variant="contained"
                        disableElevation
                        onClick={handleClearAllRead}
                        sx={{
                            height: "32px",
                            backgroundColor: "#1d5fbf",
                            "&:hover": { backgroundColor: "#174ca0" },
                            textTransform: "none",
                            fontWeight: 600,
                            fontSize: "12px",
                            borderRadius: "6px",
                            px: 2.5,
                        }}
                    >
                        Dọn dẹp ngay
                    </Button>
                </div>
            </Dialog>
        </div>
    );
}
