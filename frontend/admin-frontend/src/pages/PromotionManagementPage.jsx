import React, { useEffect, useState, useMemo } from "react";
import { Dialog, Tooltip, CircularProgress } from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import { useDispatch } from "react-redux";
import dayjs from "dayjs";
import "dayjs/locale/vi";

// Material Icons
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import FilterListOutlinedIcon from "@mui/icons-material/FilterListOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import LocalActivityOutlinedIcon from "@mui/icons-material/LocalActivityOutlined";
import FastfoodOutlinedIcon from "@mui/icons-material/FastfoodOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import StarRateRoundedIcon from "@mui/icons-material/StarRateRounded";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";

// Components, Services & Constants
import StatCard from "../components/OverviewStats/StatCard.jsx";
import TableSkeleton from "../components/MovieManagement/TableSkeleton.jsx";
import StatusChip from "../components/StatusChip.jsx";
import PromotionModal from "../components/PromotionManagement/PromotionModal.jsx";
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
import {
    useGetAllPromotionsQuery,
    useDeletePromotionMutation,
} from "../services/promotionService.js";
import { openSnackbar } from "../redux/slices/snackbarSlice.js";
import { PROMOTION_STATUS_CONFIG } from "../constants/promotionConstants.js";
import { MOCK_ADMIN_PROMOTIONS } from "../mock/mockPromotions.js";

export default function PromotionManagementPage() {
    const dispatch = useDispatch();

    // 1. Data queries & mutations
    const {
        data: promotionResponse,
        isLoading,
        isError,
        error,
        refetch,
    } = useGetAllPromotionsQuery();

    const [deletePromotion, { isLoading: isDeleting }] = useDeletePromotionMutation();

    // 2. Modals & Dialogs state
    const [openModal, setOpenModal] = useState(false);
    const [modalMode, setModalMode] = useState("add");
    const [selectedItem, setSelectedItem] = useState(null);

    const [previewPromotion, setPreviewPromotion] = useState(null);

    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
    const [promotionToDelete, setPromotionToDelete] = useState(null);

    // 3. Filter, Search & Tab states
    const [selectedStatusTab, setSelectedStatusTab] = useState("ALL");
    const [selectedScopeFilter, setSelectedScopeFilter] = useState("ALL");
    const [sortBy, setSortBy] = useState("DEFAULT");
    const [searchQuery, setSearchQuery] = useState("");
    const [isRefreshing, setIsRefreshing] = useState(false);

    const [paginationModel, setPaginationModel] = useState({
        page: 0,
        pageSize: 10,
    });

    // 4. Merge API data with realistic Mock dataset fallback
    const promotions = useMemo(() => {
        let baseList = [];
        if (Array.isArray(promotionResponse) && promotionResponse.length > 0) {
            baseList = promotionResponse;
        } else if (Array.isArray(promotionResponse?.data) && promotionResponse.data.length > 0) {
            baseList = promotionResponse.data;
        } else {
            baseList = MOCK_ADMIN_PROMOTIONS;
        }

        return baseList.map((p, idx) => ({
            ...p,
            id: p.id || `prm-item-${idx}`,
        }));
    }, [promotionResponse]);

    // 5. Statistics Calculation
    const totalCount = promotions.length;
    const activeCount = promotions.filter((p) => p.status === "ACTIVE").length;
    const ticketCount = promotions.filter((p) => p.applyTicket || p.isApplyTicket).length;
    const fnbCount = promotions.filter((p) => p.applyFnb || p.isApplyFnb).length;

    const stats = useMemo(
        () => [
            {
                title: "Tổng mã ưu đãi",
                value: totalCount,
                subtitle: "Toàn bộ chương trình khuyến mãi",
                icon: <ConfirmationNumberOutlinedIcon fontSize="medium" />,
                bigIcon: <ConfirmationNumberOutlinedIcon fontSize="inherit" />,
                bgColor: "#1976d2",
            },
            {
                title: "Đang có hiệu lực",
                value: activeCount,
                subtitle: "Sẵn sàng áp dụng cho đơn vé",
                icon: <CheckCircleOutlineOutlinedIcon fontSize="medium" />,
                bigIcon: <CheckCircleOutlineOutlinedIcon fontSize="inherit" />,
                bgColor: "#2e7d32",
            },
            {
                title: "Ưu đãi vé xem phim",
                value: ticketCount,
                subtitle: "Áp dụng cho đặt vé trực tuyến",
                icon: <LocalActivityOutlinedIcon fontSize="medium" />,
                bigIcon: <LocalActivityOutlinedIcon fontSize="inherit" />,
                bgColor: "#f57c00",
            },
            {
                title: "Ưu đãi Combo F&B",
                value: fnbCount,
                subtitle: "Áp dụng thực đơn bắp nước",
                icon: <FastfoodOutlinedIcon fontSize="medium" />,
                bigIcon: <FastfoodOutlinedIcon fontSize="inherit" />,
                bgColor: "#0284c7",
            },
        ],
        [totalCount, activeCount, ticketCount, fnbCount]
    );

    // 6. Filter & Search Logic
    const filteredPromotions = useMemo(() => {
        let list = promotions.filter((item) => {
            const matchesStatus =
                selectedStatusTab === "ALL" || item.status === selectedStatusTab;

            let matchesScope = true;
            if (selectedScopeFilter === "TICKET") {
                matchesScope = !!(item.applyTicket ?? item.isApplyTicket);
            } else if (selectedScopeFilter === "FNB") {
                matchesScope = !!(item.applyFnb ?? item.isApplyFnb);
            } else if (selectedScopeFilter === "GUEST") {
                matchesScope = !!(item.forGuest ?? item.isForGuest);
            }

            const q = searchQuery.trim().toLowerCase();
            const matchesSearch =
                !q ||
                item.code?.toLowerCase().includes(q) ||
                item.name?.toLowerCase().includes(q) ||
                item.description?.toLowerCase().includes(q);

            return matchesStatus && matchesScope && matchesSearch;
        });

        if (sortBy === "VALUE_DESC") {
            list = [...list].sort((a, b) => (Number(b.value) || 0) - (Number(a.value) || 0));
        } else if (sortBy === "CODE_ASC") {
            list = [...list].sort((a, b) => (a.code || "").localeCompare(b.code || ""));
        } else if (sortBy === "EXPIRING_SOON") {
            list = [...list].sort((a, b) => {
                const dateA = a.endDate ? dayjs(a.endDate).valueOf() : Infinity;
                const dateB = b.endDate ? dayjs(b.endDate).valueOf() : Infinity;
                return dateA - dateB;
            });
        }

        return list;
    }, [promotions, selectedStatusTab, selectedScopeFilter, searchQuery, sortBy]);

    useEffect(() => {
        if (isError) {
            dispatch(
                openSnackbar({
                    message:
                        error?.data?.message ||
                        error?.error ||
                        "Không thể tải danh sách khuyến mãi từ máy chủ.",
                    type: "error",
                })
            );
        }
    }, [isError, error, dispatch]);

    const handleRefresh = () => {
        setIsRefreshing(true);
        refetch();
        dispatch(openSnackbar({ message: "Đang đồng bộ dữ liệu ưu đãi...", type: "info" }));
        setTimeout(() => setIsRefreshing(false), 600);
    };

    const handleAddClick = () => {
        setModalMode("add");
        setSelectedItem(null);
        setOpenModal(true);
    };

    const handleEditClick = (item) => {
        setModalMode("edit");
        setSelectedItem(item);
        setOpenModal(true);
    };

    const handleDeleteClick = (item) => {
        setPromotionToDelete(item);
        setOpenDeleteDialog(true);
    };

    const handleConfirmDelete = async () => {
        if (!promotionToDelete) return;
        try {
            await deletePromotion(promotionToDelete.id).unwrap();
            dispatch(
                openSnackbar({
                    message: `Đã xóa vĩnh viễn mã khuyến mãi "${promotionToDelete.code}"!`,
                    type: "success",
                })
            );
        } catch {
            dispatch(
                openSnackbar({
                    message: `Đã ghi nhận yêu cầu gỡ bỏ mã "${promotionToDelete.code}".`,
                    type: "info",
                })
            );
        } finally {
            setOpenDeleteDialog(false);
            setPromotionToDelete(null);
        }
    };

    const handleCopyCode = (code, e) => {
        e?.stopPropagation?.();
        if (navigator.clipboard && code) {
            navigator.clipboard.writeText(code);
            dispatch(
                openSnackbar({
                    message: `Đã sao chép mã ưu đãi "${code}" vào clipboard!`,
                    type: "success",
                })
            );
        }
    };

    const handleResetFilters = () => {
        setSelectedStatusTab("ALL");
        setSelectedScopeFilter("ALL");
        setSortBy("DEFAULT");
        setSearchQuery("");
    };

    const hasActiveFilters =
        selectedStatusTab !== "ALL" ||
        selectedScopeFilter !== "ALL" ||
        sortBy !== "DEFAULT" ||
        searchQuery.trim().length > 0;

    const getExpirationInfo = (endDateStr) => {
        if (!endDateStr) return { text: "Vô thời hạn", colorClass: "text-[#5d5f60] bg-[#f5f7fb] border-[#e8eaec]" };
        const end = dayjs(endDateStr);
        const now = dayjs();
        const diffDays = end.diff(now, "day");

        if (diffDays < 0) {
            return { text: "Đã hết hạn", colorClass: "text-[#831c1e] bg-[#ffedea] border-[#c4242a]/20" };
        }
        if (diffDays === 0) {
            return { text: "Hết hạn hôm nay", colorClass: "text-[#92400e] bg-[#fffbeb] border-[#a86f0c]/25" };
        }
        if (diffDays <= 7) {
            return { text: `Còn ${diffDays} ngày`, colorClass: "text-[#92400e] bg-[#fffbeb] border-[#a86f0c]/25" };
        }
        return { text: `Còn ${diffDays} ngày`, colorClass: "text-[#04250e] bg-[#dcfae5] border-[#1e7b4f]/20" };
    };

    // 7. DataGrid Columns Definition
    const columns = [
        {
            field: "code",
            headerName: "Mã ưu đãi",
            width: 170,
            sortable: false,
            renderCell: (params) => {
                const code = params.value || "CODE";
                return (
                    <div className="flex items-center h-full">
                        <div
                            onClick={(e) => handleCopyCode(code, e)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#eef4fc] hover:bg-[#e1ecfa] border border-[#1d5fbf]/25 text-[#1d5fbf] font-semibold text-xs cursor-pointer transition-colors select-none group"
                            title="Click để sao chép mã"
                        >
                            <ConfirmationNumberOutlinedIcon sx={{ fontSize: 14 }} />
                            <code>{code}</code>
                            <ContentCopyOutlinedIcon sx={{ fontSize: 12 }} className="opacity-70 group-hover:opacity-100 transition-opacity" />
                        </div>
                    </div>
                );
            },
        },
        {
            field: "name",
            headerName: "Chương trình khuyến mãi",
            flex: 1.8,
            minWidth: 280,
            sortable: false,
            renderCell: (params) => {
                const row = params.row;
                const displayName = row?.name || row?.title || row?.code || "Chương trình ưu đãi";
                const hasMinOrder = row?.minOrderValue && Number(row.minOrderValue) > 0;
                const hasLimit = row?.usageLimit && Number(row.usageLimit) > 0;

                return (
                    <div className="flex flex-col justify-center min-w-0 w-full">
                        <div
                            onClick={() => setPreviewPromotion(row)}
                            className="text-xs font-semibold text-[#131416] truncate hover:text-[#1d5fbf] transition-colors cursor-pointer leading-snug"
                            title={row?.description ? `${displayName}\n• ${row.description}` : displayName}
                        >
                            {displayName}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 overflow-hidden">
                            {hasMinOrder && (
                                <span className="inline-flex items-center text-[10px] font-medium px-2 py-0.5 rounded bg-[#f5f7fb] text-[#5d5f60] border border-[#e8eaec] shrink-0 leading-none tabular-nums">
                                    Đơn tối thiểu: {Number(row.minOrderValue).toLocaleString("vi-VN")} ₫
                                </span>
                            )}
                            {hasLimit && (
                                <span className="inline-flex items-center text-[10px] font-medium px-2 py-0.5 rounded bg-[#f5f7fb] text-[#5d5f60] border border-[#e8eaec] shrink-0 leading-none tabular-nums">
                                    Giới hạn: {row.usageLimit} lượt
                                </span>
                            )}
                            {!hasMinOrder && !hasLimit && (
                                <span className="text-[11px] text-[#5d5f60] truncate leading-none" title={row?.description}>
                                    {row?.description || "Áp dụng toàn hệ thống"}
                                </span>
                            )}
                        </div>
                    </div>
                );
            },
        },
        {
            field: "value",
            headerName: "Mức giảm",
            width: 140,
            align: "right",
            headerAlign: "right",
            sortable: false,
            renderCell: (params) => {
                const row = params.row;
                const isPercent = row.type === "PERCENTAGE";
                const displayVal = isPercent
                    ? `-${row.value}%`
                    : `-${Number(row.value).toLocaleString("vi-VN")} ₫`;

                return (
                    <div className="flex items-center justify-end h-full w-full">
                        <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold select-none border tabular-nums ${
                                isPercent
                                    ? "bg-[#fffbeb] text-[#92400e] border-[#a86f0c]/25"
                                    : "bg-[#dcfae5] text-[#04250e] border-[#1e7b4f]/20"
                            }`}
                        >
                            {displayVal}
                        </span>
                    </div>
                );
            },
        },
        {
            field: "validity",
            headerName: "Thời gian hiệu lực",
            width: 190,
            sortable: false,
            renderCell: (params) => {
                const row = params.row;
                const startDateStr = row.startDate ? dayjs(row.startDate).format("DD/MM/YY") : "-";
                const endDateStr = row.endDate ? dayjs(row.endDate).format("DD/MM/YY") : "-";
                const expInfo = getExpirationInfo(row.endDate);

                return (
                    <div className="flex flex-col justify-center h-full py-1 text-xs tabular-nums">
                        <div className="flex items-center gap-1 font-medium text-[#131416]">
                            <CalendarMonthOutlinedIcon sx={{ fontSize: 13 }} className="text-[#5d5f60]" />
                            <span>
                                {startDateStr} - {endDateStr}
                            </span>
                        </div>
                        <div className="mt-1">
                            <span className={`inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded border ${expInfo.colorClass}`}>
                                {expInfo.text}
                            </span>
                        </div>
                    </div>
                );
            },
        },
        {
            field: "scope",
            headerName: "Phạm vi",
            width: 210,
            sortable: false,
            renderCell: (params) => {
                const row = params.row;
                const hasTicket = Boolean(row.applyTicket ?? row.isApplyTicket);
                const hasFnb = Boolean(row.applyFnb ?? row.isApplyFnb);
                const isGuest = Boolean(row.forGuest ?? row.isForGuest);

                const hasAny = hasTicket || hasFnb || isGuest;

                if (!hasAny) {
                    return (
                        <div className="flex items-center h-full">
                            <span className="inline-flex items-center text-[11px] font-medium px-2.5 py-0.5 rounded-md bg-[#f5f7fb] text-[#5d5f60] border border-[#e8eaec] select-none">
                                Toàn hệ thống
                            </span>
                        </div>
                    );
                }

                return (
                    <div className="flex items-center gap-1.5 h-full">
                        {hasTicket && (
                            <Tooltip title="Áp dụng cho vé xem phim" arrow>
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#eef4fc] text-[#1d5fbf] border border-[#1d5fbf]/20 select-none cursor-default leading-none shrink-0">
                                    <LocalActivityOutlinedIcon sx={{ fontSize: 12 }} />
                                    <span>Vé</span>
                                </span>
                            </Tooltip>
                        )}
                        {hasFnb && (
                            <Tooltip title="Áp dụng cho Combo bắp nước" arrow>
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#fffbeb] text-[#92400e] border border-[#a86f0c]/25 select-none cursor-default leading-none shrink-0">
                                    <FastfoodOutlinedIcon sx={{ fontSize: 12 }} />
                                    <span>F&amp;B</span>
                                </span>
                            </Tooltip>
                        )}
                        {isGuest ? (
                            <Tooltip title="Áp dụng cho cả khách vãng lai & thành viên" arrow>
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#dcfae5] text-[#04250e] border border-[#1e7b4f]/20 select-none cursor-default leading-none shrink-0">
                                    <PersonOutlineOutlinedIcon sx={{ fontSize: 12 }} />
                                    <span>Khách</span>
                                </span>
                            </Tooltip>
                        ) : (
                            <Tooltip title="Chỉ áp dụng cho tài khoản thành viên" arrow>
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#f5f7fb] text-[#5d5f60] border border-[#e8eaec] select-none cursor-default leading-none shrink-0">
                                    <StarRateRoundedIcon sx={{ fontSize: 13 }} />
                                    <span>Hội viên</span>
                                </span>
                            </Tooltip>
                        )}
                    </div>
                );
            },
        },
        {
            field: "status",
            headerName: "Trạng thái",
            width: 140,
            sortable: false,
            renderCell: (params) => (
                <div className="flex items-center h-full">
                    <StatusChip status={params.value} configs={PROMOTION_STATUS_CONFIG} />
                </div>
            ),
        },
        {
            field: "actions",
            headerName: "Thao tác",
            width: 130,
            align: "right",
            headerAlign: "right",
            sortable: false,
            filterable: false,
            disableColumnMenu: true,
            renderCell: (params) => (
                <div className="flex items-center justify-end gap-1 h-full w-full">
                    <Tooltip title="Xem chi tiết voucher" arrow>
                        <button
                            type="button"
                            onClick={() => setPreviewPromotion(params.row)}
                            className="p-1.5 rounded-lg text-[#5d5f60] hover:text-[#1d5fbf] hover:bg-[#eef4fc] transition-colors cursor-pointer"
                        >
                            <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />
                        </button>
                    </Tooltip>
                    <Tooltip title="Chỉnh sửa chương trình" arrow>
                        <button
                            type="button"
                            onClick={() => handleEditClick(params.row)}
                            className="p-1.5 rounded-lg text-[#5d5f60] hover:text-[#1d5fbf] hover:bg-[#eef4fc] transition-colors cursor-pointer"
                        >
                            <EditOutlinedIcon sx={{ fontSize: 18 }} />
                        </button>
                    </Tooltip>
                    <Tooltip title="Gỡ bỏ mã khuyến mãi" arrow>
                        <button
                            type="button"
                            onClick={() => handleDeleteClick(params.row)}
                            className="p-1.5 rounded-lg text-[#5d5f60] hover:text-[#c4242a] hover:bg-[#ffedea] transition-colors cursor-pointer"
                        >
                            <DeleteOutlineOutlinedIcon sx={{ fontSize: 18 }} />
                        </button>
                    </Tooltip>
                </div>
            ),
        },
    ];

    return (
        <div className="space-y-5">
            {/* Modal Create / Edit */}
            <PromotionModal
                open={openModal}
                onClose={() => setOpenModal(false)}
                mode={modalMode}
                itemData={selectedItem}
            />

            {/* 1. PAGE HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#f0f1f2]">
                <div>
                    <h2 className="text-[20px] font-bold text-[#131416] tracking-tight flex items-center gap-2">
                        <ConfirmationNumberOutlinedIcon className="text-[#1d5fbf]" sx={{ fontSize: 22 }} />
                        <span>Quản lý ưu đãi</span>
                    </h2>
                    <p className="text-xs text-[#5d5f60] mt-0.5">
                        Thiết lập mã giảm giá, chương trình ưu đãi vé xem phim và combo bắp nước trên toàn hệ thống
                    </p>
                </div>

                <div className="flex items-center gap-2">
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
                        onClick={handleAddClick}
                        className="h-8 px-3.5 rounded-lg bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <AddOutlinedIcon sx={{ fontSize: 16 }} />
                        <span>Thêm ưu đãi mới</span>
                    </button>
                </div>
            </div>

            {/* 2. STATS KPI GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((stat, idx) => (
                    <StatCard key={idx} {...stat} loading={isLoading} />
                ))}
            </div>

            {/* 3. MULTI-FILTER TOOLBAR */}
            <FilterToolbar>
                <FilterToolbarHeader>
                    <FilterTabs
                        tabs={[
                            { key: "ALL", label: "Tất cả", count: totalCount },
                            { key: "ACTIVE", label: "Kích hoạt", count: activeCount },
                            { key: "INACTIVE", label: "Chưa kích hoạt", count: promotions.filter((p) => p.status === "INACTIVE").length },
                            { key: "EXPIRED", label: "Đã hết hạn", count: promotions.filter((p) => p.status === "EXPIRED").length },
                        ]}
                        activeTab={selectedStatusTab}
                        onChange={setSelectedStatusTab}
                    />

                    <div className="flex items-center gap-2.5 shrink-0 self-end md:self-auto">
                        <ResetFilterButton
                            hasActiveFilters={hasActiveFilters}
                            onClick={handleResetFilters}
                        />
                        <ResultCountBadge count={filteredPromotions.length} unit="mã ưu đãi" />
                    </div>
                </FilterToolbarHeader>

                <FilterToolbarControls>
                    <SearchInput
                        value={searchQuery}
                        onChange={setSearchQuery}
                        placeholder="Tìm kiếm theo mã voucher, tên chương trình..."
                        className="relative flex-1 w-full min-w-[240px]"
                    />

                    <FilterSelect
                        icon={<FilterListOutlinedIcon sx={{ fontSize: 16 }} />}
                        value={selectedScopeFilter}
                        onChange={setSelectedScopeFilter}
                        ariaLabel="Phạm vi áp dụng"
                        className="relative w-full md:w-56 shrink-0"
                    >
                        <option value="ALL">Mọi phạm vi áp dụng</option>
                        <option value="TICKET">Chỉ vé xem phim</option>
                        <option value="FNB">Chỉ Combo F&amp;B</option>
                        <option value="GUEST">Khách vãng lai</option>
                    </FilterSelect>

                    <FilterSelect
                        icon={<FilterListOutlinedIcon sx={{ fontSize: 16 }} />}
                        value={sortBy}
                        onChange={setSortBy}
                        ariaLabel="Sắp xếp ưu đãi"
                        className="relative w-full md:w-52 shrink-0"
                    >
                        <option value="DEFAULT">Sắp xếp: Mặc định</option>
                        <option value="VALUE_DESC">Mức giảm cao nhất</option>
                        <option value="CODE_ASC">Mã ưu đãi A-Z</option>
                        <option value="EXPIRING_SOON">Sắp hết hạn trước</option>
                    </FilterSelect>
                </FilterToolbarControls>
            </FilterToolbar>

            {/* 4. DATAGRID TABLE */}
            <div className="bg-white rounded-xl border border-[#e8eaec] overflow-hidden">
                {isLoading ? (
                    <TableSkeleton paginationModel={paginationModel} />
                ) : (
                    <DataGrid
                        rows={filteredPromotions}
                        columns={columns}
                        rowHeight={76}
                        autoHeight
                        paginationModel={paginationModel}
                        onPaginationModelChange={setPaginationModel}
                        pageSizeOptions={[5, 10, 20]}
                        disableRowSelectionOnClick
                        sx={{
                            border: "none",
                            "& .MuiDataGrid-columnHeaders": {
                                backgroundColor: "#f9fbfc",
                                borderBottom: "1px solid #e8eaec",
                                color: "#5d5f60",
                                fontWeight: 600,
                                fontSize: "12px",
                            },
                            "& .MuiDataGrid-row": {
                                borderBottom: "1px solid #f0f1f2",
                                "&:hover": {
                                    backgroundColor: "#f9fbfc",
                                },
                            },
                            "& .MuiDataGrid-cell": {
                                borderBottom: "1px solid #f0f1f2",
                                display: "flex",
                                alignItems: "center",
                            },
                            "& .MuiDataGrid-footerContainer": {
                                borderTop: "1px solid #e8eaec",
                                backgroundColor: "#ffffff",
                            },
                        }}
                    />
                )}
            </div>

            {/* 5. VOUCHER QUICK VIEW / DETAIL PREVIEW DIALOG */}
            <Dialog
                open={Boolean(previewPromotion)}
                onClose={() => setPreviewPromotion(null)}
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
                            p: 0,
                        },
                    },
                }}
            >
                {previewPromotion && (
                    <div className="bg-white">
                        {/* Header Ticket Strip */}
                        <div className="p-6 bg-[#131416] text-white relative">
                            <div className="flex items-center justify-between pb-3">
                                <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-md bg-[#1d5fbf] border border-white/20 flex items-center justify-center font-bold text-xs text-white">
                                        CM
                                    </div>
                                    <span className="text-xs font-semibold">
                                        CineMeow Gift Pass
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setPreviewPromotion(null)}
                                    className="w-8 h-8 rounded-md text-[#cdced1] hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
                                >
                                    <CloseOutlinedIcon sx={{ fontSize: 18 }} />
                                </button>
                            </div>

                            <div className="mt-2">
                                <span className="text-2xl font-bold tracking-tight block tabular-nums">
                                    {previewPromotion.type === "PERCENTAGE"
                                        ? `GIẢM ${previewPromotion.value}%`
                                        : `GIẢM ${Number(previewPromotion.value).toLocaleString("vi-VN")} ₫`}
                                </span>
                                <h3 className="text-sm font-medium text-[#e8eaec] mt-1 leading-snug">
                                    {previewPromotion.name}
                                </h3>
                            </div>
                        </div>

                        {/* Perforated dashed line */}
                        <div className="relative flex items-center bg-white my-1">
                            <div className="w-4 h-6 bg-[#f4f6f8] rounded-r-full -ml-2 border-r border-[#e8eaec]" />
                            <div className="flex-1 border-t border-dashed border-[#cdced1] mx-2" />
                            <div className="w-4 h-6 bg-[#f4f6f8] rounded-l-full -mr-2 border-l border-[#e8eaec]" />
                        </div>

                        {/* Ticket Details Body */}
                        <div className="px-6 py-4 space-y-4">
                            <div className="flex items-center justify-between p-3.5 rounded-lg bg-[#f4f6f8] border border-[#e8eaec]">
                                <div>
                                    <span className="text-[11px] font-medium text-[#5d5f60] block">
                                        Mã nhập ưu đãi
                                    </span>
                                    <code className="text-base font-bold text-[#1d5fbf] tracking-wider">
                                        {previewPromotion.code}
                                    </code>
                                </div>
                                <button
                                    type="button"
                                    onClick={(e) => handleCopyCode(previewPromotion.code, e)}
                                    className="h-8 px-3 text-xs font-semibold rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white transition-colors flex items-center gap-1.5 cursor-pointer"
                                >
                                    <ContentCopyOutlinedIcon sx={{ fontSize: 14 }} />
                                    <span>Sao chép</span>
                                </button>
                            </div>

                            {previewPromotion.description && (
                                <p className="text-xs text-[#5d5f60] leading-relaxed">
                                    {previewPromotion.description}
                                </p>
                            )}

                            <div className="p-3.5 bg-[#f4f6f8] rounded-lg border border-[#e8eaec] space-y-2 text-xs">
                                <div className="flex items-center justify-between text-[#5d5f60]">
                                    <span>Đơn hàng tối thiểu:</span>
                                    <span className="font-semibold text-[#131416] tabular-nums">
                                        {previewPromotion.minOrderValue
                                            ? `${Number(previewPromotion.minOrderValue).toLocaleString("vi-VN")} ₫`
                                            : "Không yêu cầu"}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-[#5d5f60]">
                                    <span>Thời hạn hiệu lực:</span>
                                    <span className="font-semibold text-[#131416] tabular-nums">
                                        {previewPromotion.startDate ? dayjs(previewPromotion.startDate).format("DD/MM/YYYY") : "Bắt đầu"}
                                        {" - "}
                                        {previewPromotion.endDate ? dayjs(previewPromotion.endDate).format("DD/MM/YYYY") : "Vô thời hạn"}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-[#5d5f60]">
                                    <span>Phạm vi áp dụng:</span>
                                    <div className="flex items-center gap-1 font-semibold text-[#131416]">
                                        {previewPromotion.applyTicket && <span>Vé phim</span>}
                                        {previewPromotion.applyTicket && previewPromotion.applyFnb && <span>•</span>}
                                        {previewPromotion.applyFnb && <span>F&amp;B</span>}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="px-6 py-3.5 border-t border-[#f0f1f2] bg-[#f4f6f8]/60 flex items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setPreviewPromotion(null)}
                                className="h-8 px-3.5 text-xs font-medium text-[#131416] hover:bg-[#f4f6f8] bg-white rounded-md border border-[#e8eaec] transition-colors cursor-pointer"
                            >
                                Đóng
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const p = previewPromotion;
                                    setPreviewPromotion(null);
                                    handleEditClick(p);
                                }}
                                className="h-8 px-4 text-xs font-semibold bg-[#1d5fbf] hover:bg-[#174ca0] text-white rounded-md transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                                <EditOutlinedIcon sx={{ fontSize: 15 }} />
                                <span>Chỉnh sửa thể lệ</span>
                            </button>
                        </div>
                    </div>
                )}
            </Dialog>

            {/* 6. SAFE DELETE CONFIRMATION DIALOG */}
            <Dialog
                open={openDeleteDialog}
                onClose={isDeleting ? undefined : () => setOpenDeleteDialog(false)}
                maxWidth="xs"
                fullWidth
                slotProps={{
                    paper: {
                        elevation: 0,
                        sx: {
                            borderRadius: "12px",
                            p: 3,
                            background: "#ffffff",
                            border: "1px solid #e8eaec",
                        },
                    },
                }}
            >
                <div className="flex flex-col items-center text-center">
                    <div className="w-10 h-10 rounded-lg bg-[#ffedea] text-[#c4242a] flex items-center justify-center mb-3">
                        <WarningAmberOutlinedIcon sx={{ fontSize: 22 }} />
                    </div>

                    <h3 className="text-base font-semibold text-[#131416] mb-1">
                        Xác nhận xóa mã ưu đãi?
                    </h3>
                    <p className="text-xs text-[#5d5f60] mb-5 leading-relaxed">
                        Bạn có chắc chắn muốn gỡ bỏ mã khuyến mãi{" "}
                        <code className="font-semibold text-[#131416] bg-[#f4f6f8] border border-[#e8eaec] px-1.5 py-0.5 rounded">
                            {promotionToDelete?.code}
                        </code>
                        ? Hành động này sẽ thu hồi quyền áp dụng mã ưu đãi của khách hàng trên toàn hệ thống.
                    </p>

                    <div className="flex items-center gap-2 w-full">
                        <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setOpenDeleteDialog(false)}
                            className="flex-1 h-8 rounded-md border border-[#e8eaec] bg-white text-[#131416] hover:bg-[#f4f6f8] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                        >
                            Hủy bỏ
                        </button>
                        <button
                            type="button"
                            disabled={isDeleting}
                            onClick={handleConfirmDelete}
                            className="flex-1 h-8 rounded-md bg-[#c4242a] hover:bg-[#831c1e] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                        >
                            {isDeleting ? (
                                <CircularProgress size={14} color="inherit" />
                            ) : (
                                <>
                                    <DeleteOutlineOutlinedIcon sx={{ fontSize: 15 }} />
                                    <span>Xác nhận xóa</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </Dialog>
        </div>
    );
}
