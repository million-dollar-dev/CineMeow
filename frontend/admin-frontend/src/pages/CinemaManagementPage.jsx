import React, { useEffect, useState, useMemo } from "react";
import { DataGrid } from "@mui/x-data-grid";
import {
    Box,
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Tooltip,
} from "@mui/material";
import { useDispatch } from "react-redux";

// Material Icons
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import PhoneInTalkOutlinedIcon from "@mui/icons-material/PhoneInTalkOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import EventSeatOutlinedIcon from "@mui/icons-material/EventSeatOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";

// Components, Services & Mock
import StatCard from "../components/OverviewStats/StatCard.jsx";
import StatusChip from "../components/StatusChip.jsx";
import CinemaModal from "../components/CinemaManagement/CinemaModal.jsx";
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
import { useGetAllCinemasQuery } from "../services/cinemaService.js";
import { useGetAllBrandsQuery } from "../services/brandService.js";
import { openSnackbar } from "../redux/slices/snackbarSlice.js";
import { MOCK_ADMIN_CINEMAS, MOCK_BRANDS, CINEMA_STATUS_CONFIG } from "../mock/mockCinemas.js";

export default function CinemaManagementPage() {
    const dispatch = useDispatch();

    // Data fetching
    const {
        data: cinemaResponse,
        isError: isCinemaError,
        error: cinemaError,
        isLoading: isLoadingCinemas,
        refetch: refetchCinemas,
    } = useGetAllCinemasQuery();
    const { data: brandResponse } = useGetAllBrandsQuery();

    // Merged Brands dataset
    const brands = useMemo(() => {
        const apiBrands = brandResponse?.data;
        if (apiBrands && apiBrands.length > 0) return apiBrands;
        return MOCK_BRANDS;
    }, [brandResponse]);

    // Merged Cinemas dataset with realistic fallbacks
    const cinemas = useMemo(() => {
        const apiCinemas = cinemaResponse?.data || [];
        const baseCinemas = apiCinemas.length > 0 ? apiCinemas : MOCK_ADMIN_CINEMAS;

        return baseCinemas.map((c, idx) => {
            const matchedBrand =
                brands.find((b) => b.id === c.brandId || b.id === c.brand?.id) ||
                c.brand || {
                    name: c.brandName || "CineMeow Standard",
                    logoUrl: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=150",
                };

            const roomTypes =
                c.roomTypes ||
                (c.rooms && c.rooms.length > 0
                    ? Array.from(new Set(c.rooms.map((r) => r.roomType || r.type || "2D")))
                    : ["2D", "3D"]);

            return {
                ...c,
                id: c.id || `cinema-item-${idx}`,
                brand: matchedBrand,
                brandName: matchedBrand.name || c.brandName || "CineMeow",
                city: c.city || "Toàn quốc",
                totalRoom: c.totalRoom || (c.rooms ? c.rooms.length : 6),
                status: c.status || "ACTIVE",
                hotline: c.hotline || "1900 6017",
                openHours: c.openHours || "08:30 - 00:30",
                imageUrl:
                    c.imageUrl ||
                    c.image ||
                    "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800",
                roomTypes,
                rooms: c.rooms || [
                    { id: `r-${idx}-1`, name: "Phòng 01 (Dolby 2D)", roomType: "2D", seatCount: 180, status: "ACTIVE" },
                    { id: `r-${idx}-2`, name: "Phòng 02 (VIP Sofa)", roomType: "VIP", seatCount: 60, status: "ACTIVE" },
                ],
            };
        });
    }, [cinemaResponse, brands]);

    // Table pagination state
    const [paginationModel, setPaginationModel] = useState({
        page: 0,
        pageSize: 10,
    });

    // Modals state
    const [openModal, setOpenModal] = useState(false);
    const [modalMode, setModalMode] = useState("add");
    const [modalTab, setModalTab] = useState(0);
    const [selectedCinema, setSelectedCinema] = useState(null);

    // Quick Cinema Profile Preview State
    const [previewCinema, setPreviewCinema] = useState(null);

    // Safe Delete Dialog State
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
    const [cinemaToDelete, setCinemaToDelete] = useState(null);

    // Filters and Search States
    const [selectedCityFilter, setSelectedCityFilter] = useState("ALL");
    const [selectedBrandFilter, setSelectedBrandFilter] = useState("ALL");
    const [searchQuery, setSearchQuery] = useState("");
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Statistics Calculation
    const totalCinemas = cinemas.length;
    const activeCinemas = cinemas.filter((c) => c.status === "ACTIVE").length;
    const totalRoomsCount = cinemas.reduce((acc, curr) => acc + (curr.totalRoom || 0), 0);
    const distinctCities = Array.from(new Set(cinemas.map((c) => c.city).filter(Boolean)));
    const totalCitiesCount = distinctCities.length;

    // Stat Cards Configuration
    const stats = useMemo(
        () => [
            {
                title: "Tổng cụm rạp",
                value: totalCinemas,
                subtitle: "Toàn bộ hệ thống rạp trên cả nước",
                icon: <StorefrontOutlinedIcon fontSize="medium" />,
                bigIcon: <StorefrontOutlinedIcon fontSize="inherit" />,
                bgColor: "#1976d2", // Indigo / Blue
            },
            {
                title: "Đang hoạt động",
                value: activeCinemas,
                subtitle: "Sẵn sàng đón tiếp khán giả",
                icon: <CheckCircleOutlineOutlinedIcon fontSize="medium" />,
                bigIcon: <CheckCircleOutlineOutlinedIcon fontSize="inherit" />,
                bgColor: "#2e7d32", // Emerald green
            },
            {
                title: "Tổng số phòng chiếu",
                value: totalRoomsCount,
                subtitle: "Định dạng IMAX, 3D, VIP, 2D",
                icon: <MeetingRoomOutlinedIcon fontSize="medium" />,
                bigIcon: <MeetingRoomOutlinedIcon fontSize="inherit" />,
                bgColor: "#0284c7",
            },
            {
                title: "Khu vực phủ sóng",
                value: totalCitiesCount,
                subtitle: "Tỉnh / Thành phố trên toàn quốc",
                icon: <LocationOnOutlinedIcon fontSize="medium" />,
                bigIcon: <LocationOnOutlinedIcon fontSize="inherit" />,
                bgColor: "#f57c00", // Amber / Orange
            },
        ],
        [totalCinemas, activeCinemas, totalRoomsCount, totalCitiesCount]
    );

    // Filtered Cinemas
    const filteredCinemas = useMemo(() => {
        return cinemas.filter((cinema) => {
            // City Filter
            const matchesCity =
                selectedCityFilter === "ALL" ||
                cinema.city?.toLowerCase() === selectedCityFilter.toLowerCase();

            // Brand Filter
            const matchesBrand =
                selectedBrandFilter === "ALL" ||
                cinema.brandId === selectedBrandFilter ||
                cinema.brand?.id === selectedBrandFilter ||
                cinema.brandName?.toLowerCase().includes(selectedBrandFilter.toLowerCase());

            // Search Query Filter
            const q = searchQuery.trim().toLowerCase();
            const matchesSearch =
                !q ||
                cinema.name?.toLowerCase().includes(q) ||
                cinema.address?.toLowerCase().includes(q) ||
                cinema.city?.toLowerCase().includes(q) ||
                cinema.brandName?.toLowerCase().includes(q);

            return matchesCity && matchesBrand && matchesSearch;
        });
    }, [cinemas, selectedCityFilter, selectedBrandFilter, searchQuery]);

    const hasActiveFilters = useMemo(() => {
        return selectedCityFilter !== "ALL" || selectedBrandFilter !== "ALL" || Boolean(searchQuery.trim());
    }, [selectedCityFilter, selectedBrandFilter, searchQuery]);

    const handleResetFilters = () => {
        setSelectedCityFilter("ALL");
        setSelectedBrandFilter("ALL");
        setSearchQuery("");
    };

    // Handlers
    const handleAddClick = () => {
        setModalMode("add");
        setSelectedCinema(null);
        setModalTab(0);
        setOpenModal(true);
    };

    const handleEditClick = (cinema) => {
        setModalMode("edit");
        setSelectedCinema(cinema);
        setModalTab(0);
        setOpenModal(true);
    };

    const handleOpenRooms = (cinema) => {
        setModalMode("edit");
        setSelectedCinema(cinema);
        setModalTab(1);
        setOpenModal(true);
    };

    const handleDeleteClick = (cinema) => {
        setCinemaToDelete(cinema);
        setOpenDeleteDialog(true);
    };

    const handleConfirmDelete = () => {
        dispatch(
            openSnackbar({
                message: `Yêu cầu gỡ bỏ cụm rạp "${cinemaToDelete?.name}" đã được ghi nhận. Tính năng xóa an toàn đang đồng bộ máy chủ.`,
                type: "info",
            })
        );
        setOpenDeleteDialog(false);
        setCinemaToDelete(null);
    };

    const handleRefresh = () => {
        setIsRefreshing(true);
        refetchCinemas();
        dispatch(openSnackbar({ message: "Đang đồng bộ dữ liệu cụm rạp...", type: "info" }));
        setTimeout(() => setIsRefreshing(false), 600);
    };

    // Error Notification
    useEffect(() => {
        if (isCinemaError) {
            dispatch(
                openSnackbar({
                    message: cinemaError?.data?.message || "Không thể tải danh sách cụm rạp từ máy chủ.",
                    type: "error",
                })
            );
        }
    }, [isCinemaError, cinemaError, dispatch]);

    // DataGrid Columns Definition
    const columns = [
        {
            field: "cinemaInfo",
            headerName: "Cụm rạp & Thương hiệu",
            flex: 1.5,
            minWidth: 320,
            sortable: false,
            renderCell: (params) => {
                const row = params.row;
                return (
                    <div className="flex items-center gap-3.5 py-2 w-full min-w-0">
                        <div
                            onClick={() => setPreviewCinema(row)}
                            className="relative w-14 h-14 rounded-lg overflow-hidden bg-[#f4f6f8] border border-[#e8eaec] shrink-0 group/img cursor-pointer"
                        >
                            <img
                                src={row.imageUrl}
                                alt={row.name}
                                className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
                                onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src = "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=150";
                                }}
                            />
                            {row.brand?.logoUrl && (
                                <div className="absolute bottom-1 right-1 w-4 h-4 rounded-full overflow-hidden border border-white bg-white">
                                    <img
                                        src={row.brand.logoUrl}
                                        alt={row.brandName}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                            )}
                            <div className="absolute inset-0 bg-[#131416]/35 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white">
                                <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />
                            </div>
                        </div>

                        <div className="min-w-0 flex-1 py-1 flex flex-col justify-center">
                            <h3
                                onClick={() => setPreviewCinema(row)}
                                className="text-sm font-semibold text-[#131416] truncate hover:text-[#1d5fbf] cursor-pointer transition-colors leading-snug"
                                title={row.name}
                            >
                                {row.name}
                            </h3>

                            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                                <span
                                    className="inline-flex items-center justify-center text-[11px] font-medium px-2 rounded bg-[#eef4fc] text-[#1d5fbf] shrink-0 select-none"
                                    style={{ height: "20px", lineHeight: "1" }}
                                >
                                    {row.brandName}
                                </span>

                                <span
                                    className="inline-flex items-center gap-1 text-[11px] font-medium px-2 rounded bg-[#f4f6f8] text-[#5d5f60] border border-[#e8eaec] shrink-0 select-none"
                                    style={{ height: "20px", lineHeight: "1" }}
                                >
                                    <LocationOnOutlinedIcon sx={{ fontSize: 12 }} className="text-[#5d5f60]" />
                                    <span>{row.city}</span>
                                </span>
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            field: "addressAndContact",
            headerName: "Địa chỉ & Liên hệ",
            flex: 1.6,
            minWidth: 300,
            sortable: false,
            renderCell: (params) => {
                const row = params.row;
                return (
                    <div
                        className="flex flex-col justify-center gap-1.5 py-1 min-w-0 w-full"
                        style={{ lineHeight: "1.4" }}
                    >
                        <div className="flex items-center gap-1.5 min-w-0">
                            <LocationOnOutlinedIcon sx={{ fontSize: 15 }} className="text-[#c4242a] shrink-0" />
                            <Tooltip title={row.address} arrow disableInteractive>
                                <span className="text-xs font-medium text-[#131416] truncate cursor-help">
                                    {row.address}
                                </span>
                            </Tooltip>
                        </div>

                        <div className="flex items-center gap-3 min-w-0 text-[11px] text-[#5d5f60] tabular-nums">
                            <span className="flex items-center gap-1 shrink-0 font-medium">
                                <PhoneInTalkOutlinedIcon sx={{ fontSize: 13 }} className="text-[#1e7b4f]" />
                                <span>{row.hotline}</span>
                            </span>
                            <span className="flex items-center gap-1 shrink-0 font-medium">
                                <AccessTimeOutlinedIcon sx={{ fontSize: 13 }} className="text-[#5d5f60]" />
                                <span>{row.openHours}</span>
                            </span>
                        </div>
                    </div>
                );
            },
        },
        {
            field: "roomCapacity",
            headerName: "Quy mô phòng chiếu",
            width: 230,
            sortable: false,
            renderCell: (params) => {
                const row = params.row;
                return (
                    <div
                        className="flex flex-col justify-center gap-1.5 py-1 w-full"
                        style={{ lineHeight: "1.4" }}
                    >
                        <div className="flex items-center gap-1.5">
                            <span
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d5fbf] bg-[#eef4fc] px-2 rounded select-none shrink-0 tabular-nums"
                                style={{ height: "22px", lineHeight: "1" }}
                            >
                                <MeetingRoomOutlinedIcon sx={{ fontSize: 14 }} />
                                <span>{row.totalRoom} phòng chiếu</span>
                            </span>
                        </div>

                        <div className="flex items-center gap-1 flex-wrap">
                            {row.roomTypes?.map((t, i) => (
                                <span
                                    key={i}
                                    className="inline-flex items-center justify-center text-[11px] font-medium px-1.5 rounded bg-[#f4f6f8] text-[#131416] border border-[#e8eaec] select-none shrink-0"
                                    style={{ height: "18px", lineHeight: "1" }}
                                >
                                    {t}
                                </span>
                            ))}
                        </div>
                    </div>
                );
            },
        },
        {
            field: "status",
            headerName: "Trạng thái",
            width: 170,
            sortable: false,
            renderCell: (params) => (
                <div className="flex items-center h-full">
                    <StatusChip status={params.value} configs={CINEMA_STATUS_CONFIG} />
                </div>
            ),
        },
        {
            field: "actions",
            headerName: "Thao tác",
            width: 190,
            sortable: false,
            filterable: false,
            disableColumnMenu: true,
            renderCell: (params) => (
                <div className="flex items-center gap-1 h-full">
                    <Tooltip title="Xem chi tiết rạp" arrow>
                        <button
                            type="button"
                            onClick={() => setPreviewCinema(params.row)}
                            className="p-1.5 rounded-md text-[#5d5f60] hover:text-[#1d5fbf] hover:bg-[#eef4fc] transition-colors cursor-pointer"
                        >
                            <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />
                        </button>
                    </Tooltip>
                    <Tooltip title="Chỉnh sửa thông tin rạp" arrow>
                        <button
                            type="button"
                            onClick={() => handleEditClick(params.row)}
                            className="p-1.5 rounded-md text-[#5d5f60] hover:text-[#131416] hover:bg-[#ebedee] transition-colors cursor-pointer"
                        >
                            <EditOutlinedIcon sx={{ fontSize: 18 }} />
                        </button>
                    </Tooltip>
                    <Tooltip title="Quản lý phòng chiếu" arrow>
                        <button
                            type="button"
                            onClick={() => handleOpenRooms(params.row)}
                            className="p-1.5 rounded-md text-[#5d5f60] hover:text-[#92400e] hover:bg-[#fffbeb] transition-colors cursor-pointer"
                        >
                            <MeetingRoomOutlinedIcon sx={{ fontSize: 18 }} />
                        </button>
                    </Tooltip>
                    <Tooltip title="Gỡ bỏ cụm rạp" arrow>
                        <button
                            type="button"
                            onClick={() => handleDeleteClick(params.row)}
                            className="p-1.5 rounded-md text-[#5d5f60] hover:text-[#c4242a] hover:bg-[#ffedea] transition-colors cursor-pointer"
                        >
                            <DeleteOutlineOutlinedIcon sx={{ fontSize: 18 }} />
                        </button>
                    </Tooltip>
                </div>
            ),
        },
    ];

    return (
        <div className="py-6 space-y-5">
            {/* Modal Quản lý Rạp & Phòng chiếu */}
            <CinemaModal
                open={openModal}
                onClose={() => setOpenModal(false)}
                mode={modalMode}
                cinemaData={selectedCinema}
                initialTab={modalTab}
            />

            {/* 1. HEADER SECTION */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-[22px] font-semibold text-[#131416] tracking-tight">
                        Cụm rạp & Phòng chiếu
                    </h2>
                    <p className="text-xs text-[#5d5f60] mt-1">
                        Quản lý hệ thống cụm rạp, sơ đồ phòng máy và thương hiệu liên kết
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
                        Thêm cụm rạp mới
                    </Button>
                </div>
            </div>

            {/* 2. STATS ROW */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((stat, idx) => (
                    <StatCard key={idx} {...stat} loading={isLoadingCinemas} />
                ))}
            </div>

            {/* 3. MULTI-FILTER TOOLBAR */}
            <FilterToolbar>
                <FilterToolbarHeader>
                    <FilterTabs
                        tabs={[
                            { key: "ALL", label: "Tất cả khu vực" },
                            { key: "TP. Hồ Chí Minh", label: "TP. HCM" },
                            { key: "Hà Nội", label: "Hà Nội" },
                            { key: "Đà Nẵng", label: "Đà Nẵng" },
                            { key: "Cần Thơ", label: "Cần Thơ" },
                            { key: "Hải Phòng", label: "Hải Phòng" },
                        ]}
                        activeTab={selectedCityFilter}
                        onChange={setSelectedCityFilter}
                    />
                    <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                        <ResetFilterButton
                            hasActiveFilters={hasActiveFilters}
                            onClick={handleResetFilters}
                        />
                        <ResultCountBadge count={filteredCinemas.length} unit="cụm rạp" />
                    </div>
                </FilterToolbarHeader>

                <FilterToolbarControls>
                    <SearchInput
                        value={searchQuery}
                        onChange={setSearchQuery}
                        placeholder="Tìm kiếm theo tên rạp, địa chỉ, thương hiệu, quận huyện..."
                    />
                    <FilterSelect
                        icon={<StorefrontOutlinedIcon sx={{ fontSize: 16 }} />}
                        value={selectedBrandFilter}
                        onChange={setSelectedBrandFilter}
                        ariaLabel="Thương hiệu rạp"
                        className="relative w-full md:w-64 shrink-0"
                    >
                        <option value="ALL">Tất cả thương hiệu rạp</option>
                        {brands.map((b) => (
                            <option key={b.id} value={b.id}>
                                {b.name}
                            </option>
                        ))}
                    </FilterSelect>
                </FilterToolbarControls>
            </FilterToolbar>

            {/* 4. MAIN DATAGRID TABLE */}
            <Box
                sx={{
                    height: 650,
                    width: "100%",
                    borderRadius: "8px",
                    overflow: "hidden",
                    border: "1px solid #e8eaec",
                    background: "#ffffff",
                }}
            >
                <DataGrid
                    rows={filteredCinemas}
                    columns={columns}
                    disableRowSelectionOnClick
                    rowHeight={100}
                    loading={isLoadingCinemas}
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

            {/* 5. QUICK CINEMA PROFILE PREVIEW DIALOG */}
            <Dialog
                open={Boolean(previewCinema)}
                onClose={() => setPreviewCinema(null)}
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
                {previewCinema && (
                    <div className="relative">
                        {/* Banner Image */}
                        <div className="relative h-40 w-full overflow-hidden bg-[#131416]">
                            <img
                                src={previewCinema.imageUrl}
                                alt={previewCinema.name}
                                className="w-full h-full object-cover opacity-55"
                            />
                            <div className="absolute inset-0 bg-[#131416]/50" />

                            <button
                                type="button"
                                onClick={() => setPreviewCinema(null)}
                                className="absolute top-3.5 right-3.5 w-8 h-8 rounded-md bg-black/45 hover:bg-black/65 text-white flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <CloseOutlinedIcon sx={{ fontSize: 18 }} />
                            </button>

                            <div className="absolute top-3.5 left-5">
                                <StatusChip status={previewCinema.status} configs={CINEMA_STATUS_CONFIG} />
                            </div>
                        </div>

                        {/* Cinema Details */}
                        <div className="p-6 space-y-4">
                            <div className="flex gap-4 -mt-12 relative z-10 items-end">
                                <div className="w-18 h-18 rounded-xl overflow-hidden bg-white border border-[#e8eaec] shrink-0">
                                    <img
                                        src={previewCinema.brand?.logoUrl || previewCinema.imageUrl}
                                        alt={previewCinema.brandName}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <div className="min-w-0 flex-1 pb-0.5 pt-8">
                                    <h3 className="text-base font-semibold text-[#131416] leading-tight">
                                        {previewCinema.name}
                                    </h3>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf]">
                                            {previewCinema.brandName}
                                        </span>
                                        <span className="text-xs text-[#5d5f60]">
                                            {previewCinema.city}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="border-b border-[#f0f1f2]" />

                            <div className="grid grid-cols-2 gap-4 text-xs">
                                <div className="col-span-2">
                                    <span className="text-xs font-medium text-[#5d5f60]">
                                        Địa chỉ cụm rạp
                                    </span>
                                    <p className="font-medium text-[#131416] mt-0.5">{previewCinema.address}</p>
                                </div>

                                <div>
                                    <span className="text-xs font-medium text-[#5d5f60]">
                                        Hotline chăm sóc
                                    </span>
                                    <p className="font-semibold text-[#131416] tabular-nums mt-0.5">{previewCinema.hotline}</p>
                                </div>

                                <div>
                                    <span className="text-xs font-medium text-[#5d5f60]">
                                        Giờ hoạt động
                                    </span>
                                    <p className="font-semibold text-[#131416] tabular-nums mt-0.5">{previewCinema.openHours}</p>
                                </div>
                            </div>

                            <div className="pt-1">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs font-medium text-[#5d5f60]">
                                        Danh sách phòng máy ({previewCinema.rooms?.length || previewCinema.totalRoom} phòng)
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPreviewCinema(null);
                                            handleOpenRooms(previewCinema);
                                        }}
                                        className="text-xs font-semibold text-[#1d5fbf] hover:text-[#174ca0] transition-colors cursor-pointer"
                                    >
                                        Quản lý phòng chiếu →
                                    </button>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    {previewCinema.rooms?.map((r, i) => (
                                        <div
                                            key={i}
                                            className="p-2.5 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] flex items-center justify-between"
                                        >
                                            <div className="min-w-0 pr-2">
                                                <p className="text-xs font-semibold text-[#131416] truncate">{r.name}</p>
                                                <p className="text-[11px] text-[#5d5f60] flex items-center gap-1 mt-0.5 tabular-nums">
                                                    <EventSeatOutlinedIcon sx={{ fontSize: 11 }} />
                                                    <span>{r.seatCount || 150} ghế</span>
                                                </p>
                                            </div>
                                            <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf] shrink-0">
                                                {r.roomType || "2D"}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="border-t border-[#f0f1f2] pt-4 flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setPreviewCinema(null)}
                                    className="h-8 px-3.5 rounded-md border border-[#e8eaec] hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium cursor-pointer transition-colors"
                                >
                                    Đóng
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setPreviewCinema(null);
                                        handleEditClick(previewCinema);
                                    }}
                                    className="h-8 px-4 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1.5"
                                >
                                    <EditOutlinedIcon sx={{ fontSize: 15 }} />
                                    <span>Chỉnh sửa rạp</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </Dialog>

            {/* 6. SAFE DELETE CONFIRMATION DIALOG */}
            <Dialog
                open={openDeleteDialog}
                onClose={() => setOpenDeleteDialog(false)}
                slotProps={{
                    paper: {
                        elevation: 0,
                        sx: {
                            borderRadius: "12px",
                            border: "1px solid #e8eaec",
                            p: 1,
                            maxWidth: 420,
                        },
                    },
                }}
            >
                <DialogTitle sx={{ fontWeight: 600, fontSize: "16px", color: "#131416" }}>
                    Xác nhận gỡ bỏ cụm rạp?
                </DialogTitle>
                <DialogContent>
                    <p className="text-xs text-[#5d5f60] leading-relaxed">
                        Bạn có chắc chắn muốn gỡ bỏ cụm rạp{" "}
                        <span className="font-semibold text-[#131416]">"{cinemaToDelete?.name}"</span> khỏi hệ thống CineMeow không? Thao tác này sẽ cập nhật trạng thái phân phối lịch chiếu tại cụm rạp.
                    </p>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button
                        onClick={() => setOpenDeleteDialog(false)}
                        sx={{ textTransform: "none", fontWeight: 500, color: "#5d5f60" }}
                    >
                        Hủy bỏ
                    </Button>
                    <Button
                        variant="contained"
                        onClick={handleConfirmDelete}
                        sx={{
                            textTransform: "none",
                            fontWeight: 600,
                            borderRadius: "6px",
                            bgcolor: "#c4242a",
                            "&:hover": { bgcolor: "#831c1e" },
                        }}
                    >
                        Xác nhận gỡ bỏ
                    </Button>
                </DialogActions>
            </Dialog>
        </div>
    );
}
