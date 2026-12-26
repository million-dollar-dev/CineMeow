import React, { useEffect, useState, useMemo } from "react";
import {
    Dialog,
    DialogContent,
    TextField,
    MenuItem,
    CircularProgress,
    Tabs,
    Tab,
} from "@mui/material";
import { useForm, Controller, useWatch } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useDispatch } from "react-redux";

// Material Icons
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import EventSeatOutlinedIcon from "@mui/icons-material/EventSeatOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import TvOutlinedIcon from "@mui/icons-material/TvOutlined";
import VolumeUpOutlinedIcon from "@mui/icons-material/VolumeUpOutlined";
import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";

// Subcomponents, Constants & Services
import SeatMapTab from "./SeatMapTab.jsx";
import { ROOM_TYPES, ROOM_STATUSES } from "../../constants/roomOptions.js";
import useFormServerErrors from "../../hooks/useFormServerErrors.js";
import { openSnackbar } from "../../redux/slices/snackbarSlice.js";
import {
    useCreateRoomMutation,
    useUpdateRoomMutation,
} from "../../services/cinemaService.js";

const schema = yup.object().shape({
    name: yup
        .string()
        .required("Tên phòng chiếu là bắt buộc")
        .max(100, "Tên phòng không được quá 100 ký tự"),
    type: yup.string().required("Vui lòng chọn loại công nghệ phòng chiếu"),
    status: yup.string().required("Vui lòng chọn trạng thái phòng"),
});

const EMPTY_ROOM = {
    name: "",
    type: "_2D",
    status: "ACTIVE",
};

export default function RoomModal({
    open,
    onClose,
    mode = "add",
    roomData,
    cinemaId,
    cinemaName,
    initialTab = 0,
}) {
    const [tab, setTab] = useState(initialTab);
    const dispatch = useDispatch();

    const {
        control,
        handleSubmit,
        formState: { errors },
        reset,
        setError,
    } = useForm({
        resolver: yupResolver(schema),
        defaultValues: EMPTY_ROOM,
    });

    const watchedValues = useWatch({ control });

    const [
        createRoom,
        { isLoading: isCreating, isError: isCreateError, error: createError },
    ] = useCreateRoomMutation();

    const [
        updateRoom,
        { isLoading: isUpdating, isError: isUpdateError, error: updateError },
    ] = useUpdateRoomMutation();

    useFormServerErrors(isCreateError, createError, setError);
    useFormServerErrors(isUpdateError, updateError, setError);

    // Sync form values on roomData or open change
    useEffect(() => {
        if (roomData && open) {
            let normalizedType = roomData.type || roomData.roomType || "_2D";
            if (!normalizedType.startsWith("_")) {
                normalizedType = `_${normalizedType}`;
            }

            reset({
                name: roomData.name || "",
                type: normalizedType,
                status: roomData.status || "ACTIVE",
            });
            setTab(initialTab);
        } else if (open) {
            reset(EMPTY_ROOM);
            setTab(0);
        }
    }, [roomData, open, reset, initialTab]);

    const activeRoomTypeConfig = useMemo(() => {
        return (
            ROOM_TYPES.find((t) => t.value === watchedValues?.type) || {
                value: "_2D",
                label: "2D Standard",
                badge: "2D",
            }
        );
    }, [watchedValues?.type]);

    const activeStatusConfig = useMemo(() => {
        return (
            ROOM_STATUSES.find((s) => s.value === watchedValues?.status) || {
                value: "ACTIVE",
                label: "Đang hoạt động",
                dot: "bg-emerald-500",
            }
        );
    }, [watchedValues?.status]);

    const onSubmit = async (data) => {
        try {
            const payload = {
                ...data,
                cinemaId: cinemaId || roomData?.cinemaId,
            };

            if (mode === "add") {
                await createRoom(payload).unwrap();
                dispatch(
                    openSnackbar({
                        message: `Thêm phòng chiếu "${data.name}" thành công!`,
                        type: "success",
                    })
                );
            } else {
                await updateRoom({ id: roomData.id, ...payload }).unwrap();
                dispatch(
                    openSnackbar({
                        message: `Cập nhật thông tin phòng "${data.name}" thành công!`,
                        type: "success",
                    })
                );
            }
            onClose();
        } catch (err) {
            dispatch(
                openSnackbar({
                    message:
                        err?.data?.message ||
                        "Đã xảy ra lỗi khi lưu thông tin phòng chiếu.",
                    type: "error",
                })
            );
        }
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth={tab === 1 ? "xl" : "lg"}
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
                        transition: "max-width 0.3s ease",
                    },
                },
            }}
        >
            {/* 1. MODAL HEADER */}
            <div className="px-6 py-4 border-b border-[#f0f1f2] flex items-center justify-between bg-white shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#f4f6f8] text-[#1d5fbf] flex items-center justify-center shrink-0">
                        {tab === 1 ? (
                            <EventSeatOutlinedIcon sx={{ fontSize: 20 }} />
                        ) : (
                            <MeetingRoomOutlinedIcon sx={{ fontSize: 20 }} />
                        )}
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold text-[#131416] tracking-tight truncate">
                                {tab === 1
                                    ? `Sơ đồ ghế: ${roomData?.name || "Phòng chiếu"}`
                                    : mode === "add"
                                    ? "Thêm phòng chiếu mới"
                                    : `Hiệu chỉnh phòng: ${roomData?.name || ""}`}
                            </h2>
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf] shrink-0">
                                {tab === 1 ? activeRoomTypeConfig?.badge || "Sơ đồ ghế" : mode === "add" ? "Tạo mới" : "Cập nhật"}
                            </span>
                        </div>
                        <p className="text-xs text-[#5d5f60] mt-0.5 truncate">
                            {cinemaName ? `Cụm rạp: ${cinemaName}` : "CineMeow Cinema"}
                            {tab === 1 ? " · Thiết kế ma trận vị trí và cấu hình loại ghế" : " · Cấu hình thông số kỹ thuật phòng máy"}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {mode === "edit" && roomData?.id && (
                        <div className="hidden sm:flex bg-[#f4f6f8] p-0.5 rounded-md border border-[#e8eaec]">
                            <button
                                type="button"
                                onClick={() => setTab(0)}
                                className={`h-7 px-3 text-xs rounded transition-colors cursor-pointer ${
                                    tab === 0
                                        ? "bg-white text-[#1d5fbf] font-semibold"
                                        : "text-[#5d5f60] hover:text-[#131416] font-medium"
                                }`}
                            >
                                1. Thông số phòng
                            </button>
                            <button
                                type="button"
                                onClick={() => setTab(1)}
                                className={`h-7 px-3 text-xs rounded transition-colors cursor-pointer flex items-center gap-1.5 ${
                                    tab === 1
                                        ? "bg-white text-[#1d5fbf] font-semibold"
                                        : "text-[#5d5f60] hover:text-[#131416] font-medium"
                                }`}
                            >
                                <EventSeatOutlinedIcon sx={{ fontSize: 14 }} />
                                <span>2. Sơ đồ ghế ngồi</span>
                            </button>
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-md hover:bg-[#ebedee] text-[#5d5f60] hover:text-[#131416] flex items-center justify-center transition-colors cursor-pointer"
                        title="Đóng cửa sổ"
                    >
                        <CloseOutlinedIcon sx={{ fontSize: 18 }} />
                    </button>
                </div>
            </div>

            {mode === "edit" && roomData?.id && (
                <div className="sm:hidden px-6 pt-2 bg-white border-b border-[#e8eaec]">
                    <Tabs
                        value={tab}
                        onChange={(e, val) => setTab(val)}
                        textColor="primary"
                        indicatorColor="primary"
                        sx={{ minHeight: 40 }}
                    >
                        <Tab
                            label="Thông số phòng"
                            sx={{ textTransform: "none", fontWeight: 600, fontSize: "12px", minHeight: 40 }}
                        />
                        <Tab
                            label="Sơ đồ ghế"
                            sx={{ textTransform: "none", fontWeight: 600, fontSize: "12px", minHeight: 40 }}
                        />
                    </Tabs>
                </div>
            )}

            {/* 2. MODAL BODY */}
            <DialogContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
                {tab === 0 ? (
                    <form onSubmit={handleSubmit(onSubmit)}>
                        <div className="grid grid-cols-12 gap-6">
                            {/* LEFT COLUMN: FORM INPUTS (7 cols) */}
                            <div className="col-span-12 lg:col-span-7 flex flex-col gap-5">
                                <div className="flex flex-col gap-4 p-5 rounded-lg bg-white border border-[#e8eaec]">
                                    <div className="flex items-center gap-2 border-b border-[#f0f1f2] pb-2.5">
                                        <SettingsOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                        <h3 className="text-xs font-semibold text-[#131416]">
                                            1. Cấu hình thông số phòng chiếu
                                        </h3>
                                    </div>

                                    <Controller
                                        name="name"
                                        control={control}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                label="Tên phòng chiếu *"
                                                placeholder="VD: Phòng 01 (IMAX Laser), Phòng 02 (Dolby Atmos)..."
                                                fullWidth
                                                size="small"
                                                slotProps={{
                                                    input: { sx: { borderRadius: "8px", fontSize: "14px" } },
                                                }}
                                                error={!!errors.name}
                                                helperText={errors.name?.message}
                                            />
                                        )}
                                    />

                                    <Controller
                                        name="type"
                                        control={control}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                select
                                                label="Định dạng công nghệ phòng chiếu *"
                                                fullWidth
                                                size="small"
                                                slotProps={{
                                                    input: { sx: { borderRadius: "8px", fontSize: "14px" } },
                                                }}
                                                error={!!errors.type}
                                                helperText={
                                                    errors.type?.message ||
                                                    "Lựa chọn chuẩn màn hình và công nghệ chiếu phim"
                                                }
                                                SelectProps={{
                                                    renderValue: (selected) => {
                                                        const item = ROOM_TYPES.find((t) => t.value === selected);
                                                        if (!item) return selected;
                                                        return (
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf]">
                                                                    {item.badge}
                                                                </span>
                                                                <span className="font-medium text-[#131416] text-xs">
                                                                    {item.label}
                                                                </span>
                                                            </div>
                                                        );
                                                    },
                                                }}
                                            >
                                                {ROOM_TYPES.map((option) => (
                                                    <MenuItem key={option.value} value={option.value}>
                                                        <div className="flex items-center justify-between w-full py-1">
                                                            <span className="text-xs font-semibold text-[#131416]">
                                                                {option.label}
                                                            </span>
                                                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#f4f6f8] text-[#131416] border border-[#e8eaec]">
                                                                {option.badge}
                                                            </span>
                                                        </div>
                                                    </MenuItem>
                                                ))}
                                            </TextField>
                                        )}
                                    />

                                    <Controller
                                        name="status"
                                        control={control}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                select
                                                label="Trạng thái vận hành *"
                                                fullWidth
                                                size="small"
                                                slotProps={{
                                                    input: { sx: { borderRadius: "8px", fontSize: "14px" } },
                                                }}
                                                error={!!errors.status}
                                                helperText={errors.status?.message}
                                                SelectProps={{
                                                    renderValue: (selected) => {
                                                        const item = ROOM_STATUSES.find((s) => s.value === selected);
                                                        if (!item) return selected;
                                                        return (
                                                            <div className="flex items-center gap-2">
                                                                <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                                                                <span className="font-medium text-[#131416] text-xs">
                                                                    {item.label}
                                                                </span>
                                                            </div>
                                                        );
                                                    },
                                                }}
                                            >
                                                {ROOM_STATUSES.map((option) => (
                                                    <MenuItem key={option.value} value={option.value}>
                                                        <div className="flex items-center gap-2.5 py-1">
                                                            <span className={`w-2 h-2 rounded-full ${option.dot}`} />
                                                            <span className="text-xs font-semibold text-[#131416]">
                                                                {option.label}
                                                            </span>
                                                        </div>
                                                    </MenuItem>
                                                ))}
                                            </TextField>
                                        )}
                                    />
                                </div>
                            </div>

                            {/* RIGHT COLUMN: LIVE ROOM SHOWCASE PREVIEW (5 cols) */}
                            <div className="col-span-12 lg:col-span-5">
                                <div className="sticky top-2 space-y-2.5">
                                    <div className="flex items-center justify-between px-1">
                                        <div className="flex items-center gap-2">
                                            <span className="w-2 h-2 rounded-full bg-[#1e7b4f]" />
                                            <h4 className="text-xs font-semibold text-[#131416]">
                                                Xem trước phòng máy
                                            </h4>
                                        </div>
                                        <span className="text-[11px] font-medium text-[#1d5fbf] bg-[#eef4fc] px-2 py-0.5 rounded">
                                            Live Room Showcase
                                        </span>
                                    </div>

                                    <div className="relative rounded-xl bg-[#131416] border border-[#353736] text-white overflow-hidden p-5 space-y-4">
                                        <div className="relative h-16 w-full rounded-lg bg-white/5 border-t-2 border-[#1d5fbf] flex flex-col items-center justify-center overflow-hidden">
                                            <div className="w-3/4 h-0.5 bg-[#1d5fbf] mb-1.5" />
                                            <span className="text-[11px] font-medium text-[#cdced1]">
                                                Màn hình chiếu chính (Screen)
                                            </span>
                                        </div>

                                        <div>
                                            <div className="flex items-center justify-between gap-2">
                                                <h3 className="text-base font-semibold text-white leading-snug">
                                                    {watchedValues?.name || "Tên phòng chiếu..."}
                                                </h3>
                                                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#1d5fbf]/30 text-[#eef4fc] border border-[#1d5fbf]/40 shrink-0">
                                                    {activeRoomTypeConfig.badge}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-2 mt-2">
                                                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#dcfae5] bg-[#1e7b4f]/25 border border-[#1e7b4f]/40 px-2 py-0.5 rounded">
                                                    <span className={`w-1.5 h-1.5 rounded-full ${activeStatusConfig.dot}`} />
                                                    <span>{activeStatusConfig.label}</span>
                                                </span>

                                                <span className="text-xs text-[#cdced1]">
                                                    {cinemaName || "Cụm rạp CineMeow"}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 text-xs pt-1 tabular-nums">
                                            <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-1">
                                                <div className="flex items-center gap-1.5 text-[#cdced1] text-[11px]">
                                                    <TvOutlinedIcon sx={{ fontSize: 13 }} />
                                                    <span>Công nghệ</span>
                                                </div>
                                                <p className="font-semibold text-white">
                                                    {activeRoomTypeConfig.label}
                                                </p>
                                            </div>

                                            <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-1">
                                                <div className="flex items-center gap-1.5 text-[#cdced1] text-[11px]">
                                                    <EventSeatOutlinedIcon sx={{ fontSize: 13 }} />
                                                    <span>Quy mô ghế</span>
                                                </div>
                                                <p className="font-semibold text-[#eef4fc]">
                                                    {roomData?.seatCount || roomData?.totalSeats || 160} ghế ngồi
                                                </p>
                                            </div>

                                            <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-1 col-span-2">
                                                <div className="flex items-center gap-1.5 text-[#cdced1] text-[11px]">
                                                    <VolumeUpOutlinedIcon sx={{ fontSize: 13 }} />
                                                    <span>Âm thanh & Máy chiếu</span>
                                                </div>
                                                <p className="text-[11px] font-medium text-[#e8eaec]">
                                                    Dolby Atmos 12.1 Surround & Dual Laser 4K Projector
                                                </p>
                                            </div>
                                        </div>

                                        {mode === "edit" && roomData?.id && (
                                            <button
                                                type="button"
                                                onClick={() => setTab(1)}
                                                className="w-full h-8 px-3 rounded-md bg-[#1d5fbf]/25 hover:bg-[#1d5fbf]/40 border border-[#1d5fbf]/40 text-white text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                                            >
                                                <span>Chuyển sang cấu hình sơ đồ ghế</span>
                                                <ArrowForwardOutlinedIcon sx={{ fontSize: 14 }} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer Actions */}
                        <div className="border-t border-[#f0f1f2] pt-4 mt-5 -mx-2 -mb-2 px-4 py-3 bg-[#f4f6f8]/60 rounded-b-lg flex items-center justify-between">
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
                                            <span>{mode === "add" ? "Tạo phòng mới" : "Lưu thông tin phòng"}</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </form>
                ) : (
                    <div className="py-1">
                        {roomData?.id ? (
                            <>
                                <SeatMapTab roomId={roomData.id} />
                                <div className="border-t border-[#f0f1f2] pt-4 mt-6 flex items-center justify-between">
                                    <span className="text-xs text-[#5d5f60]">
                                        * Nhấn "Lưu sơ đồ ghế" ở trên cùng để lưu toàn bộ thay đổi vị trí ghế
                                    </span>
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium cursor-pointer transition-colors"
                                    >
                                        Đóng cửa sổ
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="py-14 flex flex-col items-center justify-center text-center rounded-lg bg-white border border-[#e8eaec]">
                                <EventSeatOutlinedIcon sx={{ fontSize: 40 }} className="text-[#cdced1] mb-2" />
                                <h3 className="text-sm font-semibold text-[#131416]">
                                    Chưa có mã định danh phòng chiếu
                                </h3>
                                <p className="text-xs text-[#5d5f60] mt-1 max-w-sm">
                                    Vui lòng hoàn tất lưu thông tin cơ bản của phòng chiếu để hệ thống khởi tạo sơ đồ ma trận ghế.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setTab(0)}
                                    className="mt-4 h-8 px-3.5 rounded-md border border-[#1d5fbf]/30 bg-[#eef4fc] hover:bg-[#1d5fbf]/15 text-[#1d5fbf] text-xs font-semibold transition-colors cursor-pointer"
                                >
                                    Quay lại thông số phòng
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
