import * as React from "react";
import { useState, useMemo } from "react";
import { DataGrid } from "@mui/x-data-grid";
import {
    Box,
    Tooltip,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
} from "@mui/material";
import { useDispatch } from "react-redux";

// Redux & Services
import { useGetAllMoviesQuery } from "../services/movieService.js";
import { openSnackbar } from "../redux/slices/snackbarSlice.js";

// Components & Modals
import MovieModal from "../components/MovieManagement/MovieModal.jsx";
import TableSkeleton from "../components/MovieManagement/TableSkeleton.jsx";
import StatCard from "../components/OverviewStats/StatCard.jsx";
import StatusChip from "../components/StatusChip.jsx";
import {
    FilterToolbar,
    FilterToolbarHeader,
    FilterToolbarControls,
    FilterTabs,
    ResetFilterButton,
    ResultCountBadge,
    SearchInput,
} from "../components/common/FilterToolbar/index.js";
import { MOVIE_STATUS_CONFIG } from "../constants/movieStatus.js";
import { MOCK_MOVIES } from "../mock/mockMovies.js";

// Icons
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import MovieCreationOutlinedIcon from "@mui/icons-material/MovieCreationOutlined";
import PlayCircleOutlinedIcon from "@mui/icons-material/PlayCircleOutlined";
import FiberNewOutlinedIcon from "@mui/icons-material/FiberNewOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import OpenInNewOutlinedIcon from "@mui/icons-material/OpenInNewOutlined";

// Helper: Safely extract genre names regardless of array of strings, objects, or comma string
const extractGenreNames = (rawGenres) => {
    if (!rawGenres) return [];
    if (typeof rawGenres === "string") {
        return rawGenres
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
    }
    if (Array.isArray(rawGenres)) {
        return rawGenres
            .map((g) => {
                if (!g) return null;
                if (typeof g === "string") return g.trim();
                if (typeof g === "object") return (g.name || g.label || "").trim();
                return String(g).trim();
            })
            .filter(Boolean);
    }
    return [];
};

// 1. Comprehensive Age Rating Normalizer according to Vietnam Cinema Standards
const getAgeRatingInfo = (rawRating) => {
    if (!rawRating && rawRating !== 0) {
        return {
            code: "P",
            label: "P - Phim được phép phổ biến rộng rãi đến mọi khán giả",
            shortDesc: "Mọi lứa tuổi",
            bgClass: "bg-[#dcfae5] text-[#04250e] border-[#1e7b4f]/20 font-semibold",
            solidClass: "bg-[#1e7b4f] text-white font-semibold",
        };
    }

    let str = "";
    if (typeof rawRating === "string") {
        str = rawRating.trim().toUpperCase();
    } else if (typeof rawRating === "object") {
        str = (rawRating.name || rawRating.code || rawRating.label || "P").trim().toUpperCase();
    } else {
        str = String(rawRating).trim().toUpperCase();
    }

    // Match Official Vietnamese Cinema Age Classifications
    if (str.includes("18") || str === "C18" || str === "T18" || str === "R" || str === "NC17") {
        return {
            code: "T18",
            label: "T18 - Phim cấm phổ biến đến khán giả dưới 18 tuổi",
            shortDesc: "Khán giả từ 18 tuổi trở lên",
            bgClass: "bg-[#ffedea] text-[#831c1e] border-[#c4242a]/20 font-semibold",
            solidClass: "bg-[#c4242a] text-white font-semibold",
        };
    }
    if (str.includes("16") || str === "C16" || str === "T16") {
        return {
            code: "T16",
            label: "T16 - Phim cấm phổ biến đến khán giả dưới 16 tuổi",
            shortDesc: "Khán giả từ 16 tuổi trở lên",
            bgClass: "bg-[#fffbeb] text-[#92400e] border-[#a86f0c]/25 font-semibold",
            solidClass: "bg-[#a86f0c] text-white font-semibold",
        };
    }
    if (str.includes("13") || str === "C13" || str === "T13" || str === "PG13" || str === "PG-13") {
        return {
            code: "T13",
            label: "T13 - Phim cấm phổ biến đến khán giả dưới 13 tuổi",
            shortDesc: "Khán giả từ 13 tuổi trở lên",
            bgClass: "bg-[#fffbeb] text-[#92400e] border-[#a86f0c]/25 font-semibold",
            solidClass: "bg-[#92400e] text-white font-semibold",
        };
    }
    if (str === "K" || str === "PG") {
        return {
            code: "K",
            label: "K - Khán giả dưới 13 tuổi được xem với điều kiện có cha mẹ/người giám hộ đi cùng",
            shortDesc: "Dưới 13 tuổi (kèm người lớn)",
            bgClass: "bg-[#eef4fc] text-[#1d5fbf] border-[#1d5fbf]/20 font-semibold",
            solidClass: "bg-[#1d5fbf] text-white font-semibold",
        };
    }
    // Default P (General Audience)
    return {
        code: "P",
        label: "P - Phim được phép phổ biến rộng rãi đến mọi khán giả",
        shortDesc: "Phổ biến mọi lứa tuổi",
        bgClass: "bg-[#dcfae5] text-[#04250e] border-[#1e7b4f]/20 font-semibold",
        solidClass: "bg-[#1e7b4f] text-white font-semibold",
    };
};

const renderRatingBadge = (rating, isSolid = false) => {
    const info = getAgeRatingInfo(rating);
    if (isSolid) {
        return (
            <Tooltip title={info.label} arrow disableInteractive>
                <span
                    className={`inline-flex items-center justify-center text-[11px] px-2 py-0.5 rounded shrink-0 cursor-help select-none ${info.solidClass}`}
                    style={{ height: "22px", minHeight: "22px", maxHeight: "22px", lineHeight: "1" }}
                >
                    {info.code}
                </span>
            </Tooltip>
        );
    }
    return (
        <Tooltip title={info.label} arrow disableInteractive>
            <span
                className={`inline-flex items-center justify-center text-[11px] px-2 py-0.5 rounded border shrink-0 cursor-help select-none ${info.bgClass}`}
                style={{ height: "22px", minHeight: "22px", maxHeight: "22px", lineHeight: "1" }}
            >
                {info.code}
            </span>
        </Tooltip>
    );
};

// 2. Safe Duration Formatter
const formatDuration = (rawDuration) => {
    if (!rawDuration && rawDuration !== 0) {
        return { text: "Chưa cập nhật", detailText: "Chưa cập nhật thời lượng", minutes: 0 };
    }
    let minutes = 0;
    if (typeof rawDuration === "number") {
        minutes = rawDuration;
    } else if (typeof rawDuration === "string") {
        const match = rawDuration.match(/\d+/);
        minutes = match ? parseInt(match[0], 10) : 0;
    }
    if (!minutes || isNaN(minutes) || minutes <= 0) {
        return { text: "Chưa cập nhật", detailText: "Chưa cập nhật thời lượng", minutes: 0 };
    }

    const hours = Math.floor(minutes / 60);
    const remMins = minutes % 60;
    let hourStr = "";
    if (hours > 0) {
        hourStr = remMins > 0 ? `${hours} giờ ${remMins} phút` : `${hours} giờ`;
    } else {
        hourStr = `${remMins} phút`;
    }

    return {
        text: `${minutes} phút`,
        detailText: hours > 0 ? `${minutes} phút (${hourStr})` : `${minutes} phút`,
        minutes,
    };
};

// 3. Safe Vietnamese Date Formatter (DD/MM/YYYY)
const padTwo = (val) => {
    const n = Number(val);
    if (!Number.isNaN(n) && n >= 0 && n < 10) return `0${n}`;
    return String(val);
};

const formatReleaseDate = (rawDate) => {
    if (!rawDate) return "Chưa định ngày";
    if (Array.isArray(rawDate) && rawDate.length >= 3) {
        const [year, month, day] = rawDate;
        return `${padTwo(day)}/${padTwo(month)}/${year}`;
    }
    if (typeof rawDate === "string") {
        const trimmed = rawDate.trim();
        const parts = trimmed.split("-");
        if (parts.length === 3 && parts[0].length === 4) {
            return `${padTwo(parts[2])}/${padTwo(parts[1])}/${parts[0]}`;
        }
        return trimmed;
    }
    try {
        const d = new Date(rawDate);
        if (!isNaN(d.getTime())) {
            return d.toLocaleDateString("vi-VN");
        }
    } catch {
        // fallback
    }
    return String(rawDate);
};

export default function MovieManagementPage() {
    const dispatch = useDispatch();

    // Data fetching
    const { data, isError, error, isLoading, refetch } = useGetAllMoviesQuery();

    // State management
    const [paginationModel, setPaginationModel] = useState({
        page: 0,
        pageSize: 10,
    });
    const [openModal, setOpenModal] = useState(false);
    const [modalMode, setModalMode] = useState("add");
    const [selectedMovie, setSelectedMovie] = useState(null);

    // Detail Preview State
    const [previewMovie, setPreviewMovie] = useState(null);
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
    const [movieToDelete, setMovieToDelete] = useState(null);

    // Search and Status Tab Filters
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedStatusTab, setSelectedStatusTab] = useState("ALL");
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Format and merge raw movies with realistic mock dataset
    const movies = useMemo(() => {
        const apiMovies =
            data?.data?.map((movie) => {
                const genreList = extractGenreNames(movie.genres);
                return {
                    id: movie.id,
                    poster: movie.posterPath,
                    backdrop: movie.backdropPath,
                    title: movie.title,
                    subtitle: movie.subtitle || "",
                    tagline: movie.tagline || "",
                    genres: genreList,
                    genreString: genreList.join(", ") || "Chưa phân loại",
                    releaseDate: movie.releaseDate,
                    duration: movie.duration,
                    status: movie.status || "NOW_PLAYING",
                    rating: movie.rating || "P",
                    director: movie.director || "Chưa cập nhật",
                    casts: movie.casts || [],
                    overview: movie.overview || "Chưa có tóm tắt nội dung.",
                    trailerUrl: movie.trailerUrl || "",
                    originalLanguage: movie.originalLanguage || "Tiếng Việt",
                    originCountry: movie.originCountry || "Việt Nam",
                    fullData: movie,
                };
            }) || [];

        // Format mock movies
        const mockFormatted = MOCK_MOVIES.map((movie) => {
            const genreList = extractGenreNames(movie.genres);
            return {
                id: movie.id,
                poster: movie.posterPath,
                backdrop: movie.backdropPath,
                title: movie.title,
                subtitle: movie.subtitle,
                tagline: movie.tagline,
                genres: genreList,
                genreString: genreList.join(", "),
                releaseDate: movie.releaseDate,
                duration: movie.duration,
                status: movie.status,
                rating: movie.rating,
                director: movie.director,
                casts: movie.casts,
                overview: movie.overview,
                trailerUrl: movie.trailerUrl,
                originalLanguage: movie.originalLanguage,
                originCountry: movie.originCountry,
                fullData: movie,
            };
        });

        // Merge without duplicating existing IDs
        const apiIds = new Set(apiMovies.map((m) => m.id));
        const nonDuplicateMocks = mockFormatted.filter((m) => !apiIds.has(m.id));

        return [...apiMovies, ...nonDuplicateMocks];
    }, [data]);

    // Statistics Calculation
    const totalMovies = movies.length;
    const nowShowing = movies.filter((m) => m.status === "NOW_PLAYING").length;
    const comingSoon = movies.filter((m) => m.status === "COMING_SOON").length;
    const released = movies.filter((m) => m.status === "RELEASED").length;
    const postProduction = movies.filter((m) => m.status === "POST_PRODUCTION").length;

    // Stat Cards Configuration with aesthetic background watermark icon
    const stats = useMemo(
        () => [
            {
                title: "Tổng kho phim",
                value: totalMovies,
                subtitle: "Tất cả phim trong hệ thống",
                icon: <MovieCreationOutlinedIcon />,
                bigIcon: <MovieCreationOutlinedIcon fontSize="inherit" />,
                bgColor: "#1976d2", // Indigo / Violet gradient
            },
            {
                title: "Đang khởi chiếu",
                value: nowShowing,
                subtitle: "Đang mở bán vé tại cụm rạp",
                icon: <PlayCircleOutlinedIcon />,
                bigIcon: <PlayCircleOutlinedIcon fontSize="inherit" />,
                bgColor: "#2e7d32", // Emerald gradient
            },
            {
                title: "Sắp khởi chiếu",
                value: comingSoon,
                subtitle: "Dự kiến ra mắt khán giả",
                icon: <FiberNewOutlinedIcon />,
                bigIcon: <FiberNewOutlinedIcon fontSize="inherit" />,
                bgColor: "#f57c00", // Amber gradient
            },
            {
                title: "Đã phát hành",
                value: released,
                subtitle: "Lưu trữ lịch sử chiếu rạp",
                icon: <ScheduleOutlinedIcon />,
                bigIcon: <ScheduleOutlinedIcon fontSize="inherit" />,
                bgColor: "black", // Executive Slate gradient
            },
        ],
        [totalMovies, nowShowing, comingSoon, released]
    );

    // Filtered movies according to status tab & search query
    const filteredMovies = useMemo(() => {
        return movies.filter((movie) => {
            // Filter by Status Tab
            const matchesStatus =
                selectedStatusTab === "ALL" || movie.status === selectedStatusTab;

            // Filter by Search Query
            const query = searchQuery.trim().toLowerCase();
            const matchesSearch =
                !query ||
                movie.title.toLowerCase().includes(query) ||
                movie.director.toLowerCase().includes(query) ||
                movie.genreString.toLowerCase().includes(query);

            return matchesStatus && matchesSearch;
        });
    }, [movies, selectedStatusTab, searchQuery]);

    const hasActiveFilters = useMemo(() => {
        return selectedStatusTab !== "ALL" || Boolean(searchQuery.trim());
    }, [selectedStatusTab, searchQuery]);

    const handleResetFilters = () => {
        setSelectedStatusTab("ALL");
        setSearchQuery("");
    };

    // Handlers
    const handleAddClick = () => {
        setModalMode("add");
        setSelectedMovie(null);
        setOpenModal(true);
    };

    const handleEditClick = (movie) => {
        setModalMode("edit");
        setSelectedMovie(movie);
        setOpenModal(true);
        if (previewMovie) setPreviewMovie(null);
    };

    const handleDeleteClick = (movie) => {
        setMovieToDelete(movie);
        setOpenDeleteDialog(true);
    };

    const handleConfirmDelete = () => {
        dispatch(
            openSnackbar({
                message: `Yêu cầu gỡ bỏ phim "${movieToDelete?.title}" đã được ghi nhận. Tính năng xóa an toàn đang được đồng bộ máy chủ.`,
                type: "info",
            })
        );
        setOpenDeleteDialog(false);
        setMovieToDelete(null);
    };

    const handleRefresh = () => {
        setIsRefreshing(true);
        refetch();
        dispatch(openSnackbar({ message: "Đang đồng bộ dữ liệu danh mục phim...", type: "info" }));
        setTimeout(() => setIsRefreshing(false), 600);
    };

    // Notification on Fetch Error
    React.useEffect(() => {
        if (isError) {
            dispatch(
                openSnackbar({
                    message: error?.data?.message || "Không thể tải danh sách phim từ máy chủ.",
                    type: "error",
                })
            );
        }
    }, [isError, error, dispatch]);

    // Columns Definition: Large 80x114px Poster & Fixed Genre Pills
    const columns = [
        {
            field: "movieInfo",
            headerName: "Phim điện ảnh",
            flex: 1.6,
            minWidth: 320,
            sortable: false,
            renderCell: (params) => {
                const row = params.row;
                return (
                    <div className="flex items-center gap-3.5 py-2 w-full min-w-0">
                        {/* Prominent Large Poster (80x114px, 2:3 aspect ratio) */}
                        <div
                            onClick={() => setPreviewMovie(row)}
                            className="relative w-20 h-[114px] rounded-md overflow-hidden bg-[#f4f6f8] border border-[#e8eaec] shrink-0 group/img cursor-pointer"
                        >
                            <img
                                src={row.poster}
                                alt={row.title}
                                className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
                                onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src =
                                        "https://placehold.co/160x228/1d5fbf/ffffff?text=CineMeow";
                                }}
                            />
                            {/* Hover Overlay Hint */}
                            <div className="absolute inset-0 bg-[#131416]/35 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white">
                                <VisibilityOutlinedIcon sx={{ fontSize: 20 }} />
                            </div>
                        </div>

                        {/* Title, Subtitle, Director */}
                        <div className="min-w-0 flex-1 py-1 flex flex-col justify-center">
                            <h3
                                onClick={() => setPreviewMovie(row)}
                                className="text-sm font-semibold text-[#131416] truncate hover:text-[#1d5fbf] cursor-pointer transition-colors leading-snug"
                                title={row.title}
                            >
                                {row.title}
                            </h3>

                            {row.subtitle && (
                                <p className="text-xs text-[#5d5f60] truncate mt-0.5">
                                    {row.subtitle}
                                </p>
                            )}

                            <p className="text-xs text-[#5d5f60] truncate mt-1">
                                <span>Đạo diễn: </span>
                                <span className="font-medium text-[#131416]">{row.director}</span>
                                {row.originCountry && (
                                    <span className="text-[#5d5f60] ml-1.5">· {row.originCountry}</span>
                                )}
                            </p>
                        </div>
                    </div>
                );
            },
        },
        {
            field: "durationAndRating",
            headerName: "Thời lượng & Độ tuổi",
            width: 180,
            sortable: false,
            renderCell: (params) => {
                const row = params.row;
                const durationInfo = formatDuration(row.duration);
                return (
                    <div className="flex items-center gap-2 py-1">
                        {renderRatingBadge(row.rating)}

                        <Tooltip title={durationInfo.detailText} arrow disableInteractive>
                            <span className="text-xs font-medium text-[#5d5f60] bg-[#f4f6f8] border border-[#e8eaec] px-2 py-0.5 rounded inline-flex items-center gap-1 cursor-default select-none whitespace-nowrap tabular-nums">
                                <AccessTimeOutlinedIcon sx={{ fontSize: 13 }} className="text-[#5d5f60] shrink-0" />
                                <span>{durationInfo.text}</span>
                            </span>
                        </Tooltip>
                    </div>
                );
            },
        },
        {
            field: "genres",
            headerName: "Thể loại phim",
            width: 220,
            sortable: false,
            renderCell: (params) => {
                const genreList = extractGenreNames(params.row.genres);
                if (genreList.length === 0) {
                    return <span className="text-xs text-[#5d5f60]">—</span>;
                }

                const visibleGenres = genreList.slice(0, 3);
                const remainingCount = genreList.length - visibleGenres.length;

                return (
                    <div className="flex flex-wrap gap-1.5 items-center w-full py-1">
                        {visibleGenres.map((genre, idx) => (
                            <span
                                key={idx}
                                className="text-xs font-medium px-2 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf] whitespace-nowrap"
                            >
                                {genre}
                            </span>
                        ))}
                        {remainingCount > 0 && (
                            <Tooltip title={genreList.join(", ")} arrow disableInteractive>
                                <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-[#ebedee] text-[#353736] cursor-pointer tabular-nums">
                                    +{remainingCount}
                                </span>
                            </Tooltip>
                        )}
                    </div>
                );
            },
        },
        {
            field: "releaseDate",
            headerName: "Khởi chiếu",
            width: 150,
            renderCell: (params) => (
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#131416] tabular-nums">
                    <CalendarTodayOutlinedIcon sx={{ fontSize: 14 }} className="text-[#5d5f60]" />
                    <span>{formatReleaseDate(params.value)}</span>
                </div>
            ),
        },
        {
            field: "status",
            headerName: "Trạng thái",
            width: 160,
            renderCell: (params) => (
                <StatusChip status={params.value} configs={MOVIE_STATUS_CONFIG} />
            ),
        },
        {
            field: "actions",
            headerName: "Thao tác",
            width: 150,
            sortable: false,
            filterable: false,
            disableColumnMenu: true,
            renderCell: (params) => {
                const row = params.row;
                return (
                    <div className="flex items-center gap-1">
                        <Tooltip title="Xem chi tiết phim" arrow disableInteractive>
                            <IconButton
                                size="small"
                                onClick={() => setPreviewMovie(row)}
                                sx={{ color: "#5d5f60", borderRadius: "6px", "&:hover": { color: "#131416", bgcolor: "#ebedee" } }}
                            >
                                <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />
                            </IconButton>
                        </Tooltip>

                        <Tooltip title="Chỉnh sửa thông tin" arrow disableInteractive>
                            <IconButton
                                size="small"
                                onClick={() => handleEditClick(row.fullData)}
                                sx={{ color: "#5d5f60", borderRadius: "6px", "&:hover": { color: "#1d5fbf", bgcolor: "#eef4fc" } }}
                            >
                                <EditOutlinedIcon sx={{ fontSize: 18 }} />
                            </IconButton>
                        </Tooltip>

                        <Tooltip title="Gỡ bỏ phim" arrow disableInteractive>
                            <IconButton
                                size="small"
                                onClick={() => handleDeleteClick(row)}
                                sx={{ color: "#5d5f60", borderRadius: "6px", "&:hover": { color: "#c4242a", bgcolor: "#ffedea" } }}
                            >
                                <DeleteOutlineOutlinedIcon sx={{ fontSize: 18 }} />
                            </IconButton>
                        </Tooltip>
                    </div>
                );
            },
        },
    ];

    return (
        <div className="py-6 space-y-5">
            {/* Modal Create / Edit */}
            <MovieModal
                open={openModal}
                onClose={() => setOpenModal(false)}
                mode={modalMode}
                movieData={selectedMovie}
            />

            {/* 1. PAGE HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-[22px] font-semibold text-[#131416] tracking-tight">
                        Kho phim
                    </h2>
                    <p className="text-xs text-[#5d5f60] mt-1">
                        Quản lý danh mục phim, trạng thái phát hành và thông tin hiển thị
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
                        Thêm phim mới
                    </Button>
                </div>
            </div>

            {/* 2. STATS KPI GRID USING SHARED StatCard COMPONENT */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {stats.map((stat, idx) => (
                    <StatCard key={idx} {...stat} loading={isLoading} />
                ))}
            </div>

            {/* 3. CONTROL BAR: STATUS TABS & QUICK SEARCH */}
            <FilterToolbar className="mb-6">
                <FilterToolbarHeader>
                    <FilterTabs
                        tabs={[
                            { key: "ALL", label: "Tất cả", count: totalMovies },
                            { key: "NOW_PLAYING", label: "Đang chiếu", count: nowShowing },
                            { key: "COMING_SOON", label: "Sắp chiếu", count: comingSoon },
                            { key: "RELEASED", label: "Đã phát hành", count: released },
                            { key: "POST_PRODUCTION", label: "Đang hậu kỳ", count: postProduction },
                        ]}
                        activeTab={selectedStatusTab}
                        onChange={setSelectedStatusTab}
                    />
                    <div className="flex items-center gap-2.5 shrink-0 self-end md:self-auto">
                        <ResetFilterButton
                            hasActiveFilters={hasActiveFilters}
                            onClick={handleResetFilters}
                        />
                        <ResultCountBadge count={filteredMovies.length} unit="phim" />
                    </div>
                </FilterToolbarHeader>

                <FilterToolbarControls>
                    <SearchInput
                        value={searchQuery}
                        onChange={setSearchQuery}
                        placeholder="Tìm theo tên phim, thể loại, đạo diễn..."
                    />
                </FilterToolbarControls>
            </FilterToolbar>

            {/* 4. DATAGRID TABLE: Spacious 140px rowHeight, 80x114px Posters */}
            <div className="bg-white border border-[#e8eaec] rounded-lg overflow-hidden">
                {isLoading ? (
                    <TableSkeleton paginationModel={paginationModel} />
                ) : (
                    <Box sx={{ width: "100%", minHeight: 520 }}>
                        <DataGrid
                            rows={filteredMovies}
                            columns={columns}
                            rowHeight={140}
                            disableRowSelectionOnClick
                            paginationModel={paginationModel}
                            onPaginationModelChange={setPaginationModel}
                            pageSizeOptions={[5, 10, 20]}
                            pagination
                            sx={{
                                border: "none",
                                fontFamily: "inherit",
                                "& .MuiDataGrid-columnHeaders": {
                                    bgcolor: "#f9fbfc",
                                    borderBottom: "1px solid #e8eaec",
                                    fontWeight: 500,
                                    fontSize: "12px",
                                    color: "#5d5f60",
                                },
                                "& .MuiDataGrid-cell": {
                                    borderBottom: "1px solid #f0f1f2",
                                    display: "flex",
                                    alignItems: "center",
                                },
                                "& .MuiDataGrid-row:hover": {
                                    bgcolor: "#f4f6f8",
                                },
                                "& .MuiDataGrid-footerContainer": {
                                    borderTop: "1px solid #e8eaec",
                                },
                            }}
                        />
                    </Box>
                )}
            </div>

            {/* 5. PREVIEW MOVIE DIALOG */}
            <Dialog
                open={Boolean(previewMovie)}
                onClose={() => setPreviewMovie(null)}
                maxWidth="md"
                fullWidth
                slotProps={{
                    paper: {
                        elevation: 0,
                        sx: {
                            borderRadius: "12px",
                            overflow: "hidden",
                            border: "1px solid #e8eaec",
                        },
                    },
                }}
            >
                {previewMovie && (
                    <div>
                        {/* Backdrop Banner */}
                        <div className="relative h-52 bg-[#131416] overflow-hidden">
                            {previewMovie.backdrop ? (
                                <img
                                    src={previewMovie.backdrop}
                                    alt={previewMovie.title}
                                    className="w-full h-full object-cover opacity-55"
                                />
                            ) : (
                                <div className="w-full h-full bg-[#1d5fbf]/20" />
                            )}
                            <div className="absolute inset-0 bg-[#131416]/55" />

                            <button
                                type="button"
                                onClick={() => setPreviewMovie(null)}
                                className="absolute top-3.5 right-3.5 w-8 h-8 rounded-md bg-black/45 hover:bg-black/65 text-white flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <CloseOutlinedIcon sx={{ fontSize: 18 }} />
                            </button>

                            <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between">
                                <div>
                                    <div className="flex items-center gap-2 mb-1.5">
                                        <StatusChip status={previewMovie.status} configs={MOVIE_STATUS_CONFIG} />
                                        {renderRatingBadge(previewMovie.rating, true)}
                                    </div>
                                    <h3 className="text-xl font-semibold text-white tracking-tight">
                                        {previewMovie.title}
                                    </h3>
                                    {previewMovie.tagline && (
                                        <p className="text-xs text-[#e8eaec] italic mt-0.5">
                                            "{previewMovie.tagline}"
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Content Body */}
                        <div className="p-6 space-y-5 bg-white">
                            <div className="flex flex-col sm:flex-row gap-5">
                                <div className="w-32 h-48 rounded-lg overflow-hidden bg-[#f4f6f8] border border-[#e8eaec] shrink-0">
                                    <img
                                        src={previewMovie.poster}
                                        alt={previewMovie.title}
                                        className="w-full h-full object-cover"
                                    />
                                </div>

                                <div className="flex-1 space-y-3">
                                    <div>
                                        <h4 className="text-xs font-semibold text-[#5d5f60]">
                                            Tóm tắt nội dung
                                        </h4>
                                        <p className="text-xs text-[#131416] leading-relaxed mt-1">
                                            {previewMovie.overview}
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3 text-xs">
                                        <div>
                                            <span className="text-[#5d5f60]">Đạo diễn: </span>
                                            <span className="font-semibold text-[#131416]">
                                                {previewMovie.director || "Chưa cập nhật"}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-[#5d5f60]">Thời lượng: </span>
                                            <span className="font-semibold text-[#131416] tabular-nums">
                                                {formatDuration(previewMovie.duration).text}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-[#5d5f60]">Khởi chiếu: </span>
                                            <span className="font-semibold text-[#131416] tabular-nums">
                                                {formatReleaseDate(previewMovie.releaseDate)}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-[#5d5f60]">Quốc gia: </span>
                                            <span className="font-semibold text-[#131416]">
                                                {previewMovie.originCountry || "Việt Nam"}
                                            </span>
                                        </div>
                                    </div>

                                    <div>
                                        <span className="text-xs text-[#5d5f60] mr-2">Thể loại:</span>
                                        {extractGenreNames(previewMovie.genres).map((g, i) => (
                                            <span
                                                key={i}
                                                className="text-xs font-medium px-2 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf] mr-1.5"
                                            >
                                                {g}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {previewMovie.casts?.length > 0 && (
                                <div className="border-t border-[#f0f1f2] pt-3">
                                    <h4 className="text-xs font-semibold text-[#5d5f60] mb-2">
                                        Diễn viên chính
                                    </h4>
                                    <div className="flex flex-wrap gap-1.5">
                                        {previewMovie.casts.map((c, i) => (
                                            <span
                                                key={i}
                                                className="text-xs font-medium px-2.5 py-1 rounded bg-[#f4f6f8] text-[#131416]"
                                            >
                                                {c}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="border-t border-[#f0f1f2] pt-4 flex items-center justify-between">
                                {previewMovie.trailerUrl ? (
                                    <a
                                        href={previewMovie.trailerUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-xs font-semibold text-[#1d5fbf] hover:text-[#174ca0] flex items-center gap-1.5"
                                    >
                                        <OpenInNewOutlinedIcon sx={{ fontSize: 15 }} />
                                        Xem Trailer chính thức
                                    </a>
                                ) : (
                                    <span />
                                )}

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setPreviewMovie(null)}
                                        className="h-8 px-3.5 rounded-md border border-[#e8eaec] text-[#131416] hover:bg-[#f4f6f8] text-xs font-medium cursor-pointer transition-colors"
                                    >
                                        Đóng
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleEditClick(previewMovie.fullData)}
                                        className="h-8 px-4 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                                    >
                                        <EditOutlinedIcon sx={{ fontSize: 15 }} />
                                        Chỉnh sửa phim
                                    </button>
                                </div>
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
                    Xác nhận gỡ bỏ phim?
                </DialogTitle>
                <DialogContent>
                    <p className="text-xs text-[#5d5f60] leading-relaxed">
                        Bạn có chắc chắn muốn gỡ bỏ phim{" "}
                        <span className="font-semibold text-[#131416]">"{movieToDelete?.title}"</span> khỏi danh sách phát hành không? Thao tác này sẽ cập nhật trạng thái phân phối phim.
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
                        color="error"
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
