import * as React from "react";
import { useState, useMemo } from "react";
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
import dayjs from "dayjs";

// Material Icons
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import PlayCircleOutlinedIcon from "@mui/icons-material/PlayCircleOutlined";
import EventAvailableOutlinedIcon from "@mui/icons-material/EventAvailableOutlined";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";
import QrCode2OutlinedIcon from "@mui/icons-material/QrCode2Outlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

// Components, Services & Constants
import StatCard from "../components/OverviewStats/StatCard.jsx";
import StatusChip from "../components/StatusChip.jsx";
import ShowtimeModal from "../components/ShowtimeManagement/ShowtimeModal.jsx";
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
import { useGetAllShowtimesQuery } from "../services/showtimeService.js";
import { useGetAllCinemasQuery } from "../services/cinemaService.js";
import { openSnackbar } from "../redux/slices/snackbarSlice.js";
import { SHOWTIME_STATUS_CONFIG } from "../constants/showtimeStatus.js";
import { MOCK_SHOWTIMES, MOCK_CINEMAS } from "../mock/mockShowtimes.js";

// Helper: Format Date & Time safely
const formatShowtimeDate = (raw) => {
    if (!raw) return { date: "--/--/----", isToday: false, isTomorrow: false };
    const d = dayjs(raw);
    if (!d.isValid()) return { date: String(raw), isToday: false, isTomorrow: false };

    const today = dayjs().format("YYYY-MM-DD");
    const tomorrow = dayjs().add(1, "day").format("YYYY-MM-DD");
    const itemDate = d.format("YYYY-MM-DD");

    return {
        date: d.format("DD/MM/YYYY"),
        isToday: itemDate === today,
        isTomorrow: itemDate === tomorrow,
    };
};

const formatShowtimeHours = (startRaw, endRaw) => {
    const s = startRaw ? dayjs(startRaw) : null;
    const e = endRaw ? dayjs(endRaw) : null;

    const startText = s && s.isValid() ? s.format("HH:mm") : "--:--";
    const endText = e && e.isValid() ? e.format("HH:mm") : "--:--";

    return { startText, endText };
};

// Rating badge renderer
const renderRatingBadge = (rating) => {
    const str = String(rating || "P").toUpperCase().trim();
    let badgeClass = "bg-[#dcfae5] text-[#04250e] border-[#1e7b4f]/20";
    if (str.includes("18") || str === "T18") badgeClass = "bg-[#ffedea] text-[#831c1e] border-[#c4242a]/20";
    else if (str.includes("16") || str === "T16") badgeClass = "bg-[#fffbeb] text-[#92400e] border-[#a86f0c]/25";
    else if (str.includes("13") || str === "T13" || str === "PG13") badgeClass = "bg-[#fffbeb] text-[#92400e] border-[#a86f0c]/25";
    else if (str === "K" || str === "PG") badgeClass = "bg-[#eef4fc] text-[#1d5fbf] border-[#1d5fbf]/20";

    return (
        <span
            className={`inline-flex items-center justify-center text-[11px] font-semibold px-1.5 rounded border select-none ${badgeClass}`}
            style={{ height: "20px" }}
        >
            {str}
        </span>
    );
};

export default function ShowtimePage() {
    const dispatch = useDispatch();

    // Data fetching
    const { data: showtimeResponse, isLoading: isLoadingShowtimes, refetch } = useGetAllShowtimesQuery();
    const { data: cinemaResponse } = useGetAllCinemasQuery();

    const cinemas = useMemo(() => {
        const apiData = cinemaResponse?.data;
        if (apiData && apiData.length > 0) return apiData;
        return MOCK_CINEMAS;
    }, [cinemaResponse]);

    // State management
    const [paginationModel, setPaginationModel] = useState({
        page: 0,
        pageSize: 10,
    });
    const [openModal, setOpenModal] = useState(false);
    const [modalMode, setMode] = useState("add");
    const [selectedShowtime, setSelectedShowtime] = useState(null);

    // Detail Ticket Pass Preview State
    const [previewShowtime, setPreviewShowtime] = useState(null);

    // Delete Confirmation State
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
    const [showtimeToDelete, setShowtimeToDelete] = useState(null);

    // Filter and Search States
    const [selectedStatusTab, setSelectedStatusTab] = useState("ALL");
    const [selectedCinemaFilter, setSelectedCinemaFilter] = useState("ALL");
    const [selectedDateFilter, setSelectedDateFilter] = useState("ALL");
    const [searchQuery, setSearchQuery] = useState("");
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Merged & Standardized Showtimes Dataset
    const showtimes = useMemo(() => {
        const apiList = showtimeResponse?.data || [];
        const baseList = apiList.length > 0 ? apiList : MOCK_SHOWTIMES;

        return baseList.map((st, idx) => {
            const timeInfo = formatShowtimeHours(st.startTime, st.endTime);
            const dateInfo = formatShowtimeDate(st.startTime);

            return {
                ...st,
                id: st.id || `st-item-${idx}`,
                timeInfo,
                dateInfo,
                cinemaAddress: st.cinemaAddress || st.cinema?.address || "Toàn quốc",
                roomType: st.roomType || st.room?.roomType || "2D",
            };
        });
    }, [showtimeResponse]);

    // Statistics Calculation
    const todayDate = dayjs().format("YYYY-MM-DD");
    const totalCount = showtimes.length;
    const availableCount = showtimes.filter((s) => s.status === "AVAILABLE").length;
    const todayCount = showtimes.filter((s) => {
        const d = s.startTime ? dayjs(s.startTime).format("YYYY-MM-DD") : "";
        return d === todayDate;
    }).length;
    const finishedCount = showtimes.filter((s) => s.status === "FINISHED" || s.status === "SOLD_OUT").length;

    const stats = useMemo(
        () => [
            {
                title: "Tổng suất chiếu",
                value: totalCount,
                subtitle: "Tất cả khung giờ phát hành",
                icon: <CalendarMonthOutlinedIcon fontSize="medium" />,
                bigIcon: <CalendarMonthOutlinedIcon fontSize="inherit" />,
                bgColor: "#1976d2", // Indigo / Blue
            },
            {
                title: "Đang mở bán vé",
                value: availableCount,
                subtitle: "Sẵn sàng đón khán giả",
                icon: <PlayCircleOutlinedIcon fontSize="medium" />,
                bigIcon: <PlayCircleOutlinedIcon fontSize="inherit" />,
                bgColor: "#2e7d32", // Emerald green
            },
            {
                title: "Suất chiếu hôm nay",
                value: todayCount,
                subtitle: `Lịch chiếu ngày ${dayjs().format("DD/MM/YYYY")}`,
                icon: <ScheduleOutlinedIcon fontSize="medium" />,
                bigIcon: <ScheduleOutlinedIcon fontSize="inherit" />,
                bgColor: "#0284c7",
            },
            {
                title: "Hoàn tất / Hết vé",
                value: finishedCount,
                subtitle: "Đã chiếu xong hoặc kín chỗ",
                icon: <EventAvailableOutlinedIcon fontSize="medium" />,
                bigIcon: <EventAvailableOutlinedIcon fontSize="inherit" />,
                bgColor: "#f57c00", // Amber
            },
        ],
        [totalCount, availableCount, todayCount, finishedCount]
    );

    // Filtered showtimes
    const filteredShowtimes = useMemo(() => {
        return showtimes.filter((st) => {
            // Status Tab Filter
            const matchesStatus =
                selectedStatusTab === "ALL" || st.status === selectedStatusTab;

            // Cinema Filter
            const matchesCinema =
                selectedCinemaFilter === "ALL" ||
                st.cinemaId === selectedCinemaFilter ||
                st.cinemaName?.toLowerCase().includes(selectedCinemaFilter.toLowerCase());

            // Date Filter
            let matchesDate = true;
            if (selectedDateFilter === "TODAY") {
                matchesDate = st.dateInfo.isToday;
            } else if (selectedDateFilter === "TOMORROW") {
                matchesDate = st.dateInfo.isTomorrow;
            }

            // Search Query Filter
            const q = searchQuery.trim().toLowerCase();
            const matchesSearch =
                !q ||
                st.movieTitle?.toLowerCase().includes(q) ||
                st.cinemaName?.toLowerCase().includes(q) ||
                st.roomName?.toLowerCase().includes(q);

            return matchesStatus && matchesCinema && matchesDate && matchesSearch;
        });
    }, [showtimes, selectedStatusTab, selectedCinemaFilter, selectedDateFilter, searchQuery]);

    const hasActiveFilters = useMemo(() => {
        return (
            selectedStatusTab !== "ALL" ||
            selectedCinemaFilter !== "ALL" ||
            selectedDateFilter !== "ALL" ||
            Boolean(searchQuery.trim())
        );
    }, [selectedStatusTab, selectedCinemaFilter, selectedDateFilter, searchQuery]);

    const handleResetFilters = () => {
        setSelectedStatusTab("ALL");
        setSelectedCinemaFilter("ALL");
        setSelectedDateFilter("ALL");
        setSearchQuery("");
    };

    // Handlers
    const handleRefresh = () => {
        setIsRefreshing(true);
        refetch();
        dispatch(openSnackbar({ message: "Đang đồng bộ dữ liệu suất chiếu...", type: "info" }));
        setTimeout(() => setIsRefreshing(false), 600);
    };

    const handleAddClick = () => {
        setMode("add");
        setSelectedShowtime(null);
        setOpenModal(true);
    };

    const handleEditClick = (showtime) => {
        setMode("edit");
        setSelectedShowtime(showtime);
        setOpenModal(true);
    };

    const handleDeleteClick = (showtime) => {
        setShowtimeToDelete(showtime);
        setOpenDeleteDialog(true);
    };

    const handleConfirmDelete = () => {
        dispatch(
            openSnackbar({
                message: `Yêu cầu hủy suất chiếu "${showtimeToDelete?.movieTitle}" (${showtimeToDelete?.timeInfo?.startText}) đã được ghi nhận.`,
                type: "info",
            })
        );
        setOpenDeleteDialog(false);
        setShowtimeToDelete(null);
    };

    // DataGrid Columns Definition
    const columns = [
        {
            field: "movieInfo",
            headerName: "Phim điện ảnh",
            flex: 1.5,
            minWidth: 320,
            sortable: false,
            renderCell: (params) => {
                const row = params.row;
                return (
                    <div className="flex items-center gap-3.5 py-2 w-full min-w-0">
                        <div
                            onClick={() => setPreviewShowtime(row)}
                            className="relative w-14 h-[82px] rounded-md overflow-hidden bg-[#f4f6f8] border border-[#e8eaec] shrink-0 group/img cursor-pointer"
                        >
                            <img
                                src={row.posterPath}
                                alt={row.movieTitle}
                                className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
                                onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src = "https://placehold.co/120x170/1d5fbf/ffffff?text=CineMeow";
                                }}
                            />
                            <div className="absolute inset-0 bg-[#131416]/35 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white">
                                <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />
                            </div>
                        </div>

                        <div className="min-w-0 flex-1 py-1 flex flex-col justify-center">
                            <h3
                                onClick={() => setPreviewShowtime(row)}
                                className="text-sm font-semibold text-[#131416] truncate hover:text-[#1d5fbf] cursor-pointer transition-colors leading-snug"
                                title={row.movieTitle}
                            >
                                {row.movieTitle}
                            </h3>

                            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                {renderRatingBadge(row.rating)}
                                {row.duration && (
                                    <span
                                        className="text-xs font-medium text-[#5d5f60] bg-[#f4f6f8] px-2 rounded inline-flex items-center gap-1 shrink-0 select-none tabular-nums"
                                        style={{ height: "20px", lineHeight: "1" }}
                                    >
                                        <AccessTimeOutlinedIcon sx={{ fontSize: 13 }} className="text-[#5d5f60] shrink-0" />
                                        <span>{row.duration} phút</span>
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            field: "cinemaAndRoom",
            headerName: "Cụm rạp & Phòng chiếu",
            flex: 1.3,
            minWidth: 260,
            sortable: false,
            renderCell: (params) => {
                const row = params.row;
                return (
                    <div
                        className="flex flex-col justify-center gap-1.5 py-1 min-w-0 w-full"
                        style={{ lineHeight: "1.4" }}
                    >
                        <div className="flex items-center gap-1.5 min-w-0">
                            <StorefrontOutlinedIcon sx={{ fontSize: 15 }} className="text-[#1d5fbf] shrink-0" />
                            <Tooltip title={row.cinemaAddress} arrow disableInteractive>
                                <span className="text-xs font-semibold text-[#131416] truncate cursor-help">
                                    {row.cinemaName}
                                </span>
                            </Tooltip>
                        </div>

                        <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xs text-[#5d5f60] flex items-center gap-1 truncate">
                                <MeetingRoomOutlinedIcon sx={{ fontSize: 14 }} className="text-[#5d5f60] shrink-0" />
                                <span className="truncate">{row.roomName}</span>
                            </span>
                            {row.roomType && (
                                <span
                                    className="inline-flex items-center justify-center text-[11px] font-semibold px-2 rounded bg-[#eef4fc] text-[#1d5fbf] shrink-0 select-none"
                                    style={{ height: "20px", lineHeight: "1" }}
                                >
                                    {row.roomType}
                                </span>
                            )}
                        </div>
                    </div>
                );
            },
        },
        {
            field: "showtimeSlot",
            headerName: "Thời gian chiếu",
            width: 240,
            sortable: false,
            renderCell: (params) => {
                const row = params.row;
                const { date, isToday, isTomorrow } = row.dateInfo;
                const { startText, endText } = row.timeInfo;

                return (
                    <div
                        className="flex flex-col justify-center gap-1.5 py-1 w-full"
                        style={{ lineHeight: "1.4" }}
                    >
                        <div className="flex items-center">
                            <span
                                className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 rounded border select-none shrink-0 tabular-nums ${
                                    isToday
                                        ? "bg-[#eef4fc] text-[#1d5fbf] border-[#1d5fbf]/20"
                                        : isTomorrow
                                        ? "bg-[#f4f6f8] text-[#131416] border-[#e8eaec]"
                                        : "bg-[#f4f6f8] text-[#5d5f60] border-[#e8eaec]"
                                }`}
                                style={{ height: "22px", lineHeight: "1" }}
                            >
                                <CalendarMonthOutlinedIcon sx={{ fontSize: 12 }} className="shrink-0" />
                                <span>
                                    {isToday ? `Hôm nay (${date})` : isTomorrow ? `Ngày mai (${date})` : date}
                                </span>
                            </span>
                        </div>

                        <div className="flex items-center gap-1.5 tabular-nums">
                            <span
                                className="inline-flex items-center justify-center text-xs font-semibold text-[#131416] bg-[#f4f6f8] border border-[#e8eaec] px-2 rounded shrink-0 select-none"
                                style={{ height: "22px", lineHeight: "1" }}
                            >
                                {startText}
                            </span>
                            <ArrowForwardOutlinedIcon sx={{ fontSize: 13 }} className="text-[#5d5f60] shrink-0" />
                            <span
                                className="inline-flex items-center justify-center text-xs font-medium text-[#5d5f60] bg-white border border-[#e8eaec] px-2 rounded shrink-0 select-none"
                                style={{ height: "22px", lineHeight: "1" }}
                            >
                                {endText}
                            </span>
                        </div>
                    </div>
                );
            },
        },
        {
            field: "status",
            headerName: "Trạng thái",
            width: 160,
            sortable: false,
            renderCell: (params) => (
                <div className="flex items-center h-full">
                    <StatusChip status={params.value} configs={SHOWTIME_STATUS_CONFIG} />
                </div>
            ),
        },
        {
            field: "actions",
            headerName: "Thao tác",
            width: 170,
            sortable: false,
            filterable: false,
            disableColumnMenu: true,
            renderCell: (params) => (
                <div className="flex items-center gap-1 h-full">
                    <Tooltip title="Xem vé suất chiếu" arrow>
                        <button
                            type="button"
                            onClick={() => setPreviewShowtime(params.row)}
                            className="p-1.5 rounded-md text-[#5d5f60] hover:text-[#1d5fbf] hover:bg-[#eef4fc] transition-colors cursor-pointer"
                        >
                            <ConfirmationNumberOutlinedIcon sx={{ fontSize: 18 }} />
                        </button>
                    </Tooltip>
                    <Tooltip title="Chỉnh sửa thông số" arrow>
                        <button
                            type="button"
                            onClick={() => handleEditClick(params.row)}
                            className="p-1.5 rounded-md text-[#5d5f60] hover:text-[#131416] hover:bg-[#ebedee] transition-colors cursor-pointer"
                        >
                            <EditOutlinedIcon sx={{ fontSize: 18 }} />
                        </button>
                    </Tooltip>
                    <Tooltip title="Hủy suất chiếu" arrow>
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
            {/* Modal Lập lịch / Chỉnh sửa suất chiếu */}
            <ShowtimeModal
                open={openModal}
                onClose={() => setOpenModal(false)}
                mode={modalMode}
                showtimeData={selectedShowtime}
            />

            {/* 1. PAGE HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-[22px] font-semibold text-[#131416] tracking-tight">
                        Suất chiếu
                    </h2>
                    <p className="text-xs text-[#5d5f60] mt-1">
                        Lập lịch phát sóng, phân bổ phòng chiếu và đồng bộ trạng thái mở bán vé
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
                        Lập suất chiếu mới
                    </Button>
                </div>
            </div>

            {/* 2. STATS OVERVIEW CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((stat, idx) => (
                    <StatCard key={idx} {...stat} loading={isLoadingShowtimes} />
                ))}
            </div>

            {/* 3. MULTI-FILTER BAR & STATUS TABS */}
            <FilterToolbar>
                <FilterToolbarHeader>
                    <FilterTabs
                        tabs={[
                            { key: "ALL", label: "Tất cả", count: totalCount },
                            { key: "AVAILABLE", label: "Đang mở bán", count: availableCount },
                            { key: "SOLD_OUT", label: "Hết vé", count: showtimes.filter((s) => s.status === "SOLD_OUT").length },
                            { key: "FINISHED", label: "Đã kết thúc", count: showtimes.filter((s) => s.status === "FINISHED").length },
                            { key: "CANCELLED", label: "Đã hủy", count: showtimes.filter((s) => s.status === "CANCELLED").length },
                        ]}
                        activeTab={selectedStatusTab}
                        onChange={setSelectedStatusTab}
                    />

                    <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                        <ResetFilterButton
                            hasActiveFilters={hasActiveFilters}
                            onClick={handleResetFilters}
                        />
                        <ResultCountBadge count={filteredShowtimes.length} unit="suất chiếu" />
                    </div>
                </FilterToolbarHeader>

                <FilterToolbarControls>
                    <SearchInput
                        value={searchQuery}
                        onChange={setSearchQuery}
                        placeholder="Tìm kiếm phim, rạp, phòng chiếu..."
                    />

                    <FilterSelect
                        icon={<StorefrontOutlinedIcon sx={{ fontSize: 16 }} />}
                        value={selectedCinemaFilter}
                        onChange={setSelectedCinemaFilter}
                        ariaLabel="Cụm rạp"
                        className="relative w-full md:w-56 shrink-0"
                    >
                        <option value="ALL">Tất cả cụm rạp</option>
                        {cinemas.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </FilterSelect>

                    {/* Date Quick Filter */}
                    <div className="flex items-center gap-1 bg-[#f4f6f8] border border-[#e8eaec] p-0.5 rounded-md shrink-0 h-8">
                        {[
                            { key: "ALL", label: "Tất cả ngày" },
                            { key: "TODAY", label: "Hôm nay" },
                            { key: "TOMORROW", label: "Ngày mai" },
                        ].map((d) => (
                            <button
                                key={d.key}
                                type="button"
                                onClick={() => setSelectedDateFilter(d.key)}
                                className={`h-7 px-2.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                                    selectedDateFilter === d.key
                                        ? "bg-white text-[#1d5fbf] font-semibold"
                                        : "text-[#5d5f60] hover:text-[#131416]"
                                }`}
                            >
                                {d.label}
                            </button>
                        ))}
                    </div>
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
                    rows={filteredShowtimes}
                    columns={columns}
                    disableRowSelectionOnClick
                    rowHeight={100}
                    loading={isLoadingShowtimes}
                    paginationModel={paginationModel}
                    onPaginationModelChange={setPaginationModel}
                    pageSizeOptions={[10, 20, 50]}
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
                    }}
                />
            </Box>

            {/* 5. QUICK TICKET PASS PREVIEW MODAL */}
            <Dialog
                open={Boolean(previewShowtime)}
                onClose={() => setPreviewShowtime(null)}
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
                {previewShowtime && (
                    <div className="relative">
                        {/* Backdrop banner */}
                        <div className="relative h-40 w-full overflow-hidden bg-[#131416]">
                            {previewShowtime.backdropPath || previewShowtime.posterPath ? (
                                <img
                                    src={previewShowtime.backdropPath || previewShowtime.posterPath}
                                    alt="Backdrop"
                                    className="w-full h-full object-cover opacity-55"
                                />
                            ) : (
                                <div className="w-full h-full bg-[#1d5fbf]/25" />
                            )}
                            <div className="absolute inset-0 bg-[#131416]/50" />

                            <button
                                type="button"
                                onClick={() => setPreviewShowtime(null)}
                                className="absolute top-3.5 right-3.5 w-8 h-8 rounded-md bg-black/45 hover:bg-black/65 text-white flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <CloseOutlinedIcon sx={{ fontSize: 18 }} />
                            </button>

                            <div className="absolute top-3.5 left-5">
                                <StatusChip status={previewShowtime.status} configs={SHOWTIME_STATUS_CONFIG} />
                            </div>
                        </div>

                        <div className="p-6 space-y-4">
                            <div className="flex gap-4 -mt-14 relative z-10 items-end">
                                <div className="w-24 h-34 rounded-lg overflow-hidden bg-[#f4f6f8] border-2 border-white shrink-0">
                                    <img
                                        src={previewShowtime.posterPath}
                                        alt={previewShowtime.movieTitle}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <div className="min-w-0 flex-1 pb-1 pt-8">
                                    <h3 className="text-base font-semibold text-[#131416] leading-tight">
                                        {previewShowtime.movieTitle}
                                    </h3>
                                    <div className="flex items-center gap-2 mt-1.5">
                                        {renderRatingBadge(previewShowtime.rating)}
                                        <span className="text-xs text-[#5d5f60] tabular-nums">
                                            {previewShowtime.duration} phút
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="border-b border-[#f0f1f2]" />

                            <div className="grid grid-cols-2 gap-4 text-xs">
                                <div>
                                    <span className="text-xs font-medium text-[#5d5f60]">
                                        Cụm rạp
                                    </span>
                                    <p className="font-semibold text-[#131416] mt-0.5">{previewShowtime.cinemaName}</p>
                                    <p className="text-[11px] text-[#5d5f60]">{previewShowtime.cinemaAddress}</p>
                                </div>

                                <div>
                                    <span className="text-xs font-medium text-[#5d5f60]">
                                        Phòng chiếu
                                    </span>
                                    <div className="flex items-center gap-2 mt-0.5">
                                        <p className="font-semibold text-[#131416]">{previewShowtime.roomName}</p>
                                        <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf]">
                                            {previewShowtime.roomType}
                                        </span>
                                    </div>
                                </div>

                                <div className="col-span-2 p-3.5 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] flex items-center justify-between">
                                    <div>
                                        <span className="text-xs font-medium text-[#5d5f60] block">
                                            Giờ chiếu chính thức
                                        </span>
                                        <div className="flex items-baseline gap-2 mt-1 tabular-nums">
                                            <span className="text-2xl font-semibold text-[#131416] tracking-tight">
                                                {previewShowtime.timeInfo?.startText}
                                            </span>
                                            <ArrowForwardOutlinedIcon sx={{ fontSize: 14 }} className="text-[#5d5f60]" />
                                            <span className="text-base font-medium text-[#5d5f60]">
                                                {previewShowtime.timeInfo?.endText}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="text-right tabular-nums">
                                        <span className="text-xs font-medium text-[#5d5f60] block">
                                            Ngày chiếu
                                        </span>
                                        <span className="text-sm font-semibold text-[#1d5fbf] mt-1 block">
                                            {previewShowtime.dateInfo?.date}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-3 flex items-center justify-between border-t border-[#f0f1f2] text-xs text-[#5d5f60]">
                                <div className="flex items-center gap-1.5">
                                    <QrCode2OutlinedIcon sx={{ fontSize: 20 }} className="text-[#5d5f60]" />
                                    <code className="text-xs text-[#5d5f60]">TICKET-PASS-{previewShowtime.id}</code>
                                </div>
                                <Button
                                    size="small"
                                    onClick={() => {
                                        const st = previewShowtime;
                                        setPreviewShowtime(null);
                                        handleEditClick(st);
                                    }}
                                    sx={{ textTransform: "none", color: "#1d5fbf", fontWeight: 600 }}
                                >
                                    Hiệu chỉnh suất chiếu
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </Dialog>

            {/* 6. DELETE CONFIRMATION DIALOG */}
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
                    Xác nhận hủy suất chiếu?
                </DialogTitle>
                <DialogContent>
                    <p className="text-xs text-[#5d5f60] leading-relaxed">
                        Bạn có chắc chắn muốn hủy suất chiếu phim{" "}
                        <span className="font-semibold text-[#131416]">"{showtimeToDelete?.movieTitle}"</span> lúc{" "}
                        <span className="font-semibold text-[#1d5fbf] tabular-nums">{showtimeToDelete?.timeInfo?.startText}</span> tại{" "}
                        <span className="font-semibold text-[#131416]">{showtimeToDelete?.cinemaName}</span> không?
                    </p>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button
                        onClick={() => setOpenDeleteDialog(false)}
                        sx={{ textTransform: "none", fontWeight: 500, color: "#5d5f60" }}
                    >
                        Đóng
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
                        Xác nhận hủy suất
                    </Button>
                </DialogActions>
            </Dialog>
        </div>
    );
}
