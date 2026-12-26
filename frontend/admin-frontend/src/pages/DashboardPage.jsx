import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Select, MenuItem, Button } from "@mui/material";

// Material UI Icons
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import EventSeatOutlinedIcon from "@mui/icons-material/EventSeatOutlined";
import MovieOutlinedIcon from "@mui/icons-material/MovieOutlined";
import ArrowOutwardIcon from "@mui/icons-material/ArrowOutward";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import LiveTvOutlinedIcon from "@mui/icons-material/LiveTvOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import StarRateRoundedIcon from "@mui/icons-material/StarRateRounded";

// Recharts
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip,
    PieChart,
    Pie,
    Cell,
} from "recharts";

import { useGetAllMoviesQuery } from "../services/movieService.js";
import StatCard from "../components/OverviewStats/StatCard.jsx";

// --- CUSTOM RECHARTS TOOLTIP ---
const CustomChartTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-[#131416] text-white p-2.5 rounded-md border border-[#353736] text-xs space-y-1">
                <p className="font-semibold text-white border-b border-[#353736] pb-1">{label}</p>
                {payload.map((entry, index) => (
                    <div key={index} className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                            <span className="text-[#cdced1]">{entry.name}:</span>
                        </div>
                        <span className="font-semibold text-white tabular-nums">
                            {typeof entry.value === "number" && entry.name.includes("Doanh thu")
                                ? `${entry.value.toLocaleString("vi-VN")} ₫`
                                : `${entry.value.toLocaleString("vi-VN")} vé`}
                        </span>
                    </div>
                ))}
            </div>
        );
    }
    return null;
};

// --- DATASETS BY TIMEFRAME ---
const chartDataSets = {
    today: [
        { name: "09:00", revenue: 4200000, tickets: 42 },
        { name: "11:00", revenue: 6800000, tickets: 68 },
        { name: "13:00", revenue: 5100000, tickets: 50 },
        { name: "15:00", revenue: 8400000, tickets: 82 },
        { name: "17:00", revenue: 12500000, tickets: 118 },
        { name: "19:00", revenue: 19800000, tickets: 178 },
        { name: "21:00", revenue: 16400000, tickets: 145 },
        { name: "23:00", revenue: 7200000, tickets: 65 },
    ],
    week: [
        { name: "Thứ 2", revenue: 28400000, tickets: 285 },
        { name: "Thứ 3", revenue: 32100000, tickets: 320 },
        { name: "Thứ 4", revenue: 41500000, tickets: 410 },
        { name: "Thứ 5", revenue: 36800000, tickets: 360 },
        { name: "Thứ 6", revenue: 62400000, tickets: 615 },
        { name: "Thứ 7", revenue: 94200000, tickets: 920 },
        { name: "Chủ Nhật", revenue: 88500000, tickets: 870 },
    ],
    month: [
        { name: "Tuần 1", revenue: 265000000, tickets: 2600 },
        { name: "Tuần 2", revenue: 312000000, tickets: 3080 },
        { name: "Tuần 3", revenue: 345000000, tickets: 3420 },
        { name: "Tuần 4", revenue: 418000000, tickets: 4120 },
    ],
    year: [
        { name: "Q1", revenue: 3250000000, tickets: 32000 },
        { name: "Q2", revenue: 3840000000, tickets: 38100 },
        { name: "Q3", revenue: 4120000000, tickets: 40800 },
        { name: "Q4 (Dự kiến)", revenue: 4650000000, tickets: 45500 },
    ],
};

const formatBreakdownData = [
    { name: "IMAX Laser", value: 45, color: "#1d5fbf", revenue: "83.9M ₫" },
    { name: "2D Digital", value: 30, color: "#0e7490", revenue: "55.9M ₫" },
    { name: "3D Atmos", value: 15, color: "#a86f0c", revenue: "27.9M ₫" },
    { name: "VIP Suite", value: 10, color: "#1e7b4f", revenue: "18.6M ₫" },
];

const topMoviesFallback = [
    {
        title: "Dune: Part Two",
        genre: "Khoa học viễn tưởng, Hành động",
        revenue: "68.250.000 ₫",
        tickets: "642 vé",
        occupancy: 91.4,
        rating: 8.8,
        poster: "https://image.tmdb.org/t/p/w500/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg",
    },
    {
        title: "Mai (2024)",
        genre: "Tâm lý, Tình cảm",
        revenue: "54.800.000 ₫",
        tickets: "560 vé",
        occupancy: 88.2,
        rating: 8.2,
        poster: "https://image.tmdb.org/t/p/w500/kDp1vUBnMpe8ak4rjgl3cLELqjU.jpg",
    },
    {
        title: "Godzilla x Kong: The New Empire",
        genre: "Hành động, Quái thú",
        revenue: "38.450.000 ₫",
        tickets: "380 vé",
        occupancy: 79.5,
        rating: 7.9,
        poster: "https://image.tmdb.org/t/p/w500/tMefBSflR6PGQLv7WvFPpKLZkyk.jpg",
    },
    {
        title: "Kung Fu Panda 4",
        genre: "Hoạt hình, Hài hước",
        revenue: "24.950.000 ₫",
        tickets: "260 vé",
        occupancy: 72.8,
        rating: 7.7,
        poster: "https://image.tmdb.org/t/p/w500/fNtqD4jN5n6f85Vw8XqK4P1wW7y.jpg",
    },
];

const liveScreeningRooms = [
    {
        room: "Phòng IMAX Laser (P.01)",
        format: "IMAX Laser 3D",
        movie: "Dune: Part Two",
        time: "19:30 - 22:15",
        seatsBooked: 286,
        totalSeats: 300,
        status: "screening",
        statusText: "Đang chiếu",
    },
    {
        room: "Phòng ScreenX (P.02)",
        format: "ScreenX 270°",
        movie: "Godzilla x Kong",
        time: "20:00 - 22:00",
        seatsBooked: 198,
        totalSeats: 220,
        status: "screening",
        statusText: "Đang chiếu",
    },
    {
        room: "Phòng VIP Atmos (P.03)",
        format: "Dolby Atmos VIP",
        movie: "Mai (2024)",
        time: "21:15 - 23:25",
        seatsBooked: 78,
        totalSeats: 90,
        status: "upcoming",
        statusText: "Sắp chiếu",
    },
    {
        room: "Phòng Standard (P.04)",
        format: "2D Digital",
        movie: "Kung Fu Panda 4",
        time: "20:30 - 22:05",
        seatsBooked: 142,
        totalSeats: 160,
        status: "screening",
        statusText: "Đang chiếu",
    },
];

export default function DashboardPage() {
    const navigate = useNavigate();
    const [timeframe, setTimeframe] = useState("week");
    const [chartMode, setChartMode] = useState("revenue");
    const [selectedCluster, setSelectedCluster] = useState("all");
    const [isRefreshing, setIsRefreshing] = useState(false);

    const { data: moviesApiData } = useGetAllMoviesQuery();

    const topMovies = useMemo(() => {
        if (moviesApiData?.data && moviesApiData.data.length > 0) {
            return moviesApiData.data.slice(0, 4).map((m, idx) => ({
                title: m.title || "Phim điện ảnh",
                genre: m.genres?.map((g) => g.name).join(", ") || "Điện ảnh",
                revenue: `${(50000000 - idx * 8000000).toLocaleString("vi-VN")} ₫`,
                tickets: `${(520 - idx * 75).toLocaleString("vi-VN")} vé`,
                occupancy: Math.max(70, 92 - idx * 5),
                rating: m.rating || 8.5,
                poster: m.posterPath || topMoviesFallback[idx]?.poster,
            }));
        }
        return topMoviesFallback;
    }, [moviesApiData]);

    const activeChartData = chartDataSets[timeframe] || chartDataSets.week;

    // Preserved StatCard configuration as requested
    const stats = useMemo(
        () => [
            {
                title: "Doanh thu phòng vé",
                value:
                    timeframe === "today"
                        ? "48.250.000 ₫"
                        : timeframe === "month"
                        ? "1.248.500.000 ₫"
                        : timeframe === "year"
                        ? "14.850.000.000 ₫"
                        : "383.900.000 ₫",
                subtitle: "+14.8% so với kỳ trước",
                icon: <TrendingUpOutlinedIcon fontSize="medium" />,
                bigIcon: <TrendingUpOutlinedIcon fontSize="inherit" />,
                bgColor: "#1976d2",
            },
            {
                title: "Tổng số vé bán ra",
                value:
                    timeframe === "today"
                        ? "462 vé"
                        : timeframe === "month"
                        ? "12.350 vé"
                        : timeframe === "year"
                        ? "146.200 vé"
                        : "3.780 vé",
                subtitle: "+8.2% (bình quân 101k / vé)",
                icon: <ConfirmationNumberOutlinedIcon fontSize="medium" />,
                bigIcon: <ConfirmationNumberOutlinedIcon fontSize="inherit" />,
                bgColor: "#0284c7",
            },
            {
                title: "Tỷ lệ lấp đầy ghế",
                value: "78.6%",
                subtitle: "+5.4% (giờ vàng đạt 94.2%)",
                icon: <EventSeatOutlinedIcon fontSize="medium" />,
                bigIcon: <EventSeatOutlinedIcon fontSize="inherit" />,
                bgColor: "#2e7d32",
            },
            {
                title: "Suất chiếu vận hành",
                value: "36 / 42 suất",
                subtitle: "8 phòng chiếu đang hoạt động (100%)",
                icon: <MovieOutlinedIcon fontSize="medium" />,
                bigIcon: <MovieOutlinedIcon fontSize="inherit" />,
                bgColor: "#f57c00",
            },
        ],
        [timeframe]
    );

    const handleRefresh = () => {
        setIsRefreshing(true);
        setTimeout(() => setIsRefreshing(false), 600);
    };

    const primaryDataColor = chartMode === "revenue" ? "#1d5fbf" : "#1e7b4f";

    return (
        <div className="py-6 space-y-6">
            {/* 1. PAGE TITLE & FILTERS */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <h2 className="text-[22px] font-semibold text-[#131416] tracking-tight">
                            Tổng quan vận hành cụm rạp
                        </h2>
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#dcfae5] text-[#04250e] text-xs font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#1e7b4f]" />
                            Trực tuyến
                        </span>
                    </div>
                    <p className="text-xs text-[#5d5f60] mt-1">
                        Giám sát hiệu suất phòng vé, tỷ lệ lấp đầy ghế và hoạt động phòng chiếu
                    </p>
                </div>

                {/* Filters & Refresh */}
                <div className="flex items-center gap-2 flex-wrap">
                    <Select
                        value={selectedCluster}
                        onChange={(e) => setSelectedCluster(e.target.value)}
                        size="small"
                        sx={{
                            backgroundColor: "#ffffff",
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: 500,
                            color: "#131416",
                            height: "32px",
                            "& .MuiOutlinedInput-notchedOutline": { borderColor: "#e8eaec" },
                            "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#cdced1" },
                        }}
                    >
                        <MenuItem value="all">Tất cả cụm rạp</MenuItem>
                        <MenuItem value="landmark">CineMeow Landmark 81</MenuItem>
                        <MenuItem value="royal">CineMeow Royal City</MenuItem>
                        <MenuItem value="crescent">CineMeow Crescent Mall</MenuItem>
                    </Select>

                    <Select
                        value={timeframe}
                        onChange={(e) => setTimeframe(e.target.value)}
                        size="small"
                        sx={{
                            backgroundColor: "#ffffff",
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: 500,
                            color: "#131416",
                            height: "32px",
                            "& .MuiOutlinedInput-notchedOutline": { borderColor: "#e8eaec" },
                            "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#cdced1" },
                        }}
                    >
                        <MenuItem value="today">Hôm nay</MenuItem>
                        <MenuItem value="week">7 ngày qua</MenuItem>
                        <MenuItem value="month">Tháng này</MenuItem>
                        <MenuItem value="year">Năm 2026</MenuItem>
                    </Select>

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
                            backgroundColor: "#ffffff",
                            color: "#131416",
                            "&:hover": { borderColor: "#cdced1", backgroundColor: "#f4f6f8" },
                        }}
                    >
                        Làm mới
                    </Button>
                </div>
            </div>

            {/* 2. STATS ROW (4 STAT CARDS - PRESERVED) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((stat, idx) => (
                    <StatCard key={idx} {...stat} loading={isRefreshing} />
                ))}
            </div>

            {/* 3. MAIN CHARTS ROW (REVENUE TREND + FORMAT BREAKDOWN) */}
            <div className="grid grid-cols-12 gap-5">
                {/* 3.1 Main Trend Chart (8 Columns) */}
                <div className="col-span-12 lg:col-span-8 bg-white rounded-lg border border-[#e8eaec] p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#f0f1f2] pb-3">
                        <div>
                            <h3 className="text-base font-semibold text-[#131416]">
                                Xu hướng doanh số & lượng vé
                            </h3>
                            <p className="text-xs text-[#5d5f60] mt-0.5">
                                {timeframe === "today" ? "Biến động theo khung giờ trong ngày" : "Tổng hợp doanh thu bán vé và số lượng vé phát hành"}
                            </p>
                        </div>

                        {/* Underline Series Switcher */}
                        <div className="flex items-center gap-4 self-start sm:self-auto">
                            <button
                                type="button"
                                onClick={() => setChartMode("revenue")}
                                className={`pb-1.5 text-xs border-b-2 transition-colors cursor-pointer ${
                                    chartMode === "revenue"
                                        ? "border-[#1d5fbf] text-[#131416] font-semibold"
                                        : "border-transparent text-[#5d5f60] hover:text-[#131416] font-medium"
                                }`}
                            >
                                Doanh thu (₫)
                            </button>
                            <button
                                type="button"
                                onClick={() => setChartMode("tickets")}
                                className={`pb-1.5 text-xs border-b-2 transition-colors cursor-pointer ${
                                    chartMode === "tickets"
                                        ? "border-[#1e7b4f] text-[#131416] font-semibold"
                                        : "border-transparent text-[#5d5f60] hover:text-[#131416] font-medium"
                                }`}
                            >
                                Lượng vé
                            </button>
                        </div>
                    </div>

                    <div className="h-[260px] w-full pt-1">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={activeChartData} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                                <CartesianGrid stroke="#f0f1f2" vertical={false} />
                                <XAxis
                                    dataKey="name"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: "#5d5f60", fontSize: 12 }}
                                />
                                <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: "#5d5f60", fontSize: 11 }}
                                    tickFormatter={(val) =>
                                        chartMode === "revenue"
                                            ? val >= 1000000
                                                ? `${(val / 1000000).toFixed(0)}M`
                                                : `${val / 1000}k`
                                            : val
                                    }
                                />
                                <Tooltip content={<CustomChartTooltip />} />
                                <Area
                                    type="linear"
                                    dataKey={chartMode}
                                    name={chartMode === "revenue" ? "Doanh thu" : "Số vé"}
                                    stroke={primaryDataColor}
                                    strokeWidth={2}
                                    fill={primaryDataColor}
                                    fillOpacity={0.08}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Flat divider summary strip */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#f0f1f2] pt-3 border-t border-[#f0f1f2] text-xs">
                        <div className="py-1 sm:pr-4">
                            <span className="text-[#5d5f60] block">Đỉnh điểm doanh số</span>
                            <span className="font-semibold text-[#131416] text-sm tabular-nums mt-0.5 block">
                                Thứ Bảy (94.2M ₫)
                            </span>
                        </div>
                        <div className="py-1 sm:px-4">
                            <span className="text-[#5d5f60] block">Khung giờ cao điểm</span>
                            <span className="font-semibold text-[#131416] text-sm tabular-nums mt-0.5 block">
                                19:00 - 21:30
                            </span>
                        </div>
                        <div className="py-1 sm:pl-4">
                            <span className="text-[#5d5f60] block">Bình quân ngày</span>
                            <span className="font-semibold text-[#131416] text-sm tabular-nums mt-0.5 block">
                                54.8M ₫ / ngày
                            </span>
                        </div>
                    </div>
                </div>

                {/* 3.2 Format Breakdown Donut Chart (4 Columns) */}
                <div className="col-span-12 lg:col-span-4 bg-white rounded-lg border border-[#e8eaec] p-5 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between">
                            <h3 className="text-base font-semibold text-[#131416]">
                                Định dạng phòng chiếu
                            </h3>
                            <span className="text-xs font-medium text-[#5d5f60] bg-[#f4f6f8] px-2 py-0.5 rounded">
                                Thị phần
                            </span>
                        </div>
                        <p className="text-xs text-[#5d5f60] mt-0.5">
                            Cơ cấu doanh thu theo công nghệ trình chiếu
                        </p>
                    </div>

                    <div className="relative h-[180px] w-full my-2 flex items-center justify-center">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={formatBreakdownData}
                                    innerRadius={56}
                                    outerRadius={78}
                                    paddingAngle={3}
                                    dataKey="value"
                                >
                                    {formatBreakdownData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    formatter={(val, name) => [`${val}%`, name]}
                                    contentStyle={{
                                        backgroundColor: "#131416",
                                        borderRadius: "6px",
                                        border: "1px solid #353736",
                                        color: "#ffffff",
                                        fontSize: "12px",
                                    }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="text-2xl font-semibold text-[#131416] tabular-nums leading-none">
                                45%
                            </span>
                            <span className="text-[11px] text-[#5d5f60] font-medium mt-1">
                                IMAX dẫn đầu
                            </span>
                        </div>
                    </div>

                    <div className="space-y-2 pt-3 border-t border-[#f0f1f2]">
                        {formatBreakdownData.map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between text-xs">
                                <div className="flex items-center gap-2">
                                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: item.color }} />
                                    <span className="font-medium text-[#131416]">{item.name}</span>
                                </div>
                                <div className="flex items-center gap-3 tabular-nums">
                                    <span className="text-[#5d5f60]">{item.revenue}</span>
                                    <span className="font-semibold text-[#131416] w-9 text-right">{item.value}%</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* 4. BOTTOM SECTION: TOP MOVIES & LIVE SCREENING ROOMS */}
            <div className="grid grid-cols-12 gap-5">
                {/* 4.1 Top Performing Movies (7 Columns) */}
                <div className="col-span-12 lg:col-span-7 bg-white rounded-lg border border-[#e8eaec] p-5 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-[#f0f1f2]">
                        <div>
                            <h3 className="text-base font-semibold text-[#131416]">
                                Top phim doanh số cao
                            </h3>
                            <p className="text-xs text-[#5d5f60] mt-0.5">
                                Tác phẩm dẫn đầu doanh thu và lượng vé phát hành
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => navigate("/movies")}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1d5fbf] hover:text-[#174ca0] transition-colors cursor-pointer"
                        >
                            <span>Xem kho phim</span>
                            <ArrowOutwardIcon sx={{ fontSize: 14 }} />
                        </button>
                    </div>

                    <div className="divide-y divide-[#f0f1f2]">
                        {topMovies.map((movie, idx) => (
                            <div
                                key={idx}
                                className="flex items-center justify-between py-2.5 first:pt-1 last:pb-1 gap-3 group"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <span className="w-5 text-xs font-medium text-[#5d5f60] tabular-nums shrink-0 text-center">
                                        {idx + 1}
                                    </span>
                                    <img
                                        src={movie.poster}
                                        alt={movie.title}
                                        className="w-10 h-14 rounded object-cover shrink-0 border border-[#e8eaec]"
                                        onError={(e) => {
                                            e.target.src = "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=500&auto=format&fit=crop";
                                        }}
                                    />
                                    <div className="min-w-0">
                                        <h4 className="font-semibold text-[#131416] text-sm truncate group-hover:text-[#1d5fbf] transition-colors">
                                            {movie.title}
                                        </h4>
                                        <p className="text-xs text-[#5d5f60] truncate mt-0.5">{movie.genre}</p>
                                        <div className="flex items-center gap-2 text-xs text-[#5d5f60] mt-0.5 tabular-nums">
                                            <span className="inline-flex items-center gap-0.5 text-[#92400e] font-medium">
                                                <StarRateRoundedIcon sx={{ fontSize: 14 }} />
                                                {movie.rating}
                                            </span>
                                            <span>·</span>
                                            <span>Lấp đầy {movie.occupancy}%</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="text-right shrink-0 tabular-nums">
                                    <div className="font-semibold text-[#131416] text-sm">
                                        {movie.revenue}
                                    </div>
                                    <div className="text-xs text-[#5d5f60]">
                                        {movie.tickets}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* 4.2 Live Theater Room Status (5 Columns) */}
                <div className="col-span-12 lg:col-span-5 bg-white rounded-lg border border-[#e8eaec] p-5 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-[#f0f1f2]">
                        <div>
                            <h3 className="text-base font-semibold text-[#131416]">
                                Phòng chiếu đang vận hành
                            </h3>
                            <p className="text-xs text-[#5d5f60] mt-0.5">
                                Trạng thái phòng máy và suất chiếu tức thời
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => navigate("/showtimes")}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1d5fbf] hover:text-[#174ca0] transition-colors cursor-pointer"
                        >
                            <span>Lịch chiếu</span>
                            <ArrowOutwardIcon sx={{ fontSize: 14 }} />
                        </button>
                    </div>

                    <div className="divide-y divide-[#f0f1f2]">
                        {liveScreeningRooms.map((room, idx) => {
                            const pct = Math.round((room.seatsBooked / room.totalSeats) * 100);
                            return (
                                <div key={idx} className="py-3 first:pt-1 last:pb-1 space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <LiveTvOutlinedIcon sx={{ fontSize: 16 }} className="text-[#1d5fbf] shrink-0" />
                                            <span className="font-semibold text-xs text-[#131416] truncate">
                                                {room.room}
                                            </span>
                                        </div>
                                        <span
                                            className={`px-2 py-0.5 rounded text-[11px] font-medium shrink-0 ${
                                                room.status === "screening"
                                                    ? "bg-[#dcfae5] text-[#04250e]"
                                                    : "bg-[#fffbeb] text-[#92400e]"
                                            }`}
                                        >
                                            {room.statusText}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between text-xs text-[#5d5f60]">
                                        <span className="font-medium text-[#131416] truncate max-w-[180px]">
                                            {room.movie}
                                        </span>
                                        <span className="flex items-center gap-1 tabular-nums">
                                            <AccessTimeOutlinedIcon sx={{ fontSize: 12 }} />
                                            {room.time}
                                        </span>
                                    </div>

                                    <div className="space-y-1 pt-0.5">
                                        <div className="flex items-center justify-between text-[11px] text-[#5d5f60]">
                                            <span>Ghế đã đặt</span>
                                            <span className="font-medium text-[#131416] tabular-nums">
                                                {room.seatsBooked} / {room.totalSeats} ({pct}%)
                                            </span>
                                        </div>
                                        <div className="w-full h-1.5 rounded-full bg-[#ebedee] overflow-hidden">
                                            <div
                                                className="h-full bg-[#1d5fbf] rounded-full"
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
