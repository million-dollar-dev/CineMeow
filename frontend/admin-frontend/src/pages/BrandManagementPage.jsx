import React, { useEffect, useState, useMemo } from "react";
import { DataGrid } from "@mui/x-data-grid";
import {
    Box,
    Button,
    Dialog,
    Tooltip,
    CircularProgress,
} from "@mui/material";
import { useDispatch } from "react-redux";

// Material Icons
import BrandingWatermarkOutlinedIcon from "@mui/icons-material/BrandingWatermarkOutlined";
import PeopleOutlineOutlinedIcon from "@mui/icons-material/PeopleOutlineOutlined";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import FilterListOutlinedIcon from "@mui/icons-material/FilterListOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import VerifiedIcon from "@mui/icons-material/Verified";

// Components, Services & Mock
import StatCard from "../components/OverviewStats/StatCard.jsx";
import BrandModal from "../components/CinemaManagement/BrandModal.jsx";
import {
    FilterToolbar,
    ResetFilterButton,
    ResultCountBadge,
    SearchInput,
    FilterSelect,
} from "../components/common/FilterToolbar/index.js";
import {
    useGetAllBrandsQuery,
    useDeleteBrandMutation,
} from "../services/brandService.js";
import { openSnackbar } from "../redux/slices/snackbarSlice.js";
import { MOCK_ADMIN_BRANDS } from "../mock/mockBrands.js";

export default function BrandManagementPage() {
    const dispatch = useDispatch();

    // 1. Data queries & mutations
    const {
        data: brandResponse,
        isLoading,
        isError,
        error,
        refetch,
    } = useGetAllBrandsQuery();

    const [deleteBrand, { isLoading: isDeleting }] = useDeleteBrandMutation();

    // 2. Data fallback & dataset merge
    const brands = useMemo(() => {
        const apiBrands = brandResponse?.data;
        if (apiBrands && apiBrands.length > 0) return apiBrands;
        return MOCK_ADMIN_BRANDS;
    }, [brandResponse]);

    // 3. Modals & Dialogs state
    const [openModal, setOpenModal] = useState(false);
    const [modalMode, setModalMode] = useState("add");
    const [selectedBrand, setSelectedBrand] = useState(null);

    // Quick Preview Dialog state
    const [previewBrand, setPreviewBrand] = useState(null);

    // Safe Delete Dialog state
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
    const [brandToDelete, setBrandToDelete] = useState(null);

    // 4. Filter & Search states
    const [searchQuery, setSearchQuery] = useState("");
    const [sortBy, setSortBy] = useState("DEFAULT");
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Table pagination state
    const [paginationModel, setPaginationModel] = useState({
        page: 0,
        pageSize: 10,
    });

    // 5. Statistics Calculation
    const totalBrands = brands.length;
    const totalEmployees = useMemo(
        () => brands.reduce((acc, curr) => acc + (Number(curr.employeeCount) || 0), 0),
        [brands]
    );
    const topBrand = useMemo(() => {
        if (!brands.length) return null;
        return [...brands].sort((a, b) => (Number(b.employeeCount) || 0) - (Number(a.employeeCount) || 0))[0];
    }, [brands]);
    const avgEmployees = totalBrands > 0 ? Math.round(totalEmployees / totalBrands) : 0;

    // Stat Cards Configuration
    const stats = useMemo(
        () => [
            {
                title: "Tổng thương hiệu",
                value: totalBrands,
                subtitle: "Chuỗi rạp đối tác đang vận hành",
                icon: <BrandingWatermarkOutlinedIcon fontSize="medium" />,
                bigIcon: <BrandingWatermarkOutlinedIcon fontSize="inherit" />,
                bgColor: "#1976d2", // Indigo / Violet
            },
            {
                title: "Tổng nhân sự toàn hệ thống",
                value: totalEmployees.toLocaleString("vi-VN"),
                subtitle: "Lực lượng vận hành & phục vụ khách",
                icon: <PeopleOutlineOutlinedIcon fontSize="medium" />,
                bigIcon: <PeopleOutlineOutlinedIcon fontSize="inherit" />,
                bgColor: "#2e7d32", // Emerald
            },
            {
                title: "Quy mô dẫn đầu",
                value: topBrand ? `${Number(topBrand.employeeCount || 0).toLocaleString("vi-VN")}` : "0",
                subtitle: topBrand ? `${topBrand.name}` : "Chưa có dữ liệu",
                icon: <WorkspacePremiumOutlinedIcon fontSize="medium" />,
                bigIcon: <WorkspacePremiumOutlinedIcon fontSize="inherit" />,
                bgColor: "#f57c00", // Amber
            },
            {
                title: "Trung bình / Chuỗi",
                value: avgEmployees.toLocaleString("vi-VN"),
                subtitle: "Mức nhân sự bình quân mỗi thương hiệu",
                icon: <StorefrontOutlinedIcon fontSize="medium" />,
                bigIcon: <StorefrontOutlinedIcon fontSize="inherit" />,
                bgColor: "#e11d48", // Rose
            },
        ],
        [totalBrands, totalEmployees, topBrand, avgEmployees]
    );

    // 6. Filter & Sort Logic
    const filteredBrands = useMemo(() => {
        let list = brands.filter((b) => {
            if (!searchQuery.trim()) return true;
            const q = searchQuery.toLowerCase().trim();
            const matchName = b.name?.toLowerCase().includes(q);
            const matchDesc = b.description?.toLowerCase().includes(q);
            return matchName || matchDesc;
        });

        if (sortBy === "NAME_ASC") {
            list = [...list].sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        } else if (sortBy === "EMP_DESC") {
            list = [...list].sort((a, b) => (Number(b.employeeCount) || 0) - (Number(a.employeeCount) || 0));
        } else if (sortBy === "EMP_ASC") {
            list = [...list].sort((a, b) => (Number(a.employeeCount) || 0) - (Number(b.employeeCount) || 0));
        }

        return list;
    }, [brands, searchQuery, sortBy]);

    // Handle Toast for API errors
    useEffect(() => {
        if (isError) {
            dispatch(
                openSnackbar({
                    message: error?.data?.message || error?.error || "Không thể kết nối đến máy chủ lấy danh sách thương hiệu.",
                    type: "error",
                })
            );
        }
    }, [isError, error, dispatch]);

    // Handlers
    const handleRefresh = () => {
        setIsRefreshing(true);
        refetch();
        dispatch(openSnackbar({ message: "Đang đồng bộ dữ liệu thương hiệu rạp...", type: "info" }));
        setTimeout(() => setIsRefreshing(false), 600);
    };

    const handleAddClick = () => {
        setModalMode("add");
        setSelectedBrand(null);
        setOpenModal(true);
    };

    const handleEditClick = (brand) => {
        setModalMode("edit");
        setSelectedBrand(brand);
        setOpenModal(true);
    };

    const handleOpenDeleteConfirm = (brand) => {
        setBrandToDelete(brand);
        setOpenDeleteDialog(true);
    };

    const handleConfirmDelete = async () => {
        if (!brandToDelete) return;
        try {
            await deleteBrand(brandToDelete.id).unwrap();
            dispatch(openSnackbar({ message: `Đã xóa thương hiệu "${brandToDelete.name}" thành công!`, type: "success" }));
            setOpenDeleteDialog(false);
            setBrandToDelete(null);
        } catch (err) {
            dispatch(
                openSnackbar({
                    message: err?.data?.message || "Không thể xóa thương hiệu. Có thể rạp chiếu đang liên kết.",
                    type: "error",
                })
            );
        }
    };

    const handleResetFilters = () => {
        setSearchQuery("");
        setSortBy("DEFAULT");
    };

    // 7. DataGrid Columns Definition
    const columns = [
        {
            field: "brandInfo",
            headerName: "Thương hiệu & Biểu trưng",
            flex: 1.4,
            minWidth: 280,
            sortable: false,
            renderCell: (params) => {
                const row = params.row;
                return (
                    <div className="flex items-center gap-3.5 py-2 w-full min-w-0">
                        <div
                            onClick={() => setPreviewBrand(row)}
                            className="relative w-12 h-12 rounded-lg overflow-hidden bg-white border border-[#e8eaec] shrink-0 group/img cursor-pointer flex items-center justify-center p-1"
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
                            <div className="absolute inset-0 bg-[#131416]/35 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white">
                                <VisibilityOutlinedIcon sx={{ fontSize: 17 }} />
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
                                <VerifiedIcon sx={{ fontSize: 14 }} className="text-[#1d5fbf] shrink-0" />
                            </div>

                            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                                <code
                                    className="inline-flex items-center justify-center text-[11px] font-medium px-1.5 rounded bg-[#eef4fc] text-[#1d5fbf] shrink-0 select-none"
                                    style={{ height: "20px", lineHeight: "1" }}
                                >
                                    #{String(row.id).slice(-4)}
                                </code>
                                <span
                                    className="inline-flex items-center gap-1 text-[11px] font-medium px-2 rounded bg-[#f4f6f8] text-[#5d5f60] border border-[#e8eaec] shrink-0 select-none"
                                    style={{ height: "20px", lineHeight: "1" }}
                                >
                                    <StorefrontOutlinedIcon sx={{ fontSize: 11 }} className="text-[#5d5f60]" />
                                    <span>Chuỗi rạp đối tác</span>
                                </span>
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            field: "backgroundUrl",
            headerName: "Ảnh bìa nhận diện",
            width: 170,
            sortable: false,
            renderCell: (params) => {
                const row = params.row;
                return (
                    <div
                        onClick={() => setPreviewBrand(row)}
                        className="relative w-32 h-16 rounded-md overflow-hidden bg-[#131416] border border-[#e8eaec] group cursor-pointer shrink-0"
                    >
                        <img
                            src={row.backgroundUrl}
                            alt={`${row.name} cover`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            onError={(e) => {
                                e.currentTarget.src =
                                    "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800";
                            }}
                        />
                        <div className="absolute inset-0 bg-[#131416]/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                            <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />
                        </div>
                    </div>
                );
            },
        },
        {
            field: "employeeCount",
            headerName: "Quy mô nhân sự",
            width: 180,
            align: "right",
            headerAlign: "right",
            sortable: true,
            renderCell: (params) => {
                const count = Number(params.value) || 0;
                return (
                    <div className="flex flex-col items-end justify-center gap-0.5 py-1 tabular-nums">
                        <div className="inline-flex items-center gap-1.5 text-[#131416] font-semibold text-xs">
                            <PeopleOutlineOutlinedIcon sx={{ fontSize: 15 }} className="text-[#1d5fbf]" />
                            <span>{count.toLocaleString("vi-VN")} nhân sự</span>
                        </div>
                        <span className="text-[11px] text-[#5d5f60]">
                            Vận hành & Dịch vụ
                        </span>
                    </div>
                );
            },
        },
        {
            field: "description",
            headerName: "Mô tả & Tầm nhìn",
            flex: 1.8,
            minWidth: 320,
            sortable: false,
            renderCell: (params) => {
                const text = params.value || "Chưa có mô tả tóm tắt.";
                return (
                    <Tooltip title={text} arrow disableInteractive>
                        <div className="py-2 pr-3 cursor-help">
                            <p className="text-xs text-[#5d5f60] leading-relaxed line-clamp-2">
                                {text}
                            </p>
                        </div>
                    </Tooltip>
                );
            },
        },
        {
            field: "actions",
            headerName: "Thao tác",
            width: 170,
            sortable: false,
            filterable: false,
            disableColumnMenu: true,
            renderCell: (params) => {
                const row = params.row;
                return (
                    <div className="flex items-center gap-1">
                        <Tooltip title="Xem chi tiết thương hiệu" arrow>
                            <button
                                type="button"
                                onClick={() => setPreviewBrand(row)}
                                className="w-8 h-8 rounded-md text-[#5d5f60] hover:text-[#131416] hover:bg-[#ebedee] flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <VisibilityOutlinedIcon sx={{ fontSize: 17 }} />
                            </button>
                        </Tooltip>

                        <Tooltip title="Hiệu chỉnh thông tin" arrow>
                            <button
                                type="button"
                                onClick={() => handleEditClick(row)}
                                className="w-8 h-8 rounded-md text-[#5d5f60] hover:text-[#1d5fbf] hover:bg-[#eef4fc] flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <EditOutlinedIcon sx={{ fontSize: 17 }} />
                            </button>
                        </Tooltip>

                        <Tooltip title="Xóa thương hiệu" arrow>
                            <button
                                type="button"
                                onClick={() => handleOpenDeleteConfirm(row)}
                                className="w-8 h-8 rounded-md text-[#5d5f60] hover:text-[#c4242a] hover:bg-[#ffedea] flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <DeleteOutlineOutlinedIcon sx={{ fontSize: 17 }} />
                            </button>
                        </Tooltip>
                    </div>
                );
            },
        },
    ];

    return (
        <div className="py-6 space-y-5">
            {/* 1. PAGE HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-[22px] font-semibold text-[#131416] tracking-tight">
                        Thương hiệu rạp
                    </h2>
                    <p className="text-xs text-[#5d5f60] mt-1">
                        Hệ thống nhận diện thương hiệu đối tác và phân bổ nhân sự vận hành
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        variant="outlined"
                        onClick={handleRefresh}
                        startIcon={<RefreshOutlinedIcon sx={{ fontSize: 16 }} className={isRefreshing ? "animate-spin" : ""} />}
                        sx={{
                            height: "32px",
                            textTransform: "none",
                            fontWeight: 500,
                            fontSize: "12px",
                            borderRadius: "6px",
                            borderColor: "#e8eaec",
                            color: "#131416",
                            bgcolor: "#ffffff",
                            "&:hover": { borderColor: "#cdced1", backgroundColor: "#f4f6f8" },
                        }}
                    >
                        Làm mới
                    </Button>

                    <Button
                        variant="contained"
                        onClick={handleAddClick}
                        startIcon={<AddOutlinedIcon sx={{ fontSize: 16 }} />}
                        sx={{
                            height: "32px",
                            textTransform: "none",
                            fontWeight: 600,
                            fontSize: "12px",
                            borderRadius: "6px",
                            backgroundColor: "#1d5fbf",
                            "&:hover": { backgroundColor: "#174ca0" },
                        }}
                    >
                        Thêm thương hiệu mới
                    </Button>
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
            <FilterToolbar className="flex flex-col md:flex-row items-center justify-between gap-3 space-y-0">
                <SearchInput
                    value={searchQuery}
                    onChange={setSearchQuery}
                    placeholder="Tìm theo tên thương hiệu, mô tả..."
                    className="relative flex-1 min-w-[240px] max-w-md w-full"
                />

                <div className="w-full md:w-auto flex items-center justify-between md:justify-end gap-2.5 flex-wrap">
                    <FilterSelect
                        icon={<FilterListOutlinedIcon sx={{ fontSize: 16 }} />}
                        value={sortBy}
                        onChange={setSortBy}
                        ariaLabel="Sắp xếp thương hiệu"
                        className="relative min-w-[200px]"
                    >
                        <option value="DEFAULT">Sắp xếp: Mặc định</option>
                        <option value="NAME_ASC">Tên thương hiệu (A → Z)</option>
                        <option value="EMP_DESC">Nhân sự (Nhiều → Ít)</option>
                        <option value="EMP_ASC">Nhân sự (Ít → Nhiều)</option>
                    </FilterSelect>

                    <ResetFilterButton
                        hasActiveFilters={Boolean(searchQuery || sortBy !== "DEFAULT")}
                        onClick={handleResetFilters}
                    />

                    <ResultCountBadge count={filteredBrands.length} unit="thương hiệu" />
                </div>
            </FilterToolbar>

            {/* 4. DATAGRID TABLE */}
            <Box
                sx={{
                    width: "100%",
                    height: 640,
                    backgroundColor: "#ffffff",
                    borderRadius: "8px",
                    border: "1px solid #e8eaec",
                    overflow: "hidden",
                }}
            >
                <DataGrid
                    rows={filteredBrands}
                    columns={columns}
                    loading={isLoading}
                    disableRowSelectionOnClick
                    rowHeight={100}
                    paginationModel={paginationModel}
                    onPaginationModelChange={setPaginationModel}
                    pageSizeOptions={[5, 10, 20]}
                    pagination
                    sx={{
                        border: "none",
                        fontFamily: "inherit",
                        "& .MuiDataGrid-columnHeaders": {
                            backgroundColor: "#f9fbfc",
                            borderBottom: "1px solid #e8eaec",
                            color: "#5d5f60",
                            fontSize: "12px",
                            fontWeight: 500,
                        },
                        "& .MuiDataGrid-row": {
                            borderBottom: "1px solid #f0f1f2",
                            "&:hover": {
                                backgroundColor: "#f4f6f8",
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

            {/* 5. MODAL CREATE / EDIT BRAND */}
            <BrandModal
                open={openModal}
                onClose={() => setOpenModal(false)}
                mode={modalMode}
                brandData={selectedBrand}
            />

            {/* 6. QUICK BRAND PROFILE PREVIEW DIALOG */}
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
                    <div className="relative">
                        {/* Banner Image */}
                        <div className="relative h-40 w-full overflow-hidden bg-[#131416]">
                            <img
                                src={previewBrand.backgroundUrl}
                                alt={previewBrand.name}
                                className="w-full h-full object-cover opacity-55"
                            />
                            <div className="absolute inset-0 bg-[#131416]/45" />

                            <button
                                type="button"
                                onClick={() => setPreviewBrand(null)}
                                className="absolute top-3.5 right-3.5 w-8 h-8 rounded-md bg-black/45 hover:bg-black/65 text-white flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <CloseOutlinedIcon sx={{ fontSize: 18 }} />
                            </button>

                            <div className="absolute top-3.5 left-5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#eef4fc] text-[#1d5fbf] text-xs font-medium">
                                <StorefrontOutlinedIcon sx={{ fontSize: 14 }} />
                                <span>Chuỗi rạp đối tác</span>
                            </div>
                        </div>

                        {/* Brand Details */}
                        <div className="p-6 space-y-4">
                            <div className="flex gap-4 -mt-12 relative z-10 items-end">
                                <div className="w-18 h-18 rounded-xl overflow-hidden bg-white p-2 border border-[#e8eaec] shrink-0 flex items-center justify-center">
                                    <img
                                        src={previewBrand.logoUrl}
                                        alt={previewBrand.name}
                                        className="w-full h-full object-contain"
                                    />
                                </div>
                                <div className="min-w-0 flex-1 pb-0.5 pt-8">
                                    <div className="flex items-center gap-1.5">
                                        <h3 className="text-base font-semibold text-[#131416] leading-tight">
                                            {previewBrand.name}
                                        </h3>
                                        <VerifiedIcon sx={{ fontSize: 15 }} className="text-[#1d5fbf] shrink-0" />
                                    </div>
                                    <div className="flex items-center gap-2 mt-1 tabular-nums">
                                        <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf]">
                                            {Number(previewBrand.employeeCount || 0).toLocaleString("vi-VN")} nhân sự
                                        </span>
                                        <code className="text-xs text-[#5d5f60]">
                                            #{String(previewBrand.id).slice(-4)}
                                        </code>
                                    </div>
                                </div>
                            </div>

                            <div className="border-b border-[#f0f1f2]" />

                            <div>
                                <span className="text-xs font-medium text-[#5d5f60] block mb-1">
                                    Tầm nhìn & Giới thiệu
                                </span>
                                <p className="text-xs text-[#131416] leading-relaxed">
                                    {previewBrand.description || "Chưa có thông tin mô tả chi tiết."}
                                </p>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#f0f1f2]">
                                <button
                                    type="button"
                                    onClick={() => setPreviewBrand(null)}
                                    className="h-8 px-3.5 rounded-md border border-[#e8eaec] text-[#131416] hover:bg-[#f4f6f8] text-xs font-medium transition-colors cursor-pointer"
                                >
                                    Đóng
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const b = previewBrand;
                                        setPreviewBrand(null);
                                        handleEditClick(b);
                                    }}
                                    className="h-8 px-4 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                    <EditOutlinedIcon sx={{ fontSize: 15 }} />
                                    <span>Hiệu chỉnh</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </Dialog>

            {/* 7. SAFE DELETE CONFIRMATION DIALOG */}
            <Dialog
                open={openDeleteDialog}
                onClose={() => setOpenDeleteDialog(false)}
                maxWidth="xs"
                fullWidth
                slotProps={{
                    paper: {
                        elevation: 0,
                        sx: {
                            borderRadius: "12px",
                            border: "1px solid #e8eaec",
                            p: 1,
                        },
                    },
                }}
            >
                <div className="p-4 flex flex-col items-center text-center">
                    <div className="w-11 h-11 rounded-lg bg-[#ffedea] text-[#c4242a] flex items-center justify-center mb-3">
                        <WarningAmberOutlinedIcon sx={{ fontSize: 24 }} />
                    </div>

                    <h3 className="text-base font-semibold text-[#131416] mb-1">
                        Xác nhận xóa thương hiệu?
                    </h3>

                    <p className="text-xs text-[#5d5f60] leading-relaxed mb-4">
                        Bạn có chắc chắn muốn xóa thương hiệu{" "}
                        <strong className="text-[#131416]">"{brandToDelete?.name}"</strong>? Hành động này có thể ảnh hưởng đến các cụm rạp đang trực thuộc thương hiệu này.
                    </p>

                    <div className="flex items-center gap-2 w-full">
                        <button
                            type="button"
                            onClick={() => setOpenDeleteDialog(false)}
                            className="flex-1 h-8 rounded-md border border-[#e8eaec] text-[#131416] hover:bg-[#f4f6f8] text-xs font-medium transition-colors cursor-pointer"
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
                                <CircularProgress size={15} color="inherit" />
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
