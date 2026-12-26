import React, { useEffect, useMemo } from "react";
import { CircularProgress, Dialog, Tooltip } from "@mui/material";
import { Controller, useForm, useFieldArray } from "react-hook-form";
import { useDispatch } from "react-redux";
import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import dayjs from "dayjs";

// Material Icons
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import LocalActivityOutlinedIcon from "@mui/icons-material/LocalActivityOutlined";
import FastfoodOutlinedIcon from "@mui/icons-material/FastfoodOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import AutoFixHighOutlinedIcon from "@mui/icons-material/AutoFixHighOutlined";
import SellOutlinedIcon from "@mui/icons-material/SellOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";

// Services, Hooks & Constants
import {
    useCreatePromotionMutation,
    useUpdatePromotionMutation,
} from "../../services/promotionService.js";
import useFormServerErrors from "../../hooks/useFormServerErrors.js";
import { openSnackbar } from "../../redux/slices/snackbarSlice.js";
import {
    PROMOTION_TYPES,
    CONDITION_TYPES,
    PROMOTION_STATUS_OPTIONS,
} from "../../constants/promotionConstants.js";
import { PROMOTION_PRESETS } from "../../mock/mockPromotions.js";

const schema = yup.object().shape({
    code: yup
        .string()
        .trim()
        .required("Vui lòng nhập mã ưu đãi.")
        .matches(/^[A-Z0-9_-]+$/, "Mã chỉ được chứa chữ hoa, số, dấu gạch ngang hoặc gạch dưới.")
        .max(30, "Mã không được vượt quá 30 ký tự."),
    name: yup
        .string()
        .trim()
        .required("Vui lòng nhập tên chương trình khuyến mãi.")
        .max(150, "Tên không được vượt quá 150 ký tự."),
    description: yup
        .string()
        .trim()
        .max(500, "Mô tả không vượt quá 500 ký tự.")
        .nullable(),
    type: yup.string().required("Vui lòng chọn loại ưu đãi."),
    value: yup
        .number()
        .typeError("Giá trị giảm phải là một số hợp lệ.")
        .positive("Giá trị giảm phải lớn hơn 0.")
        .required("Vui lòng nhập mức giảm giá."),
    minOrderValue: yup
        .number()
        .typeError("Đơn hàng tối thiểu phải là số hợp lệ.")
        .min(0, "Giá trị không được âm.")
        .nullable(),
    usageLimit: yup
        .number()
        .typeError("Giới hạn lượt dùng phải là số hợp lệ.")
        .min(0, "Lượt dùng không được âm.")
        .nullable(),
    startDate: yup.string().required("Vui lòng chọn ngày giờ bắt đầu áp dụng."),
    endDate: yup
        .string()
        .required("Vui lòng chọn ngày giờ kết thúc chương trình.")
        .test("is-after-start", "Ngày kết thúc phải diễn ra sau ngày bắt đầu.", function (val) {
            const { startDate } = this.parent;
            if (!startDate || !val) return true;
            return dayjs(val).isAfter(dayjs(startDate));
        }),
    status: yup.string().required("Vui lòng chọn trạng thái."),
    forGuest: yup.boolean(),
    applyFnb: yup.boolean(),
    applyTicket: yup.boolean(),
});

export default function PromotionModal({ open, onClose, mode = "add", itemData }) {
    const dispatch = useDispatch();

    const {
        control,
        handleSubmit,
        reset,
        watch,
        setValue,
        setError,
        formState: { errors },
    } = useForm({
        resolver: yupResolver(schema),
        defaultValues: {
            code: "",
            name: "",
            description: "",
            type: "PERCENTAGE",
            value: 10,
            minOrderValue: 0,
            usageLimit: 500,
            status: "ACTIVE",
            startDate: dayjs().format("YYYY-MM-DDTHH:mm"),
            endDate: dayjs().add(30, "day").format("YYYY-MM-DDTHH:mm"),
            forGuest: true,
            applyFnb: true,
            applyTicket: true,
            conditions: [],
        },
    });

    const { fields, append, remove } = useFieldArray({
        control,
        name: "conditions",
    });

    const [
        createPromotion,
        { isLoading: isCreating, isError: isCreateError, error: createError },
    ] = useCreatePromotionMutation();

    const [
        updatePromotion,
        { isLoading: isUpdating, isError: isUpdateError, error: updateError },
    ] = useUpdatePromotionMutation();

    useFormServerErrors(isCreateError, createError, setError);
    useFormServerErrors(isUpdateError, updateError, setError);

    const watchedCode = watch("code");
    const watchedName = watch("name");
    const watchedType = watch("type");
    const watchedValue = watch("value");
    const watchedMinOrder = watch("minOrderValue");
    const watchedEndDate = watch("endDate");
    const watchedStatus = watch("status");
    const watchedForGuest = watch("forGuest");
    const watchedApplyFnb = watch("applyFnb");
    const watchedApplyTicket = watch("applyTicket");

    useEffect(() => {
        if (open) {
            if (mode === "edit" && itemData) {
                reset({
                    code: itemData.code || "",
                    name: itemData.name || "",
                    description: itemData.description || "",
                    type: itemData.type || "PERCENTAGE",
                    value: itemData.value ? Number(itemData.value) : 0,
                    minOrderValue: itemData.minOrderValue ? Number(itemData.minOrderValue) : 0,
                    usageLimit: itemData.usageLimit ? Number(itemData.usageLimit) : 0,
                    status: itemData.status || "ACTIVE",
                    startDate: itemData.startDate
                        ? dayjs(itemData.startDate).format("YYYY-MM-DDTHH:mm")
                        : dayjs().format("YYYY-MM-DDTHH:mm"),
                    endDate: itemData.endDate
                        ? dayjs(itemData.endDate).format("YYYY-MM-DDTHH:mm")
                        : dayjs().add(30, "day").format("YYYY-MM-DDTHH:mm"),
                    forGuest: !!(itemData.forGuest ?? itemData.isForGuest),
                    applyFnb: !!(itemData.applyFnb ?? itemData.isApplyFnb),
                    applyTicket: !!(itemData.applyTicket ?? itemData.isApplyTicket),
                    conditions: Array.isArray(itemData.conditions)
                        ? itemData.conditions.map((c) => ({
                              id: c.id,
                              type: c.type || "SEAT_TYPE",
                              value: c.value || "",
                          }))
                        : [],
                });
            } else {
                reset({
                    code: "",
                    name: "",
                    description: "",
                    type: "PERCENTAGE",
                    value: 10,
                    minOrderValue: 0,
                    usageLimit: 500,
                    status: "ACTIVE",
                    startDate: dayjs().format("YYYY-MM-DDTHH:mm"),
                    endDate: dayjs().add(30, "day").format("YYYY-MM-DDTHH:mm"),
                    forGuest: true,
                    applyFnb: true,
                    applyTicket: true,
                    conditions: [],
                });
            }
        }
    }, [open, mode, itemData, reset]);

    const handleApplyPreset = (preset) => {
        setValue("code", preset.code, { shouldValidate: true });
        setValue("name", preset.name, { shouldValidate: true });
        setValue("type", preset.type, { shouldValidate: true });
        setValue("value", preset.value, { shouldValidate: true });
        setValue("minOrderValue", preset.minOrderValue, { shouldValidate: true });
        setValue("applyTicket", preset.applyTicket);
        setValue("applyFnb", preset.applyFnb);
        setValue("forGuest", preset.forGuest);
        setValue("status", preset.status);
    };

    const onSubmit = async (formData) => {
        try {
            const payload = {
                code: formData.code.toUpperCase().trim(),
                name: formData.name.trim(),
                description: formData.description?.trim() || "",
                type: formData.type,
                value: Number(formData.value),
                minOrderValue: Number(formData.minOrderValue || 0),
                usageLimit: Number(formData.usageLimit || 0),
                startDate: formData.startDate ? `${formData.startDate}:00` : null,
                endDate: formData.endDate ? `${formData.endDate}:00` : null,
                status: formData.status,
                forGuest: !!formData.forGuest,
                applyFnb: !!formData.applyFnb,
                applyTicket: !!formData.applyTicket,
                conditions: formData.conditions
                    ?.filter((c) => c.type && c.value?.trim())
                    .map((c) => ({
                        type: c.type,
                        value: c.value.trim(),
                    })),
            };

            if (mode === "add") {
                await createPromotion(payload).unwrap();
                dispatch(
                    openSnackbar({
                        message: `Đã khởi tạo thành công mã khuyến mãi "${payload.code}"!`,
                        type: "success",
                    })
                );
            } else {
                await updatePromotion({ id: itemData.id, ...payload }).unwrap();
                dispatch(
                    openSnackbar({
                        message: `Cập nhật thành công chương trình ưu đãi "${payload.code}"!`,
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
                        err?.error ||
                        "Thao tác thất bại. Vui lòng kiểm tra lại thông tin.",
                    type: "error",
                })
            );
        }
    };

    const isSubmitting = isCreating || isUpdating;

    const formattedDiscountDisplay = useMemo(() => {
        if (!watchedValue && watchedValue !== 0) return "GIẢM 0%";
        if (watchedType === "PERCENTAGE") {
            return `GIẢM ${watchedValue}%`;
        }
        return `GIẢM ${Number(watchedValue).toLocaleString("vi-VN")} ₫`;
    }, [watchedType, watchedValue]);

    return (
        <Dialog
            open={open}
            onClose={isSubmitting ? undefined : onClose}
            fullWidth
            maxWidth="xl"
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
            {/* 1. MODAL HEADER (AdminModalHeader spec) */}
            <div className="px-6 py-4 border-b border-[#f0f1f2] flex items-center justify-between bg-white shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#f4f6f8] text-[#1d5fbf] flex items-center justify-center shrink-0">
                        <ConfirmationNumberOutlinedIcon sx={{ fontSize: 20 }} />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold text-[#131416] tracking-tight truncate">
                                {mode === "add"
                                    ? "Thêm mã ưu đãi / khuyến mãi mới"
                                    : `Hiệu chỉnh ưu đãi: ${itemData?.code || ""}`}
                            </h2>
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf] shrink-0">
                                {mode === "add" ? "Tạo mới" : "Cập nhật"}
                            </span>
                        </div>
                        <p className="text-xs text-[#5d5f60] mt-0.5 truncate">
                            Cấu hình thể lệ giảm giá, thời hạn hiệu lực và điều kiện áp dụng tại chuỗi rạp CineMeow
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
                            {PROMOTION_PRESETS.map((preset, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => handleApplyPreset(preset)}
                                    className="px-2 py-1 rounded text-xs font-medium text-[#131416] hover:text-[#1d5fbf] hover:bg-white transition-colors cursor-pointer"
                                >
                                    {preset.label}
                                </button>
                            ))}
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="w-8 h-8 rounded-md hover:bg-[#ebedee] text-[#5d5f60] hover:text-[#131416] transition-colors flex items-center justify-center cursor-pointer disabled:opacity-50"
                        title="Đóng cửa sổ"
                        aria-label="Đóng cửa sổ"
                    >
                        <CloseOutlinedIcon sx={{ fontSize: 18 }} />
                    </button>
                </div>
            </div>

            {/* 2. MODAL BODY */}
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
                <div className="flex-1 overflow-y-auto px-6 py-5 bg-white">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* LEFT COLUMN: Input Form */}
                        <div className="lg:col-span-7 space-y-5">
                            {/* Card 1 */}
                            <div className="p-5 bg-white rounded-lg border border-[#e8eaec] space-y-4">
                                <div className="flex items-center gap-2 pb-2.5 border-b border-[#f0f1f2]">
                                    <SellOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                    <h3 className="text-xs font-semibold text-[#131416]">
                                        1. Thông tin nhận diện &amp; Mã ưu đãi
                                    </h3>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                            Mã Voucher / Coupon <span className="text-[#c4242a]">*</span>
                                        </label>
                                        <Controller
                                            name="code"
                                            control={control}
                                            render={({ field }) => (
                                                <div>
                                                    <input
                                                        {...field}
                                                        type="text"
                                                        placeholder="VD: CINEMEOW20"
                                                        onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                                                        className={`w-full px-3.5 py-2 text-xs font-semibold rounded-lg border ${
                                                            errors.code
                                                                ? "border-[#c4242a] bg-[#ffedea]/40"
                                                                : "border-[#e8eaec] bg-[#f9fbfc] focus:bg-white"
                                                        } focus:border-[#1d5fbf] focus:outline-none transition-colors text-[#131416]`}
                                                    />
                                                    {errors.code && (
                                                        <p className="mt-1 text-[11px] text-[#c4242a] font-medium">
                                                            {errors.code.message}
                                                        </p>
                                                    )}
                                                </div>
                                            )}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                            Trạng thái áp dụng <span className="text-[#c4242a]">*</span>
                                        </label>
                                        <Controller
                                            name="status"
                                            control={control}
                                            render={({ field }) => (
                                                <select
                                                    {...field}
                                                    className="w-full px-3.5 py-2 text-xs font-medium rounded-lg border border-[#e8eaec] bg-[#f9fbfc] focus:bg-white focus:border-[#1d5fbf] focus:outline-none transition-colors cursor-pointer text-[#131416]"
                                                >
                                                    {PROMOTION_STATUS_OPTIONS.map((opt) => (
                                                        <option key={opt.value} value={opt.value}>
                                                            {opt.label}
                                                        </option>
                                                    ))}
                                                </select>
                                            )}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                        Tên chương trình ưu đãi <span className="text-[#c4242a]">*</span>
                                    </label>
                                    <Controller
                                        name="name"
                                        control={control}
                                        render={({ field }) => (
                                            <div>
                                                <input
                                                    {...field}
                                                    type="text"
                                                    placeholder="VD: Tri Ân Khách Hàng - Giảm 20% Vé Xem Phim & F&B"
                                                    className={`w-full px-3.5 py-2 text-xs font-medium rounded-lg border ${
                                                        errors.name
                                                            ? "border-[#c4242a] bg-[#ffedea]/40"
                                                            : "border-[#e8eaec] bg-[#f9fbfc] focus:bg-white"
                                                    } focus:border-[#1d5fbf] focus:outline-none transition-colors text-[#131416]`}
                                                />
                                                {errors.name && (
                                                    <p className="mt-1 text-[11px] text-[#c4242a] font-medium">
                                                        {errors.name.message}
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                        Mô tả chi tiết thể lệ
                                    </label>
                                    <Controller
                                        name="description"
                                        control={control}
                                        render={({ field }) => (
                                            <textarea
                                                {...field}
                                                rows={2}
                                                placeholder="Mô tả quyền lợi, đối tượng được hưởng ưu đãi hoặc ghi chú lưu ý..."
                                                className="w-full px-3.5 py-2 text-xs font-medium rounded-lg border border-[#e8eaec] bg-[#f9fbfc] focus:bg-white focus:border-[#1d5fbf] focus:outline-none transition-colors text-[#131416] resize-none"
                                            />
                                        )}
                                    />
                                </div>
                            </div>

                            {/* Card 2 */}
                            <div className="p-5 bg-white rounded-lg border border-[#e8eaec] space-y-4">
                                <div className="flex items-center gap-2 pb-2.5 border-b border-[#f0f1f2]">
                                    <LocalActivityOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                    <h3 className="text-xs font-semibold text-[#131416]">
                                        2. Hình thức &amp; Định mức giảm giá
                                    </h3>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                            Loại hình giảm giá <span className="text-[#c4242a]">*</span>
                                        </label>
                                        <Controller
                                            name="type"
                                            control={control}
                                            render={({ field }) => (
                                                <select
                                                    {...field}
                                                    className="w-full px-3.5 py-2 text-xs font-medium rounded-lg border border-[#e8eaec] bg-[#f9fbfc] focus:bg-white focus:border-[#1d5fbf] focus:outline-none transition-colors cursor-pointer text-[#131416]"
                                                >
                                                    {PROMOTION_TYPES.map((t) => (
                                                        <option key={t.value} value={t.value}>
                                                            {t.label}
                                                        </option>
                                                    ))}
                                                </select>
                                            )}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                            {watchedType === "PERCENTAGE" ? "Mức giảm (%)" : "Mức giảm (VNĐ)"}{" "}
                                            <span className="text-[#c4242a]">*</span>
                                        </label>
                                        <Controller
                                            name="value"
                                            control={control}
                                            render={({ field }) => (
                                                <div>
                                                    <input
                                                        {...field}
                                                        type="number"
                                                        placeholder={watchedType === "PERCENTAGE" ? "VD: 20" : "VD: 50000"}
                                                        className={`w-full px-3.5 py-2 text-xs font-semibold rounded-lg border ${
                                                            errors.value
                                                                ? "border-[#c4242a] bg-[#ffedea]/40"
                                                                : "border-[#e8eaec] bg-[#f9fbfc] focus:bg-white"
                                                        } focus:border-[#1d5fbf] focus:outline-none transition-colors text-[#131416] tabular-nums`}
                                                    />
                                                    {errors.value && (
                                                        <p className="mt-1 text-[11px] text-[#c4242a] font-medium">
                                                            {errors.value.message}
                                                        </p>
                                                    )}
                                                </div>
                                            )}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                            Đơn hàng tối thiểu (VNĐ)
                                        </label>
                                        <Controller
                                            name="minOrderValue"
                                            control={control}
                                            render={({ field }) => (
                                                <input
                                                    {...field}
                                                    type="number"
                                                    placeholder="VD: 100000 (0 nếu không yêu cầu)"
                                                    className="w-full px-3.5 py-2 text-xs font-medium rounded-lg border border-[#e8eaec] bg-[#f9fbfc] focus:bg-white focus:border-[#1d5fbf] focus:outline-none transition-colors text-[#131416] tabular-nums"
                                                />
                                            )}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                            Giới hạn lượt dùng toàn hệ thống
                                        </label>
                                        <Controller
                                            name="usageLimit"
                                            control={control}
                                            render={({ field }) => (
                                                <input
                                                    {...field}
                                                    type="number"
                                                    placeholder="VD: 500 (0 = không giới hạn)"
                                                    className="w-full px-3.5 py-2 text-xs font-medium rounded-lg border border-[#e8eaec] bg-[#f9fbfc] focus:bg-white focus:border-[#1d5fbf] focus:outline-none transition-colors text-[#131416] tabular-nums"
                                                />
                                            )}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Card 3 */}
                            <div className="p-5 bg-white rounded-lg border border-[#e8eaec] space-y-4">
                                <div className="flex items-center gap-2 pb-2.5 border-b border-[#f0f1f2]">
                                    <CalendarMonthOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                    <h3 className="text-xs font-semibold text-[#131416]">
                                        3. Thời gian hiệu lực &amp; Phạm vi áp dụng
                                    </h3>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                            Thời gian bắt đầu <span className="text-[#c4242a]">*</span>
                                        </label>
                                        <Controller
                                            name="startDate"
                                            control={control}
                                            render={({ field }) => (
                                                <div>
                                                    <input
                                                        {...field}
                                                        type="datetime-local"
                                                        className={`w-full px-3.5 py-2 text-xs font-medium rounded-lg border ${
                                                            errors.startDate
                                                                ? "border-[#c4242a] bg-[#ffedea]/40"
                                                                : "border-[#e8eaec] bg-[#f9fbfc] focus:bg-white"
                                                        } focus:border-[#1d5fbf] focus:outline-none transition-colors text-[#131416] tabular-nums`}
                                                    />
                                                    {errors.startDate && (
                                                        <p className="mt-1 text-[11px] text-[#c4242a] font-medium">
                                                            {errors.startDate.message}
                                                        </p>
                                                    )}
                                                </div>
                                            )}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                            Thời gian kết thúc <span className="text-[#c4242a]">*</span>
                                        </label>
                                        <Controller
                                            name="endDate"
                                            control={control}
                                            render={({ field }) => (
                                                <div>
                                                    <input
                                                        {...field}
                                                        type="datetime-local"
                                                        className={`w-full px-3.5 py-2 text-xs font-medium rounded-lg border ${
                                                            errors.endDate
                                                                ? "border-[#c4242a] bg-[#ffedea]/40"
                                                                : "border-[#e8eaec] bg-[#f9fbfc] focus:bg-white"
                                                        } focus:border-[#1d5fbf] focus:outline-none transition-colors text-[#131416] tabular-nums`}
                                                    />
                                                    {errors.endDate && (
                                                        <p className="mt-1 text-[11px] text-[#c4242a] font-medium">
                                                            {errors.endDate.message}
                                                        </p>
                                                    )}
                                                </div>
                                            )}
                                        />
                                    </div>
                                </div>

                                <div className="pt-2 border-t border-[#f0f1f2]">
                                    <label className="block text-xs font-semibold text-[#131416] mb-2">
                                        Phạm vi kích hoạt ưu đãi:
                                    </label>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                        <Controller
                                            name="applyTicket"
                                            control={control}
                                            render={({ field }) => (
                                                <label
                                                    className={`flex items-center gap-2 p-2.5 rounded-lg border transition-colors cursor-pointer select-none text-xs font-semibold ${
                                                        field.value
                                                            ? "border-[#1d5fbf] bg-[#eef4fc] text-[#1d5fbf]"
                                                            : "border-[#e8eaec] bg-[#f9fbfc] text-[#5d5f60] hover:bg-[#f4f6f8]"
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={field.value}
                                                        onChange={(e) => field.onChange(e.target.checked)}
                                                        className="w-4 h-4 rounded accent-[#1d5fbf]"
                                                    />
                                                    <LocalActivityOutlinedIcon sx={{ fontSize: 16 }} />
                                                    <span>Vé xem phim</span>
                                                </label>
                                            )}
                                        />

                                        <Controller
                                            name="applyFnb"
                                            control={control}
                                            render={({ field }) => (
                                                <label
                                                    className={`flex items-center gap-2 p-2.5 rounded-lg border transition-colors cursor-pointer select-none text-xs font-semibold ${
                                                        field.value
                                                            ? "border-[#1d5fbf] bg-[#eef4fc] text-[#1d5fbf]"
                                                            : "border-[#e8eaec] bg-[#f9fbfc] text-[#5d5f60] hover:bg-[#f4f6f8]"
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={field.value}
                                                        onChange={(e) => field.onChange(e.target.checked)}
                                                        className="w-4 h-4 rounded accent-[#1d5fbf]"
                                                    />
                                                    <FastfoodOutlinedIcon sx={{ fontSize: 16 }} />
                                                    <span>Combo F&amp;B</span>
                                                </label>
                                            )}
                                        />

                                        <Controller
                                            name="forGuest"
                                            control={control}
                                            render={({ field }) => (
                                                <label
                                                    className={`flex items-center gap-2 p-2.5 rounded-lg border transition-colors cursor-pointer select-none text-xs font-semibold ${
                                                        field.value
                                                            ? "border-[#1d5fbf] bg-[#eef4fc] text-[#1d5fbf]"
                                                            : "border-[#e8eaec] bg-[#f9fbfc] text-[#5d5f60] hover:bg-[#f4f6f8]"
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={field.value}
                                                        onChange={(e) => field.onChange(e.target.checked)}
                                                        className="w-4 h-4 rounded accent-[#1d5fbf]"
                                                    />
                                                    <PersonOutlineOutlinedIcon sx={{ fontSize: 16 }} />
                                                    <span>Khách vãng lai</span>
                                                </label>
                                            )}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Card 4 */}
                            <div className="p-5 bg-white rounded-lg border border-[#e8eaec] space-y-3.5">
                                <div className="flex items-center justify-between pb-2.5 border-b border-[#f0f1f2]">
                                    <div className="flex items-center gap-2">
                                        <InfoOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                        <h3 className="text-xs font-semibold text-[#131416]">
                                            4. Ràng buộc &amp; Điều kiện đặc biệt ({fields.length})
                                        </h3>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => append({ type: "SEAT_TYPE", value: "" })}
                                        className="px-2.5 py-1 text-xs font-semibold text-[#1d5fbf] hover:bg-[#eef4fc] rounded-md transition-colors flex items-center gap-1 cursor-pointer"
                                    >
                                        <AddOutlinedIcon sx={{ fontSize: 15 }} />
                                        <span>Thêm điều kiện</span>
                                    </button>
                                </div>

                                {fields.length === 0 ? (
                                    <p className="text-xs text-[#5d5f60] py-1">
                                        Chưa có điều kiện ràng buộc. Mã sẽ áp dụng rộng rãi cho mọi khách hàng và phòng chiếu hợp lệ.
                                    </p>
                                ) : (
                                    <div className="space-y-2.5">
                                        {fields.map((fieldItem, idx) => (
                                            <div
                                                key={fieldItem.id}
                                                className="grid grid-cols-12 gap-2 p-2.5 bg-[#f4f6f8] rounded-lg border border-[#e8eaec] items-center"
                                            >
                                                <div className="col-span-5">
                                                    <Controller
                                                        name={`conditions.${idx}.type`}
                                                        control={control}
                                                        render={({ field }) => (
                                                            <select
                                                                {...field}
                                                                className="w-full px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#e8eaec] bg-white focus:border-[#1d5fbf] focus:outline-none transition-colors cursor-pointer text-[#131416]"
                                                            >
                                                                {CONDITION_TYPES.map((c) => (
                                                                    <option key={c.value} value={c.value}>
                                                                        {c.label}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        )}
                                                    />
                                                </div>
                                                <div className="col-span-6">
                                                    <Controller
                                                        name={`conditions.${idx}.value`}
                                                        control={control}
                                                        render={({ field }) => (
                                                            <input
                                                                {...field}
                                                                type="text"
                                                                placeholder="Nhập giá trị ràng buộc..."
                                                                className="w-full px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#e8eaec] bg-white focus:border-[#1d5fbf] focus:outline-none transition-colors text-[#131416]"
                                                            />
                                                        )}
                                                    />
                                                </div>
                                                <div className="col-span-1 flex justify-center">
                                                    <Tooltip title="Xóa điều kiện" arrow>
                                                        <button
                                                            type="button"
                                                            onClick={() => remove(idx)}
                                                            className="p-1 rounded text-[#c4242a] hover:bg-[#ffedea] transition-colors cursor-pointer"
                                                        >
                                                            <DeleteOutlineOutlinedIcon sx={{ fontSize: 16 }} />
                                                        </button>
                                                    </Tooltip>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* RIGHT COLUMN: LIVE VOUCHER PASS CLIENT PREVIEW */}
                        <div className="lg:col-span-5">
                            <div className="sticky top-2 space-y-2.5">
                                <div className="flex items-center justify-between px-1">
                                    <div className="flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full bg-[#1e7b4f]" />
                                        <h4 className="text-xs font-semibold text-[#131416]">
                                            Xem trước Voucher khách hàng
                                        </h4>
                                    </div>
                                    <span className="text-[11px] font-medium text-[#1d5fbf] bg-[#eef4fc] px-2 py-0.5 rounded">
                                        Live Client Preview
                                    </span>
                                </div>

                                <div className="p-4 rounded-lg bg-white border border-[#e8eaec] space-y-4">
                                    <div className="relative rounded-xl overflow-hidden border border-[#353736] text-white select-none bg-[#131416]">
                                        <div className="p-4.5 pb-3">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-7 h-7 rounded-md bg-[#1d5fbf] border border-white/20 flex items-center justify-center font-bold text-xs text-white">
                                                        CM
                                                    </div>
                                                    <span className="text-xs font-semibold">
                                                        CineMeow Pass
                                                    </span>
                                                </div>
                                                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#1d5fbf]/30 text-[#eef4fc] border border-[#1d5fbf]/40">
                                                    {watchedStatus === "ACTIVE"
                                                        ? "Kích hoạt"
                                                        : watchedStatus === "INACTIVE"
                                                        ? "Chưa kích hoạt"
                                                        : "Đã hết hạn"}
                                                </span>
                                            </div>

                                            <div className="mt-4">
                                                <div className="text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-white">
                                                    {formattedDiscountDisplay}
                                                </div>
                                                <div className="text-xs font-medium text-[#cdced1] line-clamp-1 mt-1">
                                                    {watchedName || "Chưa đặt tên chương trình ưu đãi"}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="relative flex items-center my-1">
                                            <div className="w-4 h-6 bg-white rounded-r-full -ml-2" />
                                            <div className="flex-1 border-t border-dashed border-white/25 mx-2" />
                                            <div className="w-4 h-6 bg-white rounded-l-full -mr-2" />
                                        </div>

                                        <div className="p-4.5 pt-2 space-y-3">
                                            <div className="flex items-center justify-between p-2.5 rounded-lg bg-black/45 border border-white/10">
                                                <div>
                                                    <span className="text-[10px] font-medium text-[#cdced1] block">
                                                        Mã voucher
                                                    </span>
                                                    <code className="text-sm font-bold tracking-widest text-amber-300">
                                                        {watchedCode || "VOUCHERCODE"}
                                                    </code>
                                                </div>
                                                <span className="text-[10px] font-semibold px-2 py-1 rounded bg-[#1d5fbf] text-white">
                                                    SAO CHÉP
                                                </span>
                                            </div>

                                            <div className="text-[11px] space-y-1.5 text-[#cdced1] font-medium tabular-nums">
                                                <div className="flex items-center justify-between">
                                                    <span>Đơn tối thiểu:</span>
                                                    <span className="font-semibold text-white">
                                                        {watchedMinOrder && Number(watchedMinOrder) > 0
                                                            ? `${Number(watchedMinOrder).toLocaleString("vi-VN")} ₫`
                                                            : "Không giới hạn"}
                                                    </span>
                                                </div>

                                                <div className="flex items-center justify-between">
                                                    <span>Hiệu lực đến:</span>
                                                    <span className="font-semibold text-white">
                                                        {watchedEndDate
                                                            ? dayjs(watchedEndDate).format("DD/MM/YYYY HH:mm")
                                                            : "Vô thời hạn"}
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                                                    {watchedApplyTicket && (
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded bg-white/10 text-[#e8eaec]">
                                                            <LocalActivityOutlinedIcon sx={{ fontSize: 11 }} />
                                                            <span>Vé phim</span>
                                                        </span>
                                                    )}
                                                    {watchedApplyFnb && (
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded bg-white/10 text-[#e8eaec]">
                                                            <FastfoodOutlinedIcon sx={{ fontSize: 11 }} />
                                                            <span>Bắp nước</span>
                                                        </span>
                                                    )}
                                                    {watchedForGuest && (
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded bg-white/10 text-[#e8eaec]">
                                                            <PersonOutlineOutlinedIcon sx={{ fontSize: 11 }} />
                                                            <span>Khách vãng lai</span>
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="pt-2 border-t border-white/10 flex flex-col items-center justify-center text-center">
                                                <div className="flex items-center gap-1 h-5 opacity-75">
                                                    {[3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 3, 1, 2, 3, 1, 4, 2].map((w, i) => (
                                                        <div
                                                            key={i}
                                                            className="bg-white h-full"
                                                            style={{ width: `${w * 1.5}px` }}
                                                        />
                                                    ))}
                                                </div>
                                                <code className="text-[10px] text-[#cdced1] tracking-widest mt-1">
                                                    {watchedCode ? `*${watchedCode}*` : "*CINEMEOW-PASS*"}
                                                </code>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-3.5 rounded-lg bg-[#fffbeb] border border-[#a86f0c]/25 text-[11px] text-[#92400e] space-y-1">
                                        <p className="font-semibold flex items-center gap-1.5">
                                            <InfoOutlinedIcon sx={{ fontSize: 15 }} />
                                            <span>Lưu ý phát hành:</span>
                                        </p>
                                        <p>• Mã ưu đãi sẽ có hiệu lực tức thì ngay sau khi kích hoạt thành công.</p>
                                        <p>• Khách hàng có thể nhập mã tại bước chọn ghế hoặc giỏ hàng F&amp;B.</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 3. MODAL FOOTER (AdminModalFooter spec) */}
                <div className="px-6 py-3.5 border-t border-[#f0f1f2] bg-[#f4f6f8]/60 flex items-center justify-between gap-3 shrink-0">
                    <span className="text-xs text-[#5d5f60]">
                        (*) Các trường đánh dấu sao là bắt buộc nhập
                    </span>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                        >
                            Hủy bỏ
                        </button>

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="h-8 px-4 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                        >
                            {isSubmitting ? (
                                <>
                                    <CircularProgress size={14} color="inherit" />
                                    <span>{mode === "add" ? "Đang khởi tạo..." : "Đang lưu..."}</span>
                                </>
                            ) : (
                                <>
                                    <CheckCircleOutlineOutlinedIcon sx={{ fontSize: 16 }} />
                                    <span>{mode === "add" ? "Khởi tạo ưu đãi" : "Lưu thay đổi"}</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </form>
        </Dialog>
    );
}
