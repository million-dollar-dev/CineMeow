import React, { useEffect, useState, useMemo } from "react";
import { DataGrid } from "@mui/x-data-grid";
import { Box, Dialog, Tooltip } from "@mui/material";
import { useDispatch } from "react-redux";

// Material Icons
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import WeekendOutlinedIcon from "@mui/icons-material/WeekendOutlined";
import ChairOutlinedIcon from "@mui/icons-material/ChairOutlined";
import FilterListOutlinedIcon from "@mui/icons-material/FilterListOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import VerifiedIcon from "@mui/icons-material/Verified";
import TableChartOutlinedIcon from "@mui/icons-material/TableChartOutlined";

// Components, Services & Mock
import StatCard from "../components/OverviewStats/StatCard.jsx";
import TicketPriceModal from "../components/CinemaManagement/TicketPriceModal.jsx";
import {
    FilterToolbar,
    ResetFilterButton,
    ResultCountBadge,
    SearchInput,
    FilterSelect,
} from "../components/common/FilterToolbar/index.js";
import { useGetAllBrandsQuery } from "../services/brandService.js";
import { openSnackbar } from "../redux/slices/snackbarSlice.js";
import { MOCK_ADMIN_BRANDS } from "../mock/mockBrands.js";
import {
    ROOM_FORMAT_CONFIG,
    ROOM_TYPES,
    DEFAULT_BRAND_PRICING,
} from "../mock/mockPricing.js";

export default function PricingManagementPage() {
    const dispatch = useDispatch();

    // 1. Data queries
    const {
        data: brandResponse,
        isLoading,
        isError,
        error,
        refetch,
    } = useGetAllBrandsQuery();

    const brands = useMemo(() => {
        const apiBrands = brandResponse?.data;
        if (apiBrands && apiBrands.length > 0) return apiBrands;
        return MOCK_ADMIN_BRANDS;
    }, [brandResponse]);

    // 2. Modals state
    const [openModal, setOpenModal] = useState(false);
    const [selectedBrand, setSelectedBrand] = useState(null);
    const [previewBrand, setPreviewBrand] = useState(null);

    // 3. Filter & Search states
    const [searchQuery, setSearchQuery] = useState("");
    const [sortBy, setSortBy] = useState("DEFAULT");
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Table pagination state
    const [paginationModel, setPaginationModel] = useState({
        page: 0,
        pageSize: 10,
    });

    // 4. Statistics Calculation
    const totalBrands = brands.length;

    const stats = useMemo(
        () => [
            {
                title: "Chuỗi rạp định giá",
                value: `${totalBrands} Chuỗi`,
                subtitle: "Áp dụng chính sách toàn quốc",
                icon: <StorefrontOutlinedIcon fontSize="medium" />,
                bigIcon: <StorefrontOutlinedIcon fontSize="inherit" />,
                bgColor: "#1976d2",
            },
            {
                title: "Vé 2D tiêu chuẩn",
                value: "85.000 ₫",
                subtitle: "Định mức vé đơn 2D phổ thông",
                icon: <ConfirmationNumberOutlinedIcon fontSize="medium" />,
                bigIcon: <ConfirmationNumberOutlinedIcon fontSize="inherit" />,
                bgColor: "#2e7d32",
            },
            {
                title: "Vé IMAX / 4DX",
                value: "190.000 ₫",
                subtitle: "Định mức phòng chiếu công nghệ cao",
                icon: <WorkspacePremiumOutlinedIcon fontSize="medium" />,
                bigIcon: <WorkspacePremiumOutlinedIcon fontSize="inherit" />,
                bgColor: "#f57c00",
            },
            {
                title: "Định dạng phòng chiếu",
                value: "4 Định dạng",
                subtitle: "Chuẩn 2D, 3D, IMAX & 4DX",
                icon: <TableChartOutlinedIcon fontSize="medium" />,
                bigIcon: <TableChartOutlinedIcon fontSize="inherit" />,
                bgColor: "#0284c7",
            },
        ],
        [totalBrands]
    );

    // 5. Filter & Sort Logic
    const filteredBrands = useMemo(() => {
        let list = brands.filter((b) => {
            if (!searchQuery.trim()) return true;
            const q = searchQuery.toLowerCase().trim();
            return (
                b.name?.toLowerCase().includes(q) ||
                b.description?.toLowerCase().includes(q)
            );
        });

        if (sortBy === "NAME_ASC") {
            list = [...list].sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        } else if (sortBy === "NAME_DESC") {
            list = [...list].sort((a, b) => (b.name || "").localeCompare(a.name || ""));
        }

        return list;
    }, [brands, searchQuery, sortBy]);

    useEffect(() => {
        if (isError) {
            dispatch(
                openSnackbar({
                    message: error?.data?.message || error?.error || "Không thể tải danh sách thương hiệu.",
                    type: "error",
                })
            );
        }
    }, [isError, error, dispatch]);

    const handleRefresh = () => {
        setIsRefreshing(true);
        refetch();
        dispatch(openSnackbar({ message: "Đang đồng bộ dữ liệu biểu giá vé...", type: "info" }));
        setTimeout(() => setIsRefreshing(false), 600);
    };

    const handleOpenEditModal = (brand) => {
        setSelectedBrand(brand);
        setOpenModal(true);
    };

    const handleResetFilters = () => {
        setSearchQuery("");
        setSortBy("DEFAULT");
    };

    // 6. DataGrid Columns Definition
    const columns = [
        {
            field: "brandInfo",
            headerName: "Chuỗi rạp chiếu",
            flex: 1.4,
            minWidth: 280,
            sortable: false,
            renderCell: (params) => {
                const row = params.row;
                return (
                    <div className="flex items-center gap-3.5 py-2 w-full min-w-0">
                        <div
                            onClick={() => setPreviewBrand(row)}
                            className="relative w-12 h-12 rounded-xl overflow-hidden bg-white border border-[#e8eaec] shrink-0 group/img cursor-pointer flex items-center justify-center p-1"
                        >
                            <img
                                src={row.logoUrl}
                                alt={row.name}
                                className="w-full h-full object-contain group-hover/img:scale-105 transition-transform duration-300"
                                onError={(e) => {
                                    e.currentTarget.src =
                                        "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=150";
                                }}
                            />
                            <div className="absolute inset-0 bg-black/35 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white">
                                <VisibilityOutlinedIcon sx={{ fontSize: 16 }} />
                            </div>
                        </div>

                        <div className="min-w-0 flex-1 py-1 flex flex-col justify-center">
                            <div className="flex items-center gap-1.5">
                                <h3
                                    onClick={() => setPreviewBrand(row)}
                                    className="text-sm font-semibold text-[#131416] truncate hover:text-[#1d5fbf] cursor-pointer transition-colors leading-snug"
                                    title={row.name}
                                >
                                    {row.name}
                                </h3>
                                <VerifiedIcon sx={{ fontSize: 15 }} className="text-[#1d5fbf] shrink-0" />
                            </div>

                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                                <code className="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf] border border-[#1d5fbf]/20 shrink-0">
                                    ID: #{String(row.id).slice(-4)}
                                </code>
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-[#dcfae5] text-[#04250e] border border-[#1e7b4f]/20 shrink-0">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#1e7b4f]" />
                                    <span>Biểu phí hiệu lực</span>
                                </span>
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            field: "pricingOverview",
            headerName: "Biểu phí theo định dạng",
            flex: 1.8,
            minWidth: 360,
            sortable: false,
            renderCell: () => {
                return (
                    <div className="flex items-center gap-2 py-2 w-full flex-wrap tabular-nums">
                        <div className="px-2.5 py-1 rounded-lg bg-[#eef4fc] border border-[#1d5fbf]/20 text-[11px] font-semibold text-[#1d5fbf] flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#1d5fbf]" />
                            <span>2D: 80k - 180k ₫</span>
                        </div>
                        <div className="px-2.5 py-1 rounded-lg bg-[#dcfae5] border border-[#1e7b4f]/20 text-[11px] font-semibold text-[#04250e] flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#1e7b4f]" />
                            <span>3D: 110k - 250k ₫</span>
                        </div>
                        <div className="px-2.5 py-1 rounded-lg bg-[#fffbeb] border border-[#a86f0c]/25 text-[11px] font-semibold text-[#92400e] flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#a86f0c]" />
                            <span>IMAX: 180k - 390k ₫</span>
                        </div>
                        <div className="px-2.5 py-1 rounded-lg bg-[#ffedea] border border-[#c4242a]/20 text-[11px] font-semibold text-[#831c1e] flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#c4242a]" />
                            <span>4DX: 200k - 420k ₫</span>
                        </div>
                    </div>
                );
            },
        },
        {
            field: "seatClasses",
            headerName: "Hạng ghế áp dụng",
            width: 180,
            sortable: false,
            headerAlign: "center",
            align: "center",
            renderCell: () => {
                return (
                    <div className="flex items-center justify-center gap-2 py-1 w-full">
                        <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#f5f7fb] text-[#131416] font-medium text-xs border border-[#e8eaec]">
                            <ChairOutlinedIcon sx={{ fontSize: 14 }} />
                            <span>Ghế đơn</span>
                        </div>
                        <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#ffedea] text-[#831c1e] font-medium text-xs border border-[#c4242a]/20">
                            <WeekendOutlinedIcon sx={{ fontSize: 14 }} />
                            <span>Ghế đôi</span>
                        </div>
                    </div>
                );
            },
        },
        {
            field: "actions",
            headerName: "Thao tác",
            width: 240,
            minWidth: 230,
            sortable: false,
            filterable: false,
            disableColumnMenu: true,
            headerAlign: "right",
            align: "right",
            renderCell: (params) => {
                const row = params.row;
                return (
                    <div className="flex items-center justify-end gap-2 w-full h-full pr-1">
                        <Tooltip title="Xem nhanh bảng giá" arrow>
                            <button
                                type="button"
                                onClick={() => setPreviewBrand(row)}
                                className="h-8 px-2.5 rounded-lg border border-[#e8eaec] bg-white text-[#5d5f60] hover:text-[#131416] hover:bg-[#f5f7fb] text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                            >
                                <VisibilityOutlinedIcon sx={{ fontSize: 15 }} />
                                <span>Xem nhanh</span>
                            </button>
                        </Tooltip>

                        <Tooltip title="Thiết lập ma trận giá vé chi tiết" arrow>
                            <button
                                type="button"
                                onClick={() => handleOpenEditModal(row)}
                                className="h-8 px-3 rounded-lg bg-[#eef4fc] hover:bg-[#e1ecfa] text-[#1d5fbf] border border-[#1d5fbf]/25 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                            >
                                <EditOutlinedIcon sx={{ fontSize: 15 }} />
                                <span>Tùy chỉnh giá</span>
                            </button>
                        </Tooltip>
                    </div>
                );
            },
        },
    ];

    return (
        <div className="space-y-5">
            {/* 1. PAGE HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#f0f1f2]">
                <div>
                    <h2 className="text-[20px] font-bold text-[#131416] tracking-tight flex items-center gap-2">
                        <PaymentsOutlinedIcon className="text-[#1d5fbf]" sx={{ fontSize: 22 }} />
                        <span>Bảng giá vé rạp</span>
                    </h2>
                    <p className="text-xs text-[#5d5f60] mt-0.5">
                        Quản lý biểu phí vé xem phim theo từng chuỗi thương hiệu, định dạng phòng chiếu (2D, 3D, IMAX, 4DX) và phân hạng ghế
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
                        onClick={() => handleOpenEditModal(brands[0] || null)}
                        className="h-8 px-3.5 rounded-lg bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <PaymentsOutlinedIcon sx={{ fontSize: 15 }} />
                        <span>Tùy chỉnh giá vé chuỗi rạp</span>
                    </button>
                </div>
            </div>

            {/* 2. STATS KPI CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((stat, index) => (
                    <StatCard
                        key={index}
                        title={stat.title}
                        value={stat.value}
                        subtitle={stat.subtitle}
                        icon={stat.icon}
                        bigIcon={stat.bigIcon}
                        bgColor={stat.bgColor}
                        loading={isLoading}
                    />
                ))}
            </div>

            {/* 3. FILTER & SEARCH TOOLBAR */}
            <FilterToolbar className="flex flex-col md:flex-row items-center justify-between gap-4 space-y-0">
                <SearchInput
                    value={searchQuery}
                    onChange={setSearchQuery}
                    placeholder="Tìm chuỗi rạp theo tên..."
                    className="relative flex-1 min-w-[240px] max-w-md w-full"
                />

                <div className="w-full md:w-auto flex items-center justify-between md:justify-end gap-3 flex-wrap">
                    <FilterSelect
                        icon={<FilterListOutlinedIcon sx={{ fontSize: 16 }} />}
                        value={sortBy}
                        onChange={setSortBy}
                        ariaLabel="Sắp xếp chuỗi rạp"
                        className="relative min-w-[200px]"
                    >
                        <option value="DEFAULT">Sắp xếp: Mặc định</option>
                        <option value="NAME_ASC">Tên chuỗi (A → Z)</option>
                        <option value="NAME_DESC">Tên chuỗi (Z → A)</option>
                    </FilterSelect>

                    <ResetFilterButton
                        hasActiveFilters={Boolean(searchQuery || sortBy !== "DEFAULT")}
                        onClick={handleResetFilters}
                    />

                    <ResultCountBadge count={filteredBrands.length} unit="chuỗi rạp" />
                </div>
            </FilterToolbar>

            {/* 4. DATAGRID TABLE */}
            <Box
                sx={{
                    width: "100%",
                    height: 640,
                    backgroundColor: "#ffffff",
                    borderRadius: "12px",
                    border: "1px solid #e8eaec",
                    overflow: "hidden",
                }}
            >
                <DataGrid
                    rows={filteredBrands}
                    columns={columns}
                    loading={isLoading}
                    disableRowSelectionOnClick
                    rowHeight={92}
                    paginationModel={paginationModel}
                    onPaginationModelChange={setPaginationModel}
                    pageSizeOptions={[5, 10, 20]}
                    pagination
                    sx={{
                        border: "none",
                        "& .MuiDataGrid-columnHeaders": {
                            backgroundColor: "#f9fbfc",
                            borderBottom: "1px solid #e8eaec",
                            color: "#5d5f60",
                            fontSize: "12px",
                            fontWeight: 600,
                        },
                        "& .MuiDataGrid-row": {
                            borderBottom: "1px solid #f0f1f2",
                            "&:hover": {
                                backgroundColor: "#f9fbfc",
                            },
                        },
                        "& .MuiDataGrid-cell": {
                            display: "flex",
                            alignItems: "center",
                            borderBottom: "1px solid #f0f1f2",
                            lineHeight: "normal !important",
                        },
                        "& .MuiDataGrid-cell:focus, & .MuiDataGrid-cell:focus-within": {
                            outline: "none !important",
                        },
                        "& .MuiDataGrid-footerContainer": {
                            borderTop: "1px solid #e8eaec",
                        },
                    }}
                />
            </Box>

            {/* 5. TICKET PRICE MATRIX MODAL */}
            <TicketPriceModal
                open={openModal}
                onClose={() => setOpenModal(false)}
                brand={selectedBrand}
            />

            {/* 6. QUICK PRICING MATRIX PREVIEW DIALOG */}
            <Dialog
                open={Boolean(previewBrand)}
                onClose={() => setPreviewBrand(null)}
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
                {previewBrand && (
                    <div className="flex flex-col">
                        <div className="px-6 py-4 border-b border-[#f0f1f2] flex items-center justify-between bg-white">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-white p-1 border border-[#e8eaec] shrink-0 flex items-center justify-center overflow-hidden">
                                    <img
                                        src={previewBrand.logoUrl}
                                        alt={previewBrand.name}
                                        className="w-full h-full object-contain"
                                    />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-[#131416] leading-tight">
                                        Bảng giá: {previewBrand.name}
                                    </h3>
                                    <span className="text-xs text-[#5d5f60]">
                                        Biểu phí niêm yết theo định dạng &amp; loại ghế
                                    </span>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPreviewBrand(null)}
                                className="w-8 h-8 rounded-md hover:bg-[#ebedee] text-[#5d5f60] hover:text-[#131416] flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <CloseOutlinedIcon sx={{ fontSize: 18 }} />
                            </button>
                        </div>

                        <div className="px-6 py-5 bg-white">
                            <div className="rounded-lg border border-[#e8eaec] overflow-hidden bg-white">
                                <table className="w-full text-left text-xs border-collapse">
                                    <thead>
                                        <tr className="bg-[#f4f6f8] text-xs font-semibold text-[#5d5f60] border-b border-[#e8eaec]">
                                            <th className="p-3">Định dạng</th>
                                            <th className="p-3 text-right">Ghế đơn (Normal)</th>
                                            <th className="p-3 text-right">Ghế đôi (Couple)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#f0f1f2] tabular-nums">
                                        {ROOM_TYPES.map((fmt) => {
                                            const cfg = ROOM_FORMAT_CONFIG[fmt];
                                            const norm = DEFAULT_BRAND_PRICING.find(
                                                (p) => p.roomType === fmt && p.seatType === "NORMAL"
                                            );
                                            const coup = DEFAULT_BRAND_PRICING.find(
                                                (p) => p.roomType === fmt && p.seatType === "COUPLE"
                                            );
                                            return (
                                                <tr key={fmt} className="hover:bg-[#f9fbfc]">
                                                    <td className="p-3 font-semibold text-[#131416] flex items-center gap-2">
                                                        <span className={`w-2 h-2 rounded-full ${cfg.pillColor}`} />
                                                        <span>{cfg.label}</span>
                                                    </td>
                                                    <td className="p-3 text-right font-semibold text-[#131416]">
                                                        {(norm?.price || 85000).toLocaleString("vi-VN")} ₫
                                                    </td>
                                                    <td className="p-3 text-right font-semibold text-[#1d5fbf]">
                                                        {(coup?.price || 180000).toLocaleString("vi-VN")} ₫
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="px-6 py-3.5 border-t border-[#f0f1f2] bg-[#f4f6f8]/60 flex items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setPreviewBrand(null)}
                                className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white text-[#131416] hover:bg-[#f4f6f8] text-xs font-medium transition-colors cursor-pointer"
                            >
                                Đóng
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const b = previewBrand;
                                    setPreviewBrand(null);
                                    handleOpenEditModal(b);
                                }}
                                className="h-8 px-4 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                                <EditOutlinedIcon sx={{ fontSize: 15 }} />
                                <span>Chỉnh sửa biểu giá</span>
                            </button>
                        </div>
                    </div>
                )}
            </Dialog>
        </div>
    );
}
