import React, { useEffect, useState, useMemo } from "react";
import {
    Dialog,
    TextField,
    Select,
    MenuItem,
    FormControl,
    InputLabel,
    FormHelperText,
    Autocomplete,
    CircularProgress,
} from "@mui/material";
import { Controller, useForm, useWatch } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useDispatch } from "react-redux";
import dayjs from "dayjs";

// Material Icons
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import MovieCreationOutlinedIcon from "@mui/icons-material/MovieCreationOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";
import QrCode2OutlinedIcon from "@mui/icons-material/QrCode2Outlined";

// Services, Redux & Constants
import { useGetAllCinemasQuery, useGetRoomsQuery } from "../../services/cinemaService.js";
import { useGetAllMoviesQuery } from "../../services/movieService.js";
import { useCreateShowtimeMutation, useUpdateShowtimeMutation } from "../../services/showtimeService.js";
import { openSnackbar } from "../../redux/slices/snackbarSlice.js";
import useFormServerErrors from "../../hooks/useFormServerErrors.js";
import { SHOWTIME_STATUS_CONFIG } from "../../constants/showtimeStatus.js";
import StatusChip from "../StatusChip.jsx";
import { MOCK_MOVIES } from "../../mock/mockMovies.js";
import { MOCK_CINEMAS, MOCK_ROOMS } from "../../mock/mockShowtimes.js";

// Validation Schema
const showtimeSchema = yup.object().shape({
    movieId: yup.string().required("Vui lòng chọn phim chiếu"),
    cinemaId: yup.string().required("Vui lòng chọn cụm rạp"),
    roomId: yup.string().required("Vui lòng chọn phòng chiếu"),
    startTime: yup
        .string()
        .required("Vui lòng chọn thời gian bắt đầu chiếu"),
    endTime: yup
        .string()
        .required("Thời gian kết thúc là bắt buộc"),
    status: yup.string().required("Vui lòng chọn trạng thái suất chiếu"),
});

const EMPTY_SHOWTIME = {
    movieId: "",
    cinemaId: "",
    roomId: "",
    startTime: "",
    endTime: "",
    status: "AVAILABLE",
};

export default function ShowtimeModal({ open, onClose, mode = "add", showtimeData }) {
    const dispatch = useDispatch();

    const [selectedCinemaId, setSelectedCinemaId] = useState(null);

    // 1. Data queries
    const { data: cinemaResponse, isLoading: isLoadingCinemas } = useGetAllCinemasQuery();
    const cinemas = useMemo(() => {
        const apiData = cinemaResponse?.data;
        if (apiData && apiData.length > 0) return apiData;
        return MOCK_CINEMAS;
    }, [cinemaResponse]);

    const { data: roomResponse, isLoading: isLoadingRooms } = useGetRoomsQuery(selectedCinemaId, {
        skip: !selectedCinemaId,
    });
    const rooms = useMemo(() => {
        const apiData = roomResponse?.data;
        if (apiData && apiData.length > 0) return apiData;
        if (selectedCinemaId) {
            return MOCK_ROOMS.filter((r) => r.cinemaId === selectedCinemaId);
        }
        return MOCK_ROOMS;
    }, [roomResponse, selectedCinemaId]);

    const { data: movieResponse, isLoading: isLoadingMovies } = useGetAllMoviesQuery();
    const movies = useMemo(() => {
        const apiData = movieResponse?.data;
        if (apiData && apiData.length > 0) return apiData;
        return MOCK_MOVIES;
    }, [movieResponse]);

    // 2. Mutations
    const [createShowtime, { isLoading: isCreating, isError: isCreateError, error: createError }] =
        useCreateShowtimeMutation();

    const [updateShowtime, { isLoading: isUpdating, isError: isUpdateError, error: updateError }] =
        useUpdateShowtimeMutation();

    // 3. Form setup
    const {
        control,
        handleSubmit,
        reset,
        setValue,
        setError,
        formState: { errors },
    } = useForm({
        resolver: yupResolver(showtimeSchema),
        defaultValues: EMPTY_SHOWTIME,
    });

    useFormServerErrors(isCreateError, createError, setError);
    useFormServerErrors(isUpdateError, updateError, setError);

    // Watch values in real-time for live preview
    const watchedValues = useWatch({ control });

    // Find currently selected objects
    const currentMovie = useMemo(() => {
        return movies.find((m) => m.id === watchedValues?.movieId) || null;
    }, [movies, watchedValues?.movieId]);

    const currentCinema = useMemo(() => {
        return cinemas.find((c) => c.id === watchedValues?.cinemaId) || null;
    }, [cinemas, watchedValues?.cinemaId]);

    const currentRoom = useMemo(() => {
        return rooms.find((r) => r.id === watchedValues?.roomId) || null;
    }, [rooms, watchedValues?.roomId]);

    // Populate or reset form when modal opens
    useEffect(() => {
        if (!open) return;

        if (showtimeData) {
            const cinemaId = showtimeData.cinemaId || "";
            setSelectedCinemaId(cinemaId);

            let sTime = "";
            let eTime = "";
            if (showtimeData.startTime) {
                sTime = dayjs(showtimeData.startTime).format("YYYY-MM-DDTHH:mm");
            }
            if (showtimeData.endTime) {
                eTime = dayjs(showtimeData.endTime).format("YYYY-MM-DDTHH:mm");
            }

            reset({
                movieId: showtimeData.movieId || "",
                cinemaId: cinemaId,
                roomId: showtimeData.roomId || "",
                startTime: sTime,
                endTime: eTime,
                status: showtimeData.status || "AVAILABLE",
            });
        } else {
            // Default: start in next 2 hours rounded to 15 mins
            const defaultStart = dayjs().add(2, "hour").minute(Math.ceil(dayjs().minute() / 15) * 15).second(0);
            const defaultCinema = cinemas[0]?.id || "";
            setSelectedCinemaId(defaultCinema);

            reset({
                movieId: movies[0]?.id || "",
                cinemaId: defaultCinema,
                roomId: "",
                startTime: defaultStart.format("YYYY-MM-DDTHH:mm"),
                endTime: defaultStart.add(150, "minute").format("YYYY-MM-DDTHH:mm"),
                status: "AVAILABLE",
            });
        }
    }, [showtimeData, open, reset, cinemas, movies]);

    // Auto-calculate End Time when Start Time or Movie Duration changes
    const handleStartTimeChange = (newStartTime) => {
        setValue("startTime", newStartTime, { shouldValidate: true });
        if (newStartTime && currentMovie?.duration) {
            const movieDuration = Number(currentMovie.duration) || 120;
            const end = dayjs(newStartTime).add(movieDuration, "minute");
            setValue("endTime", end.format("YYYY-MM-DDTHH:mm"), { shouldValidate: true });
        }
    };

    const handleMovieChange = (newMovie) => {
        setValue("movieId", newMovie?.id || "", { shouldValidate: true });
        if (watchedValues?.startTime && newMovie?.duration) {
            const movieDuration = Number(newMovie.duration) || 120;
            const end = dayjs(watchedValues.startTime).add(movieDuration, "minute");
            setValue("endTime", end.format("YYYY-MM-DDTHH:mm"), { shouldValidate: true });
        }
    };

    // Submit handler
    const onSubmit = async (formData) => {
        try {
            const payload = {
                movieId: formData.movieId,
                roomId: formData.roomId,
                startTime: dayjs(formData.startTime).format("YYYY-MM-DDTHH:mm:ss"),
                endTime: dayjs(formData.endTime).format("YYYY-MM-DDTHH:mm:ss"),
                status: formData.status,
            };

            if (mode === "add") {
                await createShowtime(payload).unwrap();
                dispatch(
                    openSnackbar({
                        message: "Lập lịch suất chiếu mới thành công!",
                        type: "success",
                    })
                );
            } else {
                await updateShowtime({ id: showtimeData.id, ...payload }).unwrap();
                dispatch(
                    openSnackbar({
                        message: "Cập nhật suất chiếu thành công!",
                        type: "success",
                    })
                );
            }
            onClose();
        } catch (err) {
            if (!err?.data?.data) {
                dispatch(
                    openSnackbar({
                        message: err?.data?.message || "Đã xảy ra lỗi khi lưu suất chiếu.",
                        type: "error",
                    })
                );
            }
        }
    };

    // Formatted times for live ticket pass preview
    const ticketInfo = useMemo(() => {
        const s = watchedValues?.startTime ? dayjs(watchedValues.startTime) : null;
        const e = watchedValues?.endTime ? dayjs(watchedValues.endTime) : null;

        const startTimeFormatted = s && s.isValid() ? s.format("HH:mm") : "--:--";
        const endTimeFormatted = e && e.isValid() ? e.format("HH:mm") : "--:--";
        const dateFormatted = s && s.isValid() ? s.format("DD/MM/YYYY") : "Chưa chọn ngày";
        const dayOfWeek = s && s.isValid() ? s.format("dddd") : "";

        return {
            startTime: startTimeFormatted,
            endTime: endTimeFormatted,
            date: dateFormatted,
            dayOfWeek,
        };
    }, [watchedValues?.startTime, watchedValues?.endTime]);

    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullWidth
            maxWidth="lg"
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
            {/* 1. MODAL HEADER */}
            <div className="px-6 py-4 border-b border-[#f0f1f2] flex items-center justify-between bg-white shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#f4f6f8] text-[#1d5fbf] flex items-center justify-center shrink-0">
                        {mode === "add" ? (
                            <CalendarMonthOutlinedIcon sx={{ fontSize: 20 }} />
                        ) : (
                            <EditOutlinedIcon sx={{ fontSize: 20 }} />
                        )}
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold text-[#131416] tracking-tight truncate">
                                {mode === "add" ? "Lập lịch suất chiếu mới" : "Cập nhật thông tin suất chiếu"}
                            </h2>
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf] shrink-0">
                                {mode === "add" ? "Tạo mới" : "Hiệu chỉnh"}
                            </span>
                        </div>
                        <p className="text-xs text-[#5d5f60] mt-0.5 truncate">
                            {mode === "add"
                                ? "Phân bổ phòng chiếu, khung giờ phát sóng và đồng bộ trạng thái mở bán vé"
                                : `Đang điều chỉnh lịch chiếu cho phim "${showtimeData?.movieTitle || ""}"`}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    className="w-8 h-8 rounded-md hover:bg-[#ebedee] text-[#5d5f60] hover:text-[#131416] flex items-center justify-center transition-colors cursor-pointer"
                    title="Đóng cửa sổ"
                >
                    <CloseOutlinedIcon sx={{ fontSize: 18 }} />
                </button>
            </div>

            {/* 2. FORM BODY */}
            <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col min-h-0 overflow-hidden">
                <div className="flex-1 overflow-y-auto px-6 py-5">
                    <div className="grid grid-cols-12 gap-6 items-start">
                        {/* LEFT COLUMN: FORM CONTROLS (7 cols) */}
                        <div className="col-span-12 lg:col-span-7 flex flex-col gap-5">
                            <div className="flex flex-col gap-4 p-5 rounded-lg bg-white border border-[#e8eaec]">
                                <div className="flex items-center justify-between border-b border-[#f0f1f2] pb-2.5">
                                    <div className="flex items-center gap-2">
                                        <MovieCreationOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                        <h3 className="text-xs font-semibold text-[#131416]">
                                            1. Tác phẩm điện ảnh
                                        </h3>
                                    </div>
                                    {currentMovie && (
                                        <span className="text-[11px] font-medium text-[#1d5fbf] bg-[#eef4fc] px-2 py-0.5 rounded tabular-nums">
                                            {currentMovie.duration ? `${currentMovie.duration} phút` : "Chưa rõ thời lượng"}
                                        </span>
                                    )}
                                </div>

                                <Controller
                                    name="movieId"
                                    control={control}
                                    render={() => (
                                        <Autocomplete
                                            value={currentMovie}
                                            onChange={(_, newValue) => handleMovieChange(newValue)}
                                            options={movies}
                                            getOptionLabel={(opt) => opt?.title || ""}
                                            isOptionEqualToValue={(opt, val) => opt?.id === val?.id}
                                            loading={isLoadingMovies}
                                            renderOption={(props, opt) => (
                                                <li {...props} key={opt.id} className="py-2 px-3 hover:bg-[#f4f6f8] cursor-pointer">
                                                    <div className="flex items-center gap-3 w-full">
                                                        <img
                                                            src={opt.posterPath || opt.poster}
                                                            alt={opt.title}
                                                            className="w-10 h-14 object-cover rounded border border-[#e8eaec] shrink-0"
                                                            onError={(e) => {
                                                                e.target.onerror = null;
                                                                e.target.src = "https://placehold.co/100x140?text=Movie";
                                                            }}
                                                        />
                                                        <div className="min-w-0 flex-1">
                                                            <div className="flex items-center gap-1.5">
                                                                <h4 className="text-sm font-semibold text-[#131416] truncate">
                                                                    {opt.title}
                                                                </h4>
                                                                {opt.rating && (
                                                                    <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-[#fffbeb] text-[#92400e] border border-[#a86f0c]/20 shrink-0">
                                                                        {opt.rating}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs text-[#5d5f60] mt-0.5 truncate tabular-nums">
                                                                {opt.subtitle || opt.director || "Điện ảnh"} · {opt.duration} phút
                                                            </p>
                                                        </div>
                                                    </div>
                                                </li>
                                            )}
                                            renderInput={(params) => (
                                                <TextField
                                                    {...params}
                                                    label="Chọn phim chiếu *"
                                                    placeholder="Gõ tìm kiếm tên phim..."
                                                    size="small"
                                                    error={!!errors.movieId}
                                                    helperText={errors.movieId?.message}
                                                    slotProps={{
                                                        input: {
                                                            ...params.InputProps,
                                                            sx: { borderRadius: "8px", minHeight: "42px" },
                                                        },
                                                    }}
                                                />
                                            )}
                                        />
                                    )}
                                />
                            </div>

                            <div className="flex flex-col gap-4 p-5 rounded-lg bg-white border border-[#e8eaec]">
                                <div className="flex items-center gap-2 border-b border-[#f0f1f2] pb-2.5">
                                    <StorefrontOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                    <h3 className="text-xs font-semibold text-[#131416]">
                                        2. Địa điểm cụm rạp & phòng chiếu
                                    </h3>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <Controller
                                        name="cinemaId"
                                        control={control}
                                        render={({ field }) => (
                                            <Autocomplete
                                                value={currentCinema}
                                                onChange={(_, newValue) => {
                                                    field.onChange(newValue?.id || "");
                                                    setSelectedCinemaId(newValue?.id || "");
                                                    setValue("roomId", "");
                                                }}
                                                options={cinemas}
                                                getOptionLabel={(c) => c?.name || ""}
                                                isOptionEqualToValue={(c, val) => c?.id === val?.id}
                                                loading={isLoadingCinemas}
                                                renderOption={(props, c) => (
                                                    <li {...props} key={c.id}>
                                                        <div className="py-1">
                                                            <p className="text-xs font-semibold text-[#131416]">{c.name}</p>
                                                            {c.address && (
                                                                <p className="text-[11px] text-[#5d5f60] truncate">{c.address}</p>
                                                            )}
                                                        </div>
                                                    </li>
                                                )}
                                                renderInput={(params) => (
                                                    <TextField
                                                        {...params}
                                                        label="Cụm rạp chiếu *"
                                                        placeholder="Chọn rạp..."
                                                        size="small"
                                                        error={!!errors.cinemaId}
                                                        helperText={errors.cinemaId?.message}
                                                        slotProps={{
                                                            input: {
                                                                ...params.InputProps,
                                                                sx: { borderRadius: "8px" },
                                                            },
                                                        }}
                                                    />
                                                )}
                                            />
                                        )}
                                    />

                                    <Controller
                                        name="roomId"
                                        control={control}
                                        render={({ field }) => (
                                            <FormControl fullWidth size="small" error={!!errors.roomId}>
                                                <InputLabel id="room-label">Phòng chiếu *</InputLabel>
                                                <Select
                                                    {...field}
                                                    labelId="room-label"
                                                    label="Phòng chiếu *"
                                                    value={rooms.some((r) => r.id === field.value) ? field.value : ""}
                                                    sx={{ borderRadius: "8px" }}
                                                    disabled={!selectedCinemaId}
                                                >
                                                    {isLoadingRooms ? (
                                                        <MenuItem disabled>
                                                            <CircularProgress size={18} />
                                                        </MenuItem>
                                                    ) : rooms.length === 0 ? (
                                                        <MenuItem disabled>Chưa có phòng chiếu tại rạp này</MenuItem>
                                                    ) : (
                                                        rooms.map((room) => (
                                                            <MenuItem key={room.id} value={room.id}>
                                                                <div className="flex items-center justify-between w-full">
                                                                    <span className="text-xs font-medium text-[#131416]">
                                                                        {room.name}
                                                                    </span>
                                                                    {room.roomType && (
                                                                        <span
                                                                            className="inline-flex items-center justify-center text-[11px] font-medium px-1.5 rounded bg-[#eef4fc] text-[#1d5fbf] ml-2 select-none"
                                                                            style={{ height: "18px", lineHeight: "1" }}
                                                                        >
                                                                            {room.roomType}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </MenuItem>
                                                        ))
                                                    )}
                                                </Select>
                                                <FormHelperText>
                                                    {errors.roomId?.message ||
                                                        (!selectedCinemaId ? "Vui lòng chọn cụm rạp trước" : "")}
                                                </FormHelperText>
                                            </FormControl>
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-4 p-5 rounded-lg bg-white border border-[#e8eaec]">
                                <div className="flex items-center gap-2 border-b border-[#f0f1f2] pb-2.5">
                                    <AccessTimeOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                    <h3 className="text-xs font-semibold text-[#131416]">
                                        3. Khung giờ chiếu & trạng thái mở bán
                                    </h3>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <Controller
                                        name="startTime"
                                        control={control}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                type="datetime-local"
                                                label="Giờ bắt đầu chiếu *"
                                                size="small"
                                                slotProps={{
                                                    inputLabel: { shrink: true },
                                                    input: { sx: { borderRadius: "8px", fontSize: "14px" } },
                                                }}
                                                error={!!errors.startTime}
                                                helperText={errors.startTime?.message}
                                                onChange={(e) => handleStartTimeChange(e.target.value)}
                                            />
                                        )}
                                    />

                                    <Controller
                                        name="endTime"
                                        control={control}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                type="datetime-local"
                                                label="Giờ kết thúc dự kiến *"
                                                size="small"
                                                slotProps={{
                                                    inputLabel: { shrink: true },
                                                    input: { sx: { borderRadius: "8px", fontSize: "14px" } },
                                                }}
                                                error={!!errors.endTime}
                                                helperText={
                                                    errors.endTime?.message ||
                                                    (currentMovie?.duration
                                                        ? `Tự động cộng ${currentMovie.duration} phút thời lượng phim`
                                                        : "Tự động tính theo thời lượng phim")
                                                }
                                            />
                                        )}
                                    />
                                </div>

                                <Controller
                                    name="status"
                                    control={control}
                                    render={({ field }) => (
                                        <FormControl fullWidth size="small" error={!!errors.status}>
                                            <InputLabel id="status-label">Trạng thái phát hành *</InputLabel>
                                            <Select
                                                {...field}
                                                labelId="status-label"
                                                label="Trạng thái phát hành *"
                                                renderValue={(val) => (
                                                    <StatusChip status={val} configs={SHOWTIME_STATUS_CONFIG} />
                                                )}
                                                sx={{ borderRadius: "8px" }}
                                            >
                                                {Object.values(SHOWTIME_STATUS_CONFIG).map((opt) => (
                                                    <MenuItem key={opt.value} value={opt.value}>
                                                        <div className="flex items-center gap-2">
                                                            <StatusChip status={opt.value} configs={SHOWTIME_STATUS_CONFIG} />
                                                            <span className="text-xs text-[#5d5f60] ml-1">
                                                                ({opt.label})
                                                            </span>
                                                        </div>
                                                    </MenuItem>
                                                ))}
                                            </Select>
                                            <FormHelperText>{errors.status?.message}</FormHelperText>
                                        </FormControl>
                                    )}
                                />
                            </div>
                        </div>

                        {/* RIGHT COLUMN: LIVE CINEMA TICKET PASS PREVIEW (5 cols) */}
                        <div className="col-span-12 lg:col-span-5">
                            <div className="sticky top-2 space-y-2.5">
                                <div className="flex items-center justify-between px-1">
                                    <div className="flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full bg-[#1e7b4f]" />
                                        <h4 className="text-xs font-semibold text-[#131416]">
                                            Xem trước vé suất chiếu
                                        </h4>
                                    </div>
                                    <span className="text-[11px] font-medium text-[#1d5fbf] bg-[#eef4fc] px-2 py-0.5 rounded">
                                        Ticket Pass
                                    </span>
                                </div>

                                <div className="relative rounded-xl bg-[#131416] border border-[#353736] text-white overflow-hidden">
                                    <div className="relative h-36 w-full overflow-hidden bg-[#131416]">
                                        {currentMovie?.backdropPath ? (
                                            <img
                                                src={currentMovie.backdropPath}
                                                alt="Backdrop"
                                                className="w-full h-full object-cover opacity-55"
                                            />
                                        ) : (
                                            <div className="w-full h-full bg-[#1d5fbf]/20" />
                                        )}
                                        <div className="absolute inset-0 bg-[#131416]/50" />

                                        <div className="absolute top-3 right-3 z-10">
                                            <StatusChip
                                                status={watchedValues?.status || "AVAILABLE"}
                                                configs={SHOWTIME_STATUS_CONFIG}
                                            />
                                        </div>
                                    </div>

                                    <div className="p-5 space-y-4">
                                        <div className="flex gap-3.5 -mt-12 relative z-10 items-end">
                                            <div className="w-20 h-28 rounded-lg overflow-hidden bg-[#131416] border-2 border-white/20 shrink-0">
                                                <img
                                                    src={currentMovie?.posterPath || currentMovie?.poster}
                                                    alt={currentMovie?.title || "Poster"}
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => {
                                                        e.target.onerror = null;
                                                        e.target.src = "https://placehold.co/120x170/1d5fbf/ffffff?text=Poster";
                                                    }}
                                                />
                                            </div>

                                            <div className="min-w-0 flex-1 pb-1">
                                                <h3 className="text-base font-semibold text-white leading-tight line-clamp-2">
                                                    {currentMovie?.title || "Vui lòng chọn phim..."}
                                                </h3>
                                                <div className="flex items-center gap-2 mt-1.5 flex-wrap tabular-nums">
                                                    {currentMovie?.rating && (
                                                        <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#a86f0c] text-white leading-none">
                                                            {currentMovie.rating}
                                                        </span>
                                                    )}
                                                    <span className="text-xs text-[#cdced1]">
                                                        {currentMovie?.duration ? `${currentMovie.duration} phút` : "--"}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="relative py-1">
                                            <div className="border-b border-dashed border-white/20 w-full" />
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 text-xs">
                                            <div className="space-y-0.5">
                                                <span className="text-[11px] font-medium text-[#cdced1]">
                                                    Cụm rạp
                                                </span>
                                                <p className="font-semibold text-white truncate" title={currentCinema?.name}>
                                                    {currentCinema?.name || "Chưa chọn rạp"}
                                                </p>
                                                <p className="text-[11px] text-[#cdced1] truncate">
                                                    {currentCinema?.address || "Toàn quốc"}
                                                </p>
                                            </div>

                                            <div className="space-y-0.5">
                                                <span className="text-[11px] font-medium text-[#cdced1]">
                                                    Phòng chiếu
                                                </span>
                                                <div className="flex items-center gap-1.5">
                                                    <p className="font-semibold text-white truncate">
                                                        {currentRoom?.name || "Chưa chọn phòng"}
                                                    </p>
                                                    {currentRoom?.roomType && (
                                                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#1d5fbf]/30 text-[#eef4fc] border border-[#1d5fbf]/40">
                                                            {currentRoom.roomType}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-[11px] text-[#cdced1] tabular-nums">
                                                    {currentRoom?.totalSeats ? `${currentRoom.totalSeats} ghế` : "Chuẩn rạp"}
                                                </p>
                                            </div>

                                            <div className="col-span-2 p-3 rounded-lg bg-[#1d5fbf]/20 border border-[#1d5fbf]/40 flex items-center justify-between tabular-nums">
                                                <div>
                                                    <span className="text-[11px] font-medium text-[#eef4fc] block">
                                                        Giờ chiếu chính thức
                                                    </span>
                                                    <div className="flex items-baseline gap-2 mt-0.5">
                                                        <span className="text-xl font-semibold text-white tracking-tight">
                                                            {ticketInfo.startTime}
                                                        </span>
                                                        <ArrowForwardOutlinedIcon sx={{ fontSize: 13 }} className="text-[#eef4fc]" />
                                                        <span className="text-sm font-medium text-[#cdced1]">
                                                            {ticketInfo.endTime}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="text-right">
                                                    <span className="text-[11px] font-medium text-[#cdced1] block">
                                                        Ngày chiếu
                                                    </span>
                                                    <span className="text-xs font-semibold text-white mt-0.5 block">
                                                        {ticketInfo.date}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="pt-2 flex items-center justify-between border-t border-white/10 text-[11px] text-[#cdced1]">
                                            <div className="flex items-center gap-1.5">
                                                <QrCode2OutlinedIcon sx={{ fontSize: 18 }} />
                                                <code>CMW-SHOWTIME-PASS</code>
                                            </div>
                                            <code>#SHOWTIME-{mode.toUpperCase()}</code>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 3. MODAL FOOTER */}
                <div className="px-6 py-3.5 border-t border-[#f0f1f2] bg-[#f4f6f8]/60 flex items-center justify-between shrink-0">
                    <span className="text-xs text-[#5d5f60]">
                        * Các trường có dấu sao đỏ là bắt buộc nhập
                    </span>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium cursor-pointer transition-colors"
                        >
                            Hủy bỏ
                        </button>
                        <button
                            type="submit"
                            disabled={isCreating || isUpdating}
                            className="h-8 px-4 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
                        >
                            {isCreating || isUpdating ? (
                                <>
                                    <CircularProgress size={14} color="inherit" />
                                    <span>Đang xử lý...</span>
                                </>
                            ) : (
                                <>
                                    <CheckCircleOutlineOutlinedIcon sx={{ fontSize: 15 }} />
                                    <span>{mode === "add" ? "Tạo suất chiếu" : "Lưu thay đổi"}</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </form>
        </Dialog>
    );
}
