import React, { useState, useMemo } from "react";
import { DataGrid } from "@mui/x-data-grid";
import { Box, Dialog, Tooltip } from "@mui/material";
import { useDispatch } from "react-redux";

// Material Icons
import FastfoodOutlinedIcon from "@mui/icons-material/FastfoodOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import FilterListOutlinedIcon from "@mui/icons-material/FilterListOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import HighlightOffOutlinedIcon from "@mui/icons-material/HighlightOffOutlined";
import LocalActivityOutlinedIcon from "@mui/icons-material/LocalActivityOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";

// Components, Services & Mock
import StatCard from "../components/OverviewStats/StatCard.jsx";
import TableSkeleton from "../components/MovieManagement/TableSkeleton.jsx";
import FnBModal from "../components/CinemaManagement/FnBModal.jsx";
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
    useGetAllFnBsQuery,
    useDeleteFnBMutation,
} from "../services/cinemaService.js";
import { useGetAllBrandsQuery } from "../services/brandService.js";
import { openSnackbar } from "../redux/slices/snackbarSlice.js";
import { FNB_AVAILABLE, FNB_CATEGORY } from "../constants/fnbConstants.js";
import { MOCK_ADMIN_FNBS } from "../mock/mockFnB.js";
import { MOCK_ADMIN_BRANDS } from "../mock/mockBrands.js";

export default function FnBManagementPage() {
    const dispatch = useDispatch();

    // 1. Data queries
    const {
        data: itemResponse,
        isLoading: isItemsLoading,
        refetch: refetchItems,
    } = useGetAllFnBsQuery();

    const { data: brandResponse } = useGetAllBrandsQuery();

    const [deleteFnB, { isLoading: isDeleting }] = useDeleteFnBMutation();

    const items = useMemo(() => {
        const apiItems = itemResponse?.data;
        if (apiItems && apiItems.length > 0) return apiItems;
        return MOCK_ADMIN_FNBS;
    }, [itemResponse]);

    const brands = useMemo(() => {
        const apiBrands = brandResponse?.data;
        if (apiBrands && apiBrands.length > 0) return apiBrands;
        return MOCK_ADMIN_BRANDS;
    }, [brandResponse]);

    // 2. Local State
    const [paginationModel, setPaginationModel] = useState({
        page: 0,
        pageSize: 10,
    });

    const [searchQuery, setSearchQuery] = useState("");
    const [selectedBrand, setSelectedBrand] = useState("ALL");
    const [selectedCategory, setSelectedCategory] = useState("ALL");
    const [selectedStatus, setSelectedStatus] = useState("ALL");
    const [sortBy, setSortBy] = useState("DEFAULT");
    const [isRefreshing, setIsRefreshing] = useState(false);

    const [openModal, setOpenModal] = useState(false);
    const [modalMode, setModalMode] = useState("add");
    const [selectedItem, setSelectedItem] = useState(null);

    const [previewItem, setPreviewItem] = useState(null);
    const [itemToDelete, setItemToDelete] = useState(null);

    // 3. Filtered & Sorted items calculation
    const filteredItems = useMemo(() => {
        let result = [...items];

        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase().trim();
            result = result.filter(
                (item) =>
                    item.name?.toLowerCase().includes(query) ||
                    item.description?.toLowerCase().includes(query) ||
                    item.cinemaBrand?.name?.toLowerCase().includes(query)
            );
        }

        if (selectedBrand !== "ALL") {
            result = result.filter(
                (item) =>
                    item.cinemaBrand?.id === selectedBrand ||
                    item.brandId === selectedBrand
            );
        }

        if (selectedCategory !== "ALL") {
            result = result.filter((item) => item.category === selectedCategory);
        }

        if (selectedStatus !== "ALL") {
            const isAvail = selectedStatus === "AVAILABLE";
            result = result.filter((item) => item.available === isAvail);
        }

        switch (sortBy) {
            case "NAME_ASC":
                result.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
                break;
            case "NAME_DESC":
                result.sort((a, b) => (b.name || "").localeCompare(a.name || ""));
                break;
            case "PRICE_ASC":
                result.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
                break;
            case "PRICE_DESC":
                result.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
                break;
            default:
                break;
        }

        return result;
    }, [items, searchQuery, selectedBrand, selectedCategory, selectedStatus, sortBy]);

    // 4. KPI Calculations
    const stats = useMemo(() => {
        const total = items.length;
        const combos = items.filter((i) => i.category === "COMBO").length;
        const available = items.filter((i) => i.available === true).length;
        const unavailable = items.filter((i) => i.available === false).length;

        return [
            {
                title: "Tổng thực đơn F&B",
                value: `${total} Món`,
                subtitle: "Combo, bắp rang & đồ uống",
                icon: <FastfoodOutlinedIcon sx={{ fontSize: 24, color: "white" }} />,
                bigIcon: <FastfoodOutlinedIcon sx={{ fontSize: 80, color: "white" }} />,
                bgColor: "#1976d2",
            },
            {
                title: "Gói combo ưu đãi",
                value: `${combos} Gói`,
                subtitle: "Combo đôi & nhóm tiết kiệm",
                icon: <LocalActivityOutlinedIcon sx={{ fontSize: 24, color: "white" }} />,
                bigIcon: <LocalActivityOutlinedIcon sx={{ fontSize: 80, color: "white" }} />,
                bgColor: "#f57c00",
            },
            {
                title: "Đang mở bán",
                value: `${available} Món`,
                subtitle: "Sẵn sàng phục vụ tại quầy",
                icon: <CheckCircleOutlineOutlinedIcon sx={{ fontSize: 24, color: "white" }} />,
                bigIcon: <CheckCircleOutlineOutlinedIcon sx={{ fontSize: 80, color: "white" }} />,
                bgColor: "#2e7d32",
            },
            {
                title: "Tạm ngưng phục vụ",
                value: `${unavailable} Món`,
                subtitle: "Đang hết hàng hoặc tạm ẩn",
                icon: <HighlightOffOutlinedIcon sx={{ fontSize: 24, color: "white" }} />,
                bigIcon: <HighlightOffOutlinedIcon sx={{ fontSize: 80, color: "white" }} />,
                bgColor: "black",
            },
        ];
    }, [items]);

    // 5. Handlers
    const handleRefresh = () => {
        setIsRefreshing(true);
        refetchItems();
        dispatch(openSnackbar({ message: "Đang đồng bộ thực đơn bắp nước...", type: "info" }));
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

    const handleDeleteConfirm = async () => {
        if (!itemToDelete) return;
        try {
            await deleteFnB(itemToDelete.id).unwrap();
            dispatch(openSnackbar({ message: "Xóa sản phẩm F&B thành công!", type: "success" }));
            setItemToDelete(null);
            refetchItems?.();
        } catch (err) {
            const msg = err?.data?.message || err?.message || "Không thể xóa sản phẩm F&B!";
            dispatch(openSnackbar({ message: msg, type: "error" }));
        }
    };

    const handleResetFilters = () => {
        setSearchQuery("");
        setSelectedBrand("ALL");
        setSelectedCategory("ALL");
        setSelectedStatus("ALL");
        setSortBy("DEFAULT");
    };

    const hasActiveFilters =
        Boolean(searchQuery.trim()) ||
        selectedBrand !== "ALL" ||
        selectedCategory !== "ALL" ||
        selectedStatus !== "ALL" ||
        sortBy !== "DEFAULT";

    // 6. DataGrid Columns Definition
    const columns = [
        {
            field: "name",
            headerName: "Sản phẩm / Món ăn",
            flex: 2,
            minWidth: 260,
            renderCell: (params) => {
                const row = params.row;
                return (
                    <div
                        className="flex items-center gap-3 h-full cursor-pointer"
                        onClick={() => setPreviewItem(row)}
                    >
                        <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-[#f5f7fb] border border-[#e8eaec] shrink-0 group">
                            <img
                                src={row.imageUrl}
                                alt={row.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                onError={(e) => {
                                    e.currentTarget.src =
                                        "https://images.unsplash.com/photo-1572177812156-58036aae439c?w=200";
                                }}
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                <VisibilityOutlinedIcon sx={{ fontSize: 16 }} />
                            </div>
                        </div>

                        <div className="flex flex-col min-w-0 justify-center">
                            <span className="text-xs font-semibold text-[#131416] hover:text-[#1d5fbf] transition-colors truncate leading-snug">
                                {row.name}
                            </span>
                        </div>
                    </div>
                );
            },
        },
        {
            field: "cinemaBrand",
            headerName: "Chuỗi cụm rạp",
            width: 190,
            sortable: false,
            renderCell: (params) => {
                const brand = params.row.cinemaBrand;
                if (!brand) return <span className="text-xs text-[#787a7d] italic">Áp dụng chung</span>;
                return (
                    <div className="flex items-center gap-2 h-full">
                        <div className="w-7 h-7 rounded-md overflow-hidden bg-[#f5f7fb] border border-[#e8eaec] shrink-0 flex items-center justify-center">
                            {brand.logoUrl ? (
                                <img
                                    src={brand.logoUrl}
                                    alt={brand.name}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                        e.currentTarget.src =
                                            "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=100";
                                    }}
                                />
                            ) : (
                                <StorefrontOutlinedIcon sx={{ fontSize: 15 }} className="text-[#5d5f60]" />
                            )}
                        </div>
                        <span className="text-xs font-medium text-[#131416] truncate max-w-[130px]">
                            {brand.name}
                        </span>
                    </div>
                );
            },
        },
        {
            field: "category",
            headerName: "Phân loại",
            width: 155,
            renderCell: (params) => {
                const catCfg = FNB_CATEGORY.find((c) => c.value === params.value) || {
                    label: params.value || "Khác",
                    badgeBg: "bg-[#f5f7fb]",
                    badgeText: "text-[#5d5f60]",
                    badgeBorder: "border-[#e8eaec]",
                };
                return (
                    <div className="flex items-center h-full">
                        <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${catCfg.badgeBg} ${catCfg.badgeText} ${catCfg.badgeBorder}`}
                        >
                            <FastfoodOutlinedIcon sx={{ fontSize: 13 }} />
                            <span>{catCfg.label}</span>
                        </span>
                    </div>
                );
            },
        },
        {
            field: "price",
            headerName: "Đơn giá",
            width: 140,
            headerAlign: "right",
            align: "right",
            renderCell: (params) => {
                const price = Number(params.value) || 0;
                return (
                    <div className="flex items-center justify-end h-full w-full">
                        <span className="text-xs font-semibold text-[#131416] tabular-nums">
                            {price.toLocaleString("vi-VN")} ₫
                        </span>
                    </div>
                );
            },
        },
        {
            field: "available",
            headerName: "Trạng thái",
            width: 150,
            renderCell: (params) => {
                const isAvail = Boolean(params.value);
                const availCfg = FNB_AVAILABLE.find((a) => a.value === isAvail) || FNB_AVAILABLE[0];
                return (
                    <div className="flex items-center h-full">
                        <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${availCfg.badgeBg} ${availCfg.badgeText} ${availCfg.badgeBorder}`}
                        >
                            <span className={`w-1.5 h-1.5 rounded-full ${availCfg.dotColor}`} />
                            <span>{availCfg.label}</span>
                        </span>
                    </div>
                );
            },
        },
        {
            field: "actions",
            headerName: "Thao tác",
            width: 150,
            sortable: false,
            filterable: false,
            disableColumnMenu: true,
            headerAlign: "right",
            align: "right",
            renderCell: (params) => {
                const row = params.row;
                return (
                    <div className="flex items-center justify-end gap-1.5 h-full w-full">
                        <Tooltip title="Xem chi tiết món" arrow>
                            <button
                                type="button"
                                onClick={() => setPreviewItem(row)}
                                className="w-8 h-8 rounded-lg border border-[#e8eaec] bg-white hover:bg-[#f5f7fb] text-[#5d5f60] hover:text-[#131416] flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <VisibilityOutlinedIcon sx={{ fontSize: 16 }} />
                            </button>
                        </Tooltip>

                        <Tooltip title="Chỉnh sửa sản phẩm" arrow>
                            <button
                                type="button"
                                onClick={() => handleEditClick(row)}
                                className="w-8 h-8 rounded-lg border border-[#1d5fbf]/25 bg-[#eef4fc] hover:bg-[#e1ecfa] text-[#1d5fbf] flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <EditOutlinedIcon sx={{ fontSize: 16 }} />
                            </button>
                        </Tooltip>

                        <Tooltip title="Xóa món ăn" arrow>
                            <button
                                type="button"
                                onClick={() => setItemToDelete(row)}
                                className="w-8 h-8 rounded-lg border border-[#c4242a]/25 bg-[#ffedea] hover:bg-[#ffdcd6] text-[#c4242a] flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <DeleteOutlineOutlinedIcon sx={{ fontSize: 16 }} />
                            </button>
                        </Tooltip>
                    </div>
                );
            },
        },
    ];

    return (
        <div className="space-y-5">
            {/* Modal Edit/Add */}
            <FnBModal
                open={openModal}
                onClose={() => setOpenModal(false)}
                mode={modalMode}
                itemData={selectedItem}
            />

            {/* 1. PAGE HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#f0f1f2]">
                <div>
                    <h2 className="text-[20px] font-bold text-[#131416] tracking-tight flex items-center gap-2">
                        <FastfoodOutlinedIcon className="text-[#1d5fbf]" sx={{ fontSize: 22 }} />
                        <span>Quản lý bắp nước F&amp;B</span>
                    </h2>
                    <p className="text-xs text-[#5d5f60] mt-0.5">
                        Thiết lập combo bắp nước, kiểm soát đơn giá niêm yết và trạng thái phục vụ trên toàn bộ hệ thống chuỗi rạp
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
                        <span>Thêm món / combo mới</span>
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
                        loading={isItemsLoading}
                    />
                ))}
            </div>

            {/* 3. FILTER & SEARCH TOOLBAR */}
            <FilterToolbar>
                <FilterToolbarHeader>
                    <FilterTabs
                        tabs={[
                            { value: "ALL", label: "Tất cả", count: items.length },
                            ...FNB_CATEGORY.map((cat) => ({
                                value: cat.value,
                                label: cat.label,
                                count: items.filter((i) => i.category === cat.value).length,
                            })),
                        ]}
                        activeTab={selectedCategory}
                        onChange={setSelectedCategory}
                    />

                    <div className="flex items-center gap-2.5 shrink-0 self-end md:self-auto">
                        <ResetFilterButton
                            hasActiveFilters={hasActiveFilters}
                            onClick={handleResetFilters}
                        />
                        <ResultCountBadge count={filteredItems.length} unit="món" />
                    </div>
                </FilterToolbarHeader>

                <FilterToolbarControls>
                    <SearchInput
                        value={searchQuery}
                        onChange={setSearchQuery}
                        placeholder="Tìm theo tên món, mô tả, chuỗi rạp..."
                        className="relative flex-1 min-w-[240px] w-full"
                    />

                    <div className="w-full sm:w-auto flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
                        <FilterSelect
                            icon={<StorefrontOutlinedIcon sx={{ fontSize: 16 }} />}
                            value={selectedBrand}
                            onChange={setSelectedBrand}
                            ariaLabel="Chuỗi rạp"
                            className="relative min-w-[170px] flex-1 sm:flex-none"
                        >
                            <option value="ALL">Tất cả chuỗi rạp</option>
                            {brands.map((b) => (
                                <option key={b.id} value={b.id}>
                                    {b.name}
                                </option>
                            ))}
                        </FilterSelect>

                        <FilterSelect
                            icon={<CheckCircleOutlineOutlinedIcon sx={{ fontSize: 16 }} />}
                            value={selectedStatus}
                            onChange={setSelectedStatus}
                            ariaLabel="Trạng thái món"
                            className="relative min-w-[150px] flex-1 sm:flex-none"
                        >
                            <option value="ALL">Tất cả trạng thái</option>
                            <option value="AVAILABLE">Đang mở bán</option>
                            <option value="UNAVAILABLE">Tạm ngưng</option>
                        </FilterSelect>

                        <FilterSelect
                            icon={<FilterListOutlinedIcon sx={{ fontSize: 16 }} />}
                            value={sortBy}
                            onChange={setSortBy}
                            ariaLabel="Sắp xếp danh sách"
                            className="relative min-w-[170px] flex-1 sm:flex-none"
                        >
                            <option value="DEFAULT">Sắp xếp: Mặc định</option>
                            <option value="NAME_ASC">Tên món (A → Z)</option>
                            <option value="NAME_DESC">Tên món (Z → A)</option>
                            <option value="PRICE_DESC">Giá (Cao → Thấp)</option>
                            <option value="PRICE_ASC">Giá (Thấp → Cao)</option>
                        </FilterSelect>
                    </div>
                </FilterToolbarControls>
            </FilterToolbar>

            {/* 4. DATAGRID TABLE */}
            <Box
                sx={{
                    width: "100%",
                    "& .MuiDataGrid-root": {
                        border: "1px solid #e8eaec",
                        borderRadius: "12px",
                        backgroundColor: "#ffffff",
                        overflow: "hidden",
                    },
                    "& .MuiDataGrid-columnHeaders": {
                        backgroundColor: "#f9fbfc",
                        borderBottom: "1px solid #e8eaec",
                        fontSize: "12px",
                        fontWeight: 600,
                        color: "#5d5f60",
                    },
                    "& .MuiDataGrid-cell": {
                        borderBottom: "1px solid #f0f1f2",
                        fontSize: "12px",
                    },
                    "& .MuiDataGrid-row:hover": {
                        backgroundColor: "#f9fbfc",
                    },
                    "& .MuiDataGrid-footerContainer": {
                        borderTop: "1px solid #e8eaec",
                        backgroundColor: "#ffffff",
                    },
                }}
            >
                {isItemsLoading ? (
                    <TableSkeleton paginationModel={paginationModel} />
                ) : (
                    <DataGrid
                        rows={filteredItems}
                        columns={columns}
                        rowHeight={66}
                        paginationModel={paginationModel}
                        onPaginationModelChange={setPaginationModel}
                        pageSizeOptions={[5, 10, 20]}
                        disableRowSelectionOnClick
                        autoHeight
                    />
                )}
            </Box>

            {/* 5. QUICK PREVIEW MODAL */}
            <Dialog
                open={Boolean(previewItem)}
                onClose={() => setPreviewItem(null)}
                maxWidth="md"
                fullWidth
                slotProps={{
                    paper: {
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
                    },
                }}
            >
                {previewItem && (
                    <div className="flex flex-col flex-1 overflow-hidden">
                        {/* Modal Header */}
                        <div className="px-6 py-4 border-b border-[#f0f1f2] flex items-center justify-between bg-white shrink-0">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-lg bg-[#f4f6f8] text-[#1d5fbf] flex items-center justify-center shrink-0">
                                    <FastfoodOutlinedIcon sx={{ fontSize: 20 }} />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <h2 className="text-base font-semibold text-[#131416] tracking-tight truncate">
                                            Chi tiết thực đơn F&amp;B
                                        </h2>
                                        <span
                                            className={`text-[11px] font-medium px-2 py-0.5 rounded shrink-0 ${
                                                previewItem.available
                                                    ? "bg-[#dcfae5] text-[#04250e]"
                                                    : "bg-[#ffedea] text-[#831c1e]"
                                            }`}
                                        >
                                            {previewItem.available ? "Đang mở bán" : "Tạm ngưng"}
                                        </span>
                                    </div>
                                    <p className="text-xs text-[#5d5f60] mt-0.5 truncate">
                                        Hồ sơ chi tiết sản phẩm, đơn giá niêm yết và chuỗi rạp phục vụ
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setPreviewItem(null)}
                                className="w-8 h-8 rounded-md hover:bg-[#ebedee] text-[#5d5f60] hover:text-[#131416] flex items-center justify-center transition-colors cursor-pointer"
                                title="Đóng cửa sổ"
                            >
                                <CloseOutlinedIcon sx={{ fontSize: 18 }} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="px-6 py-5 space-y-5 overflow-y-auto flex-1 bg-white">
                            <div className="relative w-full h-64 rounded-lg overflow-hidden bg-[#f4f6f8] border border-[#e8eaec] group">
                                <img
                                    src={previewItem.imageUrl}
                                    alt={previewItem.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    onError={(e) => {
                                        e.currentTarget.src =
                                            "https://images.unsplash.com/photo-1572177812156-58036aae439c?w=600";
                                    }}
                                />

                                <div className="absolute top-3 left-3 px-3 py-1 rounded-md bg-white border border-[#e8eaec] text-xs font-semibold text-[#131416] flex items-center gap-1.5">
                                    <StorefrontOutlinedIcon sx={{ fontSize: 15 }} className="text-[#1d5fbf]" />
                                    <span>{previewItem.cinemaBrand?.name || "Áp dụng chung toàn hệ thống"}</span>
                                </div>

                                <div className="absolute bottom-3 right-3 px-3 py-1 rounded-md bg-[#1d5fbf] text-white font-semibold text-sm tabular-nums">
                                    {Number(previewItem.price || 0).toLocaleString("vi-VN")} ₫
                                </div>

                                {!previewItem.available && (
                                    <div className="absolute inset-0 bg-[#131416]/65 flex items-center justify-center">
                                        <span className="px-4 py-1.5 rounded-md bg-[#c4242a] text-white font-semibold text-xs">
                                            Tạm ngưng phục vụ
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div className="p-5 rounded-lg bg-white border border-[#e8eaec] space-y-4">
                                <h3 className="text-base font-semibold text-[#131416] tracking-tight">
                                    {previewItem.name}
                                </h3>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div className="p-3.5 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1">
                                        <span className="text-[11px] text-[#5d5f60] font-medium block">
                                            Phân loại
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                            {(() => {
                                                const catCfg =
                                                    FNB_CATEGORY.find((c) => c.value === previewItem.category) ||
                                                    FNB_CATEGORY[0];
                                                return (
                                                    <span
                                                        className={`inline-flex items-center gap-1 text-xs font-semibold ${catCfg.badgeText}`}
                                                    >
                                                        <FastfoodOutlinedIcon sx={{ fontSize: 14 }} />
                                                        <span>{catCfg.label}</span>
                                                    </span>
                                                );
                                            })()}
                                        </div>
                                    </div>

                                    <div className="p-3.5 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1">
                                        <span className="text-[11px] text-[#5d5f60] font-medium block">
                                            Đơn giá niêm yết
                                        </span>
                                        <span className="text-xs font-semibold text-[#1d5fbf] block tabular-nums">
                                            {Number(previewItem.price || 0).toLocaleString("vi-VN")} ₫
                                        </span>
                                    </div>

                                    <div className="p-3.5 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1">
                                        <span className="text-[11px] text-[#5d5f60] font-medium block">
                                            Trạng thái
                                        </span>
                                        <span
                                            className={`text-xs font-semibold flex items-center gap-1.5 ${
                                                previewItem.available ? "text-[#1e7b4f]" : "text-[#c4242a]"
                                            }`}
                                        >
                                            <span
                                                className={`w-2 h-2 rounded-full ${
                                                    previewItem.available ? "bg-[#1e7b4f]" : "bg-[#c4242a]"
                                                }`}
                                            />
                                            <span>{previewItem.available ? "Đang mở bán" : "Tạm ngưng"}</span>
                                        </span>
                                    </div>
                                </div>

                                <div className="p-4 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] space-y-1.5">
                                    <div className="flex items-center gap-1.5 text-[#131416]">
                                        <DescriptionOutlinedIcon sx={{ fontSize: 16 }} className="text-[#1d5fbf]" />
                                        <span className="text-xs font-semibold">
                                            Mô tả &amp; Thành phần thực đơn
                                        </span>
                                    </div>
                                    <p className="text-xs text-[#5d5f60] leading-relaxed">
                                        {previewItem.description || "Không có mô tả chi tiết cho sản phẩm này."}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="px-6 py-3.5 border-t border-[#f0f1f2] bg-[#f4f6f8]/60 flex items-center justify-between shrink-0">
                            <span className="text-xs text-[#5d5f60]">
                                Mã sản phẩm: <code>{previewItem.id}</code>
                            </span>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setPreviewItem(null)}
                                    className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white text-[#131416] hover:bg-[#f4f6f8] text-xs font-medium transition-colors cursor-pointer"
                                >
                                    Đóng
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const it = previewItem;
                                        setPreviewItem(null);
                                        handleEditClick(it);
                                    }}
                                    className="h-8 px-4 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                    <EditOutlinedIcon sx={{ fontSize: 15 }} />
                                    <span>Chỉnh sửa món này</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </Dialog>

            {/* 6. DELETE CONFIRMATION MODAL */}
            <Dialog
                open={Boolean(itemToDelete)}
                onClose={() => setItemToDelete(null)}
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
                {itemToDelete && (
                    <div className="p-6 space-y-4">
                        <div className="w-10 h-10 rounded-lg bg-[#ffedea] text-[#c4242a] flex items-center justify-center mx-auto">
                            <WarningAmberOutlinedIcon sx={{ fontSize: 22 }} />
                        </div>

                        <div className="text-center space-y-1">
                            <h3 className="text-base font-semibold text-[#131416]">
                                Xác nhận xóa sản phẩm?
                            </h3>
                            <p className="text-xs text-[#5d5f60] leading-relaxed">
                                Bạn có chắc chắn muốn xóa món{" "}
                                <span className="font-semibold text-[#131416]">
                                    &ldquo;{itemToDelete.name}&rdquo;
                                </span>{" "}
                                khỏi danh mục? Thao tác này không thể hoàn tác.
                            </p>
                        </div>

                        <div className="flex items-center justify-center gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setItemToDelete(null)}
                                className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white text-[#131416] hover:bg-[#f4f6f8] text-xs font-medium transition-colors cursor-pointer"
                            >
                                Hủy bỏ
                            </button>
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={handleDeleteConfirm}
                                className="h-8 px-4 rounded-md bg-[#c4242a] hover:bg-[#831c1e] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                            >
                                {isDeleting ? "Đang xóa..." : "Xác nhận xóa"}
                            </button>
                        </div>
                    </div>
                )}
            </Dialog>
        </div>
    );
}
