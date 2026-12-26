import React, { useEffect } from "react";
import {
    Dialog,
    TextField,
    CircularProgress,
    InputAdornment,
} from "@mui/material";
import { useForm, useWatch } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useDispatch } from "react-redux";

// Material Icons
import BrandingWatermarkOutlinedIcon from "@mui/icons-material/BrandingWatermarkOutlined";
import BusinessOutlinedIcon from "@mui/icons-material/BusinessOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import PeopleOutlineOutlinedIcon from "@mui/icons-material/PeopleOutlineOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import AutoFixHighOutlinedIcon from "@mui/icons-material/AutoFixHighOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import StarOutlinedIcon from "@mui/icons-material/StarOutlined";
import PhoneInTalkOutlinedIcon from "@mui/icons-material/PhoneInTalkOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import CardGiftcardOutlinedIcon from "@mui/icons-material/CardGiftcardOutlined";
import LanguageOutlinedIcon from "@mui/icons-material/LanguageOutlined";
import LinkOutlinedIcon from "@mui/icons-material/LinkOutlined";
import VerifiedIcon from "@mui/icons-material/Verified";

// Services, Redux & Mock
import useFormServerErrors from "../../hooks/useFormServerErrors.js";
import { useCreateBrandMutation, useUpdateBrandMutation } from "../../services/brandService.js";
import { openSnackbar } from "../../redux/slices/snackbarSlice.js";
import { BRAND_SAMPLE_TEMPLATES } from "../../mock/mockBrands.js";

const EMPTY_BRAND = {
    name: "",
    logoUrl: "",
    description: "",
    employeeCount: 1200,
    backgroundUrl: "",
};

const brandSchema = yup.object().shape({
    name: yup
        .string()
        .required("Tên thương hiệu là bắt buộc")
        .min(2, "Tên thương hiệu phải có ít nhất 2 ký tự")
        .max(100, "Tên thương hiệu không được vượt quá 100 ký tự"),

    description: yup
        .string()
        .required("Mô tả thương hiệu là bắt buộc")
        .max(500, "Mô tả không được vượt quá 500 ký tự"),

    logoUrl: yup
        .string()
        .url("Logo phải là một URL hợp lệ (http/https)")
        .required("Đường dẫn Logo là bắt buộc"),

    employeeCount: yup
        .number()
        .transform((value, originalValue) =>
            String(originalValue).trim() === "" ? null : value
        )
        .nullable()
        .required("Số lượng nhân viên là bắt buộc")
        .min(1, "Số nhân viên tối thiểu là 1")
        .integer("Số nhân viên phải là số nguyên"),

    backgroundUrl: yup
        .string()
        .url("Ảnh bìa phải là một URL hợp lệ (http/https)")
        .required("Đường dẫn ảnh bìa là bắt buộc"),
});

export default function BrandModal({ open, onClose, mode = "add", brandData }) {
    const dispatch = useDispatch();

    const {
        control,
        handleSubmit,
        reset,
        setError,
        formState: { errors },
        register,
    } = useForm({
        resolver: yupResolver(brandSchema),
        defaultValues: EMPTY_BRAND,
    });

    const watchedValues = useWatch({ control });

    const [
        createBrand,
        { isLoading: isCreating, isError: isCreateError, error: createError },
    ] = useCreateBrandMutation();

    const [
        updateBrand,
        { isLoading: isUpdating, isError: isUpdateError, error: updateError },
    ] = useUpdateBrandMutation();

    useFormServerErrors(isCreateError, createError, setError);
    useFormServerErrors(isUpdateError, updateError, setError);

    useEffect(() => {
        if (brandData && open) {
            reset({
                name: brandData.name || "",
                logoUrl: brandData.logoUrl || "",
                description: brandData.description || "",
                employeeCount: brandData.employeeCount || 1200,
                backgroundUrl: brandData.backgroundUrl || "",
            });
        } else if (open) {
            reset(EMPTY_BRAND);
        }
    }, [brandData, open, reset]);

    const handleApplyTemplate = (templateData) => {
        reset({
            ...templateData,
        });
        dispatch(
            openSnackbar({
                message: `Đã nạp mẫu dữ liệu: ${templateData.name}`,
                type: "info",
            })
        );
    };

    const onSubmit = async (data) => {
        try {
            const payload = {
                ...data,
                employeeCount: Number(data.employeeCount),
            };

            if (mode === "add") {
                await createBrand(payload).unwrap();
                dispatch(openSnackbar({ message: "Thêm thương hiệu mới thành công!", type: "success" }));
            } else {
                await updateBrand({ id: brandData.id, ...payload }).unwrap();
                dispatch(openSnackbar({ message: "Cập nhật thương hiệu thành công!", type: "success" }));
            }
            onClose();
        } catch (err) {
            dispatch(
                openSnackbar({
                    message: err?.data?.message || "Đã xảy ra lỗi khi lưu thương hiệu.",
                    type: "error",
                })
            );
        }
    };

    const isSubmitting = isCreating || isUpdating;

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="xl"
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
                        <BrandingWatermarkOutlinedIcon sx={{ fontSize: 20 }} />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold text-[#131416] tracking-tight truncate">
                                {mode === "add" ? "Thêm thương hiệu chiếu mới" : `Hiệu chỉnh: ${brandData?.name || "Thương hiệu"}`}
                            </h2>
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf] shrink-0">
                                {mode === "add" ? "Tạo mới" : "Cập nhật"}
                            </span>
                        </div>
                        <p className="text-xs text-[#5d5f60] mt-0.5 truncate">
                            {mode === "add"
                                ? "Khai báo đối tác thương hiệu chuỗi rạp chiếu, biểu trưng và quy mô nhân sự"
                                : "Cập nhật hồ sơ nhận diện, biểu trưng và thông tin chuỗi rạp chiếu phim"}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {mode === "add" && (
                        <div className="hidden sm:flex items-center gap-1 bg-[#f4f6f8] border border-[#e8eaec] rounded-md p-0.5">
                            <span className="text-[11px] font-medium text-[#5d5f60] px-2 flex items-center gap-1">
                                <AutoFixHighOutlinedIcon sx={{ fontSize: 13 }} className="text-[#a86f0c]" />
                                Mẫu:
                            </span>
                            {BRAND_SAMPLE_TEMPLATES.map((tpl) => (
                                <button
                                    key={tpl.name}
                                    type="button"
                                    onClick={() => handleApplyTemplate(tpl.data)}
                                    className="px-2 py-1 text-xs font-medium text-[#131416] hover:text-[#1d5fbf] hover:bg-white rounded transition-colors cursor-pointer"
                                >
                                    <span>{tpl.name}</span>
                                </button>
                            ))}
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

            {/* 2. MODAL BODY */}
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* LEFT COLUMN: Input Form (6 cols) */}
                        <div className="lg:col-span-6 flex flex-col gap-5">
                            <div className="flex flex-col gap-4 p-5 rounded-lg bg-white border border-[#e8eaec]">
                                <div className="flex items-center justify-between border-b border-[#f0f1f2] pb-2.5">
                                    <div className="flex items-center gap-2">
                                        <BusinessOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                        <h3 className="text-xs font-semibold text-[#131416]">
                                            1. Thông tin nhận diện thương hiệu
                                        </h3>
                                    </div>
                                    <span className="text-[11px] text-[#5d5f60]">
                                        Định danh chính
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="sm:col-span-2">
                                        <TextField
                                            label="Tên thương hiệu chuỗi rạp *"
                                            placeholder="VD: CineMeow Cinema, CJ CGV Vietnam, Galaxy Cinema..."
                                            {...register("name")}
                                            error={!!errors.name}
                                            helperText={errors.name?.message}
                                            fullWidth
                                            size="small"
                                        />
                                    </div>

                                    <div className="sm:col-span-2">
                                        <TextField
                                            label="Tổng số lượng nhân sự toàn hệ thống *"
                                            placeholder="VD: 1500"
                                            type="number"
                                            {...register("employeeCount")}
                                            error={!!errors.employeeCount}
                                            helperText={errors.employeeCount?.message || "Tổng nhân sự vận hành, quản lý rạp và dịch vụ khách hàng"}
                                            fullWidth
                                            size="small"
                                            InputProps={{
                                                startAdornment: (
                                                    <InputAdornment position="start">
                                                        <PeopleOutlineOutlinedIcon sx={{ fontSize: 18, color: "text.secondary" }} />
                                                    </InputAdornment>
                                                ),
                                                endAdornment: (
                                                    <InputAdornment position="end">
                                                        <span className="text-xs font-medium text-[#5d5f60]">Nhân sự</span>
                                                    </InputAdornment>
                                                ),
                                            }}
                                        />
                                    </div>

                                    <div className="sm:col-span-2">
                                        <TextField
                                            label="Mô tả & Tầm nhìn thương hiệu *"
                                            placeholder="Giới thiệu thông điệp, quy mô phòng chiếu, dịch vụ nổi bật và trải nghiệm điện ảnh..."
                                            multiline
                                            rows={4}
                                            {...register("description")}
                                            error={!!errors.description}
                                            helperText={errors.description?.message}
                                            fullWidth
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-col gap-4 p-5 rounded-lg bg-white border border-[#e8eaec]">
                                <div className="flex items-center justify-between border-b border-[#f0f1f2] pb-2.5">
                                    <div className="flex items-center gap-2">
                                        <ImageOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                        <h3 className="text-xs font-semibold text-[#131416]">
                                            2. Biểu trưng & Ảnh bìa nhận diện
                                        </h3>
                                    </div>
                                    <span className="text-[11px] text-[#5d5f60]">
                                        Media Assets
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 gap-4">
                                    <TextField
                                        label="Đường dẫn Logo biểu trưng (URL) *"
                                        placeholder="https://.../logo.png"
                                        {...register("logoUrl")}
                                        error={!!errors.logoUrl}
                                        helperText={errors.logoUrl?.message || "Khuyến nghị ảnh PNG/SVG nền trong suốt, tỉ lệ vuông 1:1"}
                                        fullWidth
                                        size="small"
                                        InputProps={{
                                            startAdornment: (
                                                <InputAdornment position="start">
                                                    <LinkOutlinedIcon sx={{ fontSize: 18, color: "text.secondary" }} />
                                                </InputAdornment>
                                            ),
                                        }}
                                    />

                                    <TextField
                                        label="Đường dẫn Ảnh bìa / Background (URL) *"
                                        placeholder="https://.../banner.jpg"
                                        {...register("backgroundUrl")}
                                        error={!!errors.backgroundUrl}
                                        helperText={errors.backgroundUrl?.message || "Khuyến nghị ảnh phong cảnh 16:9 độ phân giải cao (1920x1080px)"}
                                        fullWidth
                                        size="small"
                                        InputProps={{
                                            startAdornment: (
                                                <InputAdornment position="start">
                                                    <ImageOutlinedIcon sx={{ fontSize: 18, color: "text.secondary" }} />
                                                </InputAdornment>
                                            ),
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* RIGHT COLUMN: LIVE BRANDPAGE PREVIEW (6 cols) */}
                        <div className="lg:col-span-6">
                            <div className="sticky top-2 space-y-2.5">
                                <div className="flex items-center justify-between px-1 text-xs">
                                    <div className="flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full bg-[#1e7b4f]" />
                                        <span className="font-semibold text-[#131416]">
                                            Xem trước giao diện khách hàng
                                        </span>
                                    </div>
                                    <span className="text-[11px] font-medium text-[#1d5fbf] bg-[#eef4fc] px-2 py-0.5 rounded">
                                        client-frontend / BrandPage
                                    </span>
                                </div>

                                <div className="relative w-full overflow-hidden bg-[#131416] border border-[#353736] rounded-xl text-white select-none p-5 sm:p-6">
                                    <div
                                        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-35"
                                        style={{
                                            backgroundImage: `url(${watchedValues.backgroundUrl || "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1920&q=80"})`,
                                        }}
                                    />
                                    <div className="absolute inset-0 bg-[#131416]/65" />

                                    <div className="relative z-10 flex flex-col md:flex-row md:items-end gap-5">
                                        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg overflow-hidden bg-[#131416]/90 border border-white/20 p-2 flex items-center justify-center shrink-0">
                                            {watchedValues.logoUrl ? (
                                                <img
                                                    src={watchedValues.logoUrl}
                                                    alt={watchedValues.name || "Brand Logo"}
                                                    className="w-full h-full object-contain"
                                                    onError={(e) => {
                                                        e.currentTarget.src =
                                                            "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=150";
                                                    }}
                                                />
                                            ) : (
                                                <span className="font-semibold text-sm text-[#e8eaec]">LOGO</span>
                                            )}
                                        </div>

                                        <div className="flex-1 space-y-2 min-w-0">
                                            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#1d5fbf]/30 border border-[#1d5fbf]/50 text-[#eef4fc] text-[11px] font-medium">
                                                <ShieldOutlinedIcon sx={{ fontSize: 13 }} />
                                                <span>Đối tác chính thức CineMeow</span>
                                            </div>

                                            <div className="flex items-center gap-1.5">
                                                <h1 className="text-xl sm:text-2xl font-semibold text-white tracking-tight leading-tight line-clamp-1">
                                                    {watchedValues.name || "Tên thương hiệu đối tác"}
                                                </h1>
                                                <VerifiedIcon sx={{ fontSize: 17 }} className="text-[#eef4fc] shrink-0" />
                                            </div>

                                            <p className="text-xs font-medium text-[#cdced1] line-clamp-1">
                                                Thế giới điện ảnh vượt mọi giới hạn & Đẳng cấp giải trí quốc tế
                                            </p>

                                            <p className="text-xs text-[#e8eaec]/90 leading-relaxed line-clamp-3">
                                                {watchedValues.description ||
                                                    "Mô tả thương hiệu, quy mô phòng chiếu và dịch vụ sẽ hiển thị tại đây khi bạn nhập nội dung..."}
                                            </p>

                                            <div className="flex flex-wrap items-center gap-2 pt-1 tabular-nums">
                                                <div className="flex items-center gap-1 px-2 py-1 rounded bg-black/50 border border-white/15 text-[11px] text-[#e8eaec]">
                                                    <LocationOnOutlinedIcon sx={{ fontSize: 13 }} />
                                                    <span>18+ Cụm rạp toàn quốc</span>
                                                </div>
                                                <div className="flex items-center gap-1 px-2 py-1 rounded bg-black/50 border border-white/15 text-[11px] text-[#e8eaec]">
                                                    <PeopleOutlineOutlinedIcon sx={{ fontSize: 13 }} />
                                                    <span>
                                                        {Number(watchedValues.employeeCount || 0).toLocaleString("vi-VN")} nhân sự
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1 px-2 py-1 rounded bg-black/50 border border-white/15 text-[11px] text-[#e8eaec]">
                                                    <StarOutlinedIcon sx={{ fontSize: 13 }} />
                                                    <span>4.9 / 5.0 Đánh giá</span>
                                                </div>
                                                <div className="flex items-center gap-1 px-2 py-1 rounded bg-black/50 border border-white/15 text-[11px] text-[#e8eaec]">
                                                    <PhoneInTalkOutlinedIcon sx={{ fontSize: 13 }} />
                                                    <span>Hotline: 1900 6017</span>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2 pt-2">
                                                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#1d5fbf] text-white font-semibold text-[11px] select-none">
                                                    <CalendarMonthOutlinedIcon sx={{ fontSize: 13 }} />
                                                    <span>Xem lịch chiếu tại rạp này</span>
                                                </div>

                                                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 text-white font-medium text-[11px] border border-white/20 select-none">
                                                    <CardGiftcardOutlinedIcon sx={{ fontSize: 13 }} />
                                                    <span>Ưu đãi rạp</span>
                                                </div>

                                                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-black/40 text-[#e8eaec] font-medium text-[11px] border border-white/15 select-none">
                                                    <LanguageOutlinedIcon sx={{ fontSize: 13 }} />
                                                    <span>Website chính thức</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-5 pt-4 border-t border-white/15 relative z-10">
                                        <div className="flex items-center justify-between mb-2.5">
                                            <span className="text-xs font-medium text-[#e8eaec]">
                                                Đẳng cấp phòng chiếu tại {watchedValues.name || "hệ thống rạp"}
                                            </span>
                                            <span className="text-[11px] text-[#cdced1]">
                                                Chuẩn trải nghiệm quốc tế
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div className="p-2.5 rounded-lg bg-black/45 border border-white/10">
                                                <div className="flex items-center justify-between mb-1">
                                                    <span className="font-semibold text-white text-xs">
                                                        IMAX Laser & 4DX
                                                    </span>
                                                    <span className="px-1.5 py-0.5 rounded bg-[#1d5fbf]/30 text-[#eef4fc] text-[10px] font-medium">
                                                        Độc quyền
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-[#cdced1] leading-tight">
                                                    Màn hình cong khổng lồ, âm thanh vòm 12 kênh sống động.
                                                </p>
                                            </div>
                                            <div className="p-2.5 rounded-lg bg-black/45 border border-white/10">
                                                <div className="flex items-center justify-between mb-1">
                                                    <span className="font-semibold text-white text-xs">
                                                        Gold Class & VIP
                                                    </span>
                                                    <span className="px-1.5 py-0.5 rounded bg-[#a86f0c]/30 text-[#fffbeb] text-[10px] font-medium">
                                                        Thượng hạng
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-[#cdced1] leading-tight">
                                                    Ghế sofa bọc da ngả điện, phục vụ cà phê và ẩm thực tại chỗ.
                                                </p>
                                            </div>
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
                            disabled={isSubmitting}
                            className="h-8 px-4 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
                        >
                            {isSubmitting ? (
                                <>
                                    <CircularProgress size={14} color="inherit" />
                                    <span>Đang xử lý...</span>
                                </>
                            ) : (
                                <>
                                    <CheckCircleOutlineOutlinedIcon sx={{ fontSize: 16 }} />
                                    <span>{mode === "add" ? "Tạo mới" : "Lưu thay đổi"}</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </form>
        </Dialog>
    );
}
