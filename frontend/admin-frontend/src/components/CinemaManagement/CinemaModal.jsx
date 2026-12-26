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
import { Controller, useForm, useWatch } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useDispatch } from "react-redux";

// Material Icons
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import PhoneInTalkOutlinedIcon from "@mui/icons-material/PhoneInTalkOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";

// Services, Redux & Components
import useFormServerErrors from "../../hooks/useFormServerErrors.js";
import {
    useCreateCinemaMutation,
    useGetRoomsQuery,
    useUpdateCinemaMutation,
} from "../../services/cinemaService.js";
import { openSnackbar } from "../../redux/slices/snackbarSlice.js";
import { useGetAllBrandsQuery } from "../../services/brandService.js";
import ListRoomTab from "./ListRoomTab.jsx";
import { MOCK_BRANDS } from "../../mock/mockCinemas.js";

const EMPTY_CINEMA = {
    name: "",
    address: "",
    brandId: "",
    city: "",
    imageUrl: "",
};

const cinemaSchema = yup.object().shape({
    name: yup
        .string()
        .required("Tên rạp là bắt buộc")
        .max(100, "Tên rạp không được quá 100 ký tự"),
    address: yup
        .string()
        .required("Địa chỉ rạp là bắt buộc")
        .max(200, "Địa chỉ không được quá 200 ký tự"),
    city: yup
        .string()
        .required("Vui lòng nhập hoặc chọn thành phố")
        .max(50, "Tên thành phố không được quá 50 ký tự"),
    brandId: yup.string().required("Vui lòng chọn thương hiệu rạp"),
    imageUrl: yup
        .string()
        .url("Ảnh phải là đường dẫn URL hợp lệ (http/https)")
        .required("Đường dẫn ảnh rạp là bắt buộc"),
});

export default function CinemaModal({ open, onClose, cinemaData, mode = "add", initialTab = 0 }) {
    const [tab, setTab] = useState(initialTab);
    const dispatch = useDispatch();

    const {
        control,
        handleSubmit,
        setError,
        formState: { errors },
        reset,
    } = useForm({
        resolver: yupResolver(cinemaSchema),
        defaultValues: EMPTY_CINEMA,
    });

    const watchedValues = useWatch({ control });

    // 1. Data queries
    const { data: brandResponse } = useGetAllBrandsQuery();
    const brands = useMemo(() => {
        const apiBrands = brandResponse?.data;
        if (apiBrands && apiBrands.length > 0) return apiBrands;
        return MOCK_BRANDS;
    }, [brandResponse]);

    const { data: roomResponse, isError: isErrorRooms, error: errorRooms } = useGetRoomsQuery(
        cinemaData?.id,
        { skip: !cinemaData?.id }
    );
    const rooms = roomResponse?.data ?? (cinemaData?.rooms || []);

    // 2. Mutations
    const [
        createCinema,
        { isLoading: isCreating, isError: isCreateError, error: createError },
    ] = useCreateCinemaMutation();

    const [
        updateCinema,
        { isLoading: isUpdating, isError: isUpdateError, error: updateError },
    ] = useUpdateCinemaMutation();

    useFormServerErrors(isCreateError, createError, setError);
    useFormServerErrors(isUpdateError, updateError, setError);

    // Sync form on open/cinemaData change
    useEffect(() => {
        if (cinemaData && open) {
            reset({
                name: cinemaData.name || "",
                address: cinemaData.address || "",
                city: cinemaData.city || "",
                brandId: cinemaData.brand?.id || cinemaData.brandId || "",
                imageUrl: cinemaData.imageUrl || cinemaData.image || "",
            });
            setTab(initialTab);
        } else if (open) {
            reset(EMPTY_CINEMA);
            setTab(0);
        }
    }, [cinemaData, open, reset, initialTab]);

    useEffect(() => {
        if (isErrorRooms) {
            dispatch(openSnackbar({ message: errorRooms?.error || "Lỗi tải phòng", type: "error" }));
        }
    }, [isErrorRooms, errorRooms, dispatch]);

    // Active Brand lookup for preview
    const selectedBrand = useMemo(() => {
        return brands.find((b) => b.id === watchedValues?.brandId) || null;
    }, [brands, watchedValues?.brandId]);

    const onSubmit = async (data) => {
        try {
            const payload = { ...data };
            if (mode === "add") {
                await createCinema(payload).unwrap();
                dispatch(openSnackbar({ message: "Thêm cụm rạp mới thành công!", type: "success" }));
            } else {
                await updateCinema({ id: cinemaData.id, ...payload }).unwrap();
                dispatch(openSnackbar({ message: "Cập nhật cụm rạp thành công!", type: "success" }));
            }
            onClose();
        } catch (err) {
            dispatch(
                openSnackbar({
                    message: err?.data?.message || "Đã xảy ra lỗi khi lưu thông tin cụm rạp.",
                    type: "error",
                })
            );
        }
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="lg"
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
            {/* 1. MODAL HEADER */}
            <div className="px-6 py-4 border-b border-[#f0f1f2] flex items-center justify-between bg-white shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#f4f6f8] text-[#1d5fbf] flex items-center justify-center shrink-0">
                        <StorefrontOutlinedIcon sx={{ fontSize: 20 }} />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold text-[#131416] tracking-tight truncate">
                                {mode === "add" ? "Thêm cụm rạp chiếu mới" : `Hiệu chỉnh: ${cinemaData?.name || "Cụm rạp"}`}
                            </h2>
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf] shrink-0">
                                {mode === "add" ? "Tạo mới" : "Cập nhật"}
                            </span>
                        </div>
                        <p className="text-xs text-[#5d5f60] mt-0.5 truncate">
                            {mode === "add"
                                ? "Khai báo địa điểm cụm rạp, thương hiệu và định dạng phòng chiếu vào mạng lưới"
                                : "Cập nhật thông tin rạp, vị trí bản đồ và quản lý sơ đồ phòng chiếu"}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {mode === "edit" && (
                        <div className="hidden sm:flex bg-[#f4f6f8] p-0.5 rounded-md border border-[#e8eaec]">
                            <button
                                type="button"
                                onClick={() => setTab(0)}
                                className={`h-7 px-3 text-xs rounded transition-colors cursor-pointer ${
                                    tab === 0 ? "bg-white text-[#1d5fbf] font-semibold" : "text-[#5d5f60] hover:text-[#131416] font-medium"
                                }`}
                            >
                                Thông tin rạp
                            </button>
                            <button
                                type="button"
                                onClick={() => setTab(1)}
                                className={`h-7 px-3 text-xs rounded transition-colors cursor-pointer tabular-nums ${
                                    tab === 1 ? "bg-white text-[#1d5fbf] font-semibold" : "text-[#5d5f60] hover:text-[#131416] font-medium"
                                }`}
                            >
                                Phòng chiếu ({rooms.length})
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

            {mode === "edit" && (
                <div className="sm:hidden px-6 pt-2 bg-white border-b border-[#e8eaec]">
                    <Tabs
                        value={tab}
                        onChange={(e, val) => setTab(val)}
                        textColor="primary"
                        indicatorColor="primary"
                        sx={{ minHeight: 40 }}
                    >
                        <Tab label="Thông tin rạp" sx={{ textTransform: "none", fontWeight: 600, fontSize: "12px", minHeight: 40 }} />
                        <Tab label={`Phòng chiếu (${rooms.length})`} sx={{ textTransform: "none", fontWeight: 600, fontSize: "12px", minHeight: 40 }} />
                    </Tabs>
                </div>
            )}

            {/* 2. MODAL BODY */}
            <DialogContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
                {tab === 0 ? (
                    <form id="cinema-form" onSubmit={handleSubmit(onSubmit)}>
                        <div className="grid grid-cols-12 gap-6">
                            {/* LEFT COLUMN: FORM INPUTS (7 cols) */}
                            <div className="col-span-12 lg:col-span-7 flex flex-col gap-5">
                                <div className="flex flex-col gap-4 p-5 rounded-lg bg-white border border-[#e8eaec]">
                                    <div className="flex items-center gap-2 border-b border-[#f0f1f2] pb-2.5">
                                        <LayersOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                        <h3 className="text-xs font-semibold text-[#131416]">
                                            1. Nhận diện cụm rạp & thương hiệu
                                        </h3>
                                    </div>

                                    <Controller
                                        name="name"
                                        control={control}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                label="Tên cụm rạp chiếu *"
                                                placeholder="VD: CineMeow Landmark 81..."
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

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <Controller
                                            name="brandId"
                                            control={control}
                                            render={({ field }) => (
                                                <TextField
                                                    {...field}
                                                    select
                                                    label="Thương hiệu rạp *"
                                                    fullWidth
                                                    size="small"
                                                    slotProps={{
                                                        input: { sx: { borderRadius: "8px", fontSize: "14px" } },
                                                    }}
                                                    error={!!errors.brandId}
                                                    helperText={errors.brandId?.message}
                                                    SelectProps={{
                                                        renderValue: (selected) => {
                                                            const b = brands.find((item) => item.id === selected);
                                                            if (!b) return "";
                                                            return (
                                                                <div className="flex items-center gap-2">
                                                                    {b.logoUrl && (
                                                                        <img
                                                                            src={b.logoUrl}
                                                                            alt={b.name}
                                                                            className="w-5 h-5 rounded-full object-cover border border-[#e8eaec]"
                                                                        />
                                                                    )}
                                                                    <span className="font-medium text-[#131416] text-xs truncate">
                                                                        {b.name}
                                                                    </span>
                                                                </div>
                                                            );
                                                        },
                                                    }}
                                                >
                                                    {brands.map((b) => (
                                                        <MenuItem key={b.id} value={b.id}>
                                                            <div className="flex items-center gap-2.5 py-1">
                                                                {b.logoUrl && (
                                                                    <img
                                                                        src={b.logoUrl}
                                                                        alt={b.name}
                                                                        className="w-6 h-6 rounded-full object-cover border border-[#e8eaec]"
                                                                    />
                                                                )}
                                                                <div>
                                                                    <p className="text-xs font-semibold text-[#131416]">{b.name}</p>
                                                                    {b.description && (
                                                                        <p className="text-[11px] text-[#5d5f60] line-clamp-1">{b.description}</p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </MenuItem>
                                                    ))}
                                                </TextField>
                                            )}
                                        />

                                        <Controller
                                            name="city"
                                            control={control}
                                            render={({ field }) => (
                                                <TextField
                                                    {...field}
                                                    label="Tỉnh / Thành phố *"
                                                    placeholder="VD: TP. Hồ Chí Minh, Hà Nội..."
                                                    fullWidth
                                                    size="small"
                                                    slotProps={{
                                                        input: { sx: { borderRadius: "8px", fontSize: "14px" } },
                                                    }}
                                                    error={!!errors.city}
                                                    helperText={errors.city?.message}
                                                />
                                            )}
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-col gap-4 p-5 rounded-lg bg-white border border-[#e8eaec]">
                                    <div className="flex items-center gap-2 border-b border-[#f0f1f2] pb-2.5">
                                        <LocationOnOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                        <h3 className="text-xs font-semibold text-[#131416]">
                                            2. Vị trí & Không gian rạp
                                        </h3>
                                    </div>

                                    <Controller
                                        name="address"
                                        control={control}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                label="Địa chỉ chi tiết rạp *"
                                                placeholder="VD: Tầng B1, TTTM Vincom Landmark 81, 720A Điện Biên Phủ, P.22, Bình Thạnh..."
                                                fullWidth
                                                size="small"
                                                multiline
                                                rows={2}
                                                slotProps={{
                                                    input: { sx: { borderRadius: "8px", fontSize: "14px" } },
                                                }}
                                                error={!!errors.address}
                                                helperText={errors.address?.message}
                                            />
                                        )}
                                    />

                                    <Controller
                                        name="imageUrl"
                                        control={control}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                label="Đường dẫn ảnh rạp chiếu (URL) *"
                                                placeholder="https://images.unsplash.com/photo-..."
                                                fullWidth
                                                size="small"
                                                slotProps={{
                                                    input: { sx: { borderRadius: "8px", fontSize: "14px" } },
                                                }}
                                                error={!!errors.imageUrl}
                                                helperText={errors.imageUrl?.message || "Nhập link ảnh chất lượng cao để hiển thị trên website & ứng dụng"}
                                            />
                                        )}
                                    />
                                </div>
                            </div>

                            {/* RIGHT COLUMN: LIVE CINEMA CARD PREVIEW (5 cols) */}
                            <div className="col-span-12 lg:col-span-5">
                                <div className="sticky top-2 space-y-2.5">
                                    <div className="flex items-center justify-between px-1">
                                        <div className="flex items-center gap-2">
                                            <span className="w-2 h-2 rounded-full bg-[#1e7b4f]" />
                                            <h4 className="text-xs font-semibold text-[#131416]">
                                                Xem trước thẻ rạp
                                            </h4>
                                        </div>
                                        <span className="text-[11px] font-medium text-[#1d5fbf] bg-[#eef4fc] px-2 py-0.5 rounded">
                                            Live Cinema Showcase
                                        </span>
                                    </div>

                                    <div className="relative rounded-xl bg-[#131416] border border-[#353736] text-white overflow-hidden">
                                        <div className="relative h-44 w-full overflow-hidden bg-[#131416]">
                                            {watchedValues?.imageUrl ? (
                                                <img
                                                    src={watchedValues.imageUrl}
                                                    alt="Hall preview"
                                                    className="w-full h-full object-cover opacity-80 transition-opacity duration-300"
                                                    onError={(e) => {
                                                        e.target.onerror = null;
                                                        e.target.src =
                                                            "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800";
                                                    }}
                                                />
                                            ) : (
                                                <div className="w-full h-full bg-[#1d5fbf]/15 flex flex-col items-center justify-center text-[#cdced1]">
                                                    <ImageOutlinedIcon sx={{ fontSize: 34 }} className="opacity-60 mb-1" />
                                                    <span className="text-xs font-medium">Chưa có ảnh không gian rạp</span>
                                                </div>
                                            )}
                                            <div className="absolute inset-0 bg-[#131416]/45" />

                                            {selectedBrand && (
                                                <div className="absolute top-3 left-3 bg-[#131416]/85 px-2.5 py-1 rounded-md border border-white/20 flex items-center gap-1.5 z-10">
                                                    {selectedBrand.logoUrl && (
                                                        <img
                                                            src={selectedBrand.logoUrl}
                                                            alt={selectedBrand.name}
                                                            className="w-4 h-4 rounded-full object-cover"
                                                        />
                                                    )}
                                                    <span className="text-[11px] font-semibold text-white">
                                                        {selectedBrand.name}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="p-5 space-y-3.5">
                                            <div>
                                                <h3 className="text-base font-semibold text-white leading-snug">
                                                    {watchedValues?.name || "Tên cụm rạp CineMeow..."}
                                                </h3>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className="text-xs font-medium text-[#e8eaec] flex items-center gap-1">
                                                        <LocationOnOutlinedIcon sx={{ fontSize: 13 }} />
                                                        <span>{watchedValues?.city || "Chưa chọn thành phố"}</span>
                                                    </span>
                                                    <span className="text-[#5d5f60]">·</span>
                                                    <span className="text-xs text-[#cdced1] tabular-nums">
                                                        {mode === "edit" ? `${rooms.length} phòng máy` : "Mạng lưới chuẩn quốc tế"}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="p-3 rounded-lg bg-white/5 border border-white/10 text-xs">
                                                <span className="text-[11px] font-medium text-[#cdced1] block">
                                                    Vị trí địa chỉ
                                                </span>
                                                <p className="text-white font-medium text-xs mt-0.5 line-clamp-2">
                                                    {watchedValues?.address || "Chưa nhập địa chỉ chi tiết..."}
                                                </p>
                                            </div>

                                            <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                                                <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 flex items-center gap-2">
                                                    <PhoneInTalkOutlinedIcon sx={{ fontSize: 15 }} className="text-[#dcfae5]" />
                                                    <div>
                                                        <span className="text-[10px] text-[#cdced1] block">Hotline</span>
                                                        <span className="text-xs font-semibold text-white">1900 6017</span>
                                                    </div>
                                                </div>
                                                <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 flex items-center gap-2">
                                                    <AccessTimeOutlinedIcon sx={{ fontSize: 15 }} className="text-[#eef4fc]" />
                                                    <div>
                                                        <span className="text-[10px] text-[#cdced1] block">Giờ mở cửa</span>
                                                        <span className="text-xs font-semibold text-white">08:30 - 00:30</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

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
                                            <span>{mode === "add" ? "Tạo cụm rạp mới" : "Lưu thay đổi"}</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </form>
                ) : (
                    <div className="py-2">
                        <ListRoomTab rooms={rooms} onClose={onClose} cinemaId={cinemaData?.id} cinemaName={cinemaData?.name} />
                        <div className="border-t border-[#f0f1f2] pt-4 mt-6 flex items-center justify-between">
                            <span className="text-xs text-[#5d5f60] tabular-nums">
                                Tổng số {rooms.length} phòng chiếu đang hoạt động tại cụm rạp này
                            </span>
                            <button
                                type="button"
                                onClick={onClose}
                                className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium cursor-pointer transition-colors"
                            >
                                Đóng cửa sổ
                            </button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
