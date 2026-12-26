import React, { useEffect } from "react";
import { CircularProgress, Dialog } from "@mui/material";
import { Controller, useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";

// Icons
import FastfoodOutlinedIcon from "@mui/icons-material/FastfoodOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import AttachMoneyOutlinedIcon from "@mui/icons-material/AttachMoneyOutlined";
import ImageIcon from "@mui/icons-material/Image";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import AutoFixHighOutlinedIcon from "@mui/icons-material/AutoFixHighOutlined";
import AddShoppingCartOutlinedIcon from "@mui/icons-material/AddShoppingCartOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";

// Services, Constants & Mocks
import useFormServerErrors from "../../hooks/useFormServerErrors.js";
import { openSnackbar } from "../../redux/slices/snackbarSlice.js";
import {
    useCreateFnBMutation,
    useUpdateFnBMutation,
} from "../../services/cinemaService.js";
import { useGetAllBrandsQuery } from "../../services/brandService.js";
import { FNB_CATEGORY } from "../../constants/fnbConstants.js";
import { FNB_SAMPLE_PRESETS } from "../../mock/mockFnB.js";
import { MOCK_ADMIN_BRANDS } from "../../mock/mockBrands.js";

const fnbSchema = yup.object().shape({
    brandId: yup.string().required("Vui lòng chọn thương hiệu áp dụng."),
    name: yup
        .string()
        .trim()
        .required("Tên sản phẩm không được để trống.")
        .max(100, "Tên sản phẩm không vượt quá 100 ký tự."),
    description: yup
        .string()
        .trim()
        .max(500, "Mô tả không vượt quá 500 ký tự.")
        .nullable(),
    imageUrl: yup
        .string()
        .trim()
        .url("URL hình ảnh không hợp lệ.")
        .required("Vui lòng nhập đường dẫn hình ảnh."),
    price: yup
        .number()
        .typeError("Giá phải là một số hợp lệ.")
        .positive("Giá phải lớn hơn 0.")
        .required("Vui lòng nhập đơn giá."),
    category: yup.string().required("Vui lòng chọn danh mục sản phẩm."),
    available: yup.boolean().required("Vui lòng chọn trạng thái phục vụ."),
});

const EMPTY_ITEM = {
    brandId: "",
    name: "",
    imageUrl: "",
    description: "",
    price: 69000,
    category: "COMBO",
    available: true,
};

const QUICK_PRICES = [35000, 55000, 69000, 99000, 129000, 159000];

export default function FnBModal({ open, onClose, mode = "add", itemData }) {
    const dispatch = useDispatch();

    const {
        control,
        handleSubmit,
        reset,
        setError,
        setValue,
        watch,
        formState: { errors },
    } = useForm({
        resolver: yupResolver(fnbSchema),
        defaultValues: EMPTY_ITEM,
    });

    const watchedBrandId = watch("brandId");
    const watchedName = watch("name");
    const watchedPrice = watch("price");
    const watchedCategory = watch("category");
    const watchedImageUrl = watch("imageUrl");
    const watchedDescription = watch("description");
    const watchedAvailable = watch("available");

    const { data: brandResponse } = useGetAllBrandsQuery();
    const brands =
        brandResponse?.data && brandResponse.data.length > 0
            ? brandResponse.data
            : MOCK_ADMIN_BRANDS;

    const currentBrand = brands.find((b) => b.id === watchedBrandId) || brands[0];

    const [
        createItem,
        { isLoading: isCreating, isError: isCreateError, error: createError },
    ] = useCreateFnBMutation();

    const [
        updateItem,
        { isLoading: isUpdating, isError: isUpdateError, error: updateError },
    ] = useUpdateFnBMutation();

    useFormServerErrors(isCreateError, createError, setError);
    useFormServerErrors(isUpdateError, updateError, setError);

    useEffect(() => {
        if (itemData) {
            reset({
                brandId: itemData.cinemaBrand?.id || brands[0]?.id || "",
                name: itemData.name || "",
                imageUrl: itemData.imageUrl || "",
                description: itemData.description || "",
                price: itemData.price || 69000,
                category: itemData.category || "COMBO",
                available: itemData.available ?? true,
            });
        } else {
            reset({
                ...EMPTY_ITEM,
                brandId: brands[0]?.id || "",
            });
        }
    }, [itemData, open, reset, brands]);

    const handleApplyPreset = (preset) => {
        setValue("name", preset.name, { shouldValidate: true });
        setValue("category", preset.category, { shouldValidate: true });
        setValue("price", preset.price, { shouldValidate: true });
        setValue("imageUrl", preset.imageUrl, { shouldValidate: true });
        setValue("description", preset.description, { shouldValidate: true });
        setValue("available", preset.available, { shouldValidate: true });
    };

    const onSubmit = async (data) => {
        try {
            const payload = {
                brandId: data.brandId,
                name: data.name.trim(),
                description: data.description ? data.description.trim() : "",
                imageUrl: data.imageUrl.trim(),
                price: Number(data.price),
                category: data.category,
                available: Boolean(data.available),
            };

            if (mode === "add") {
                await createItem(payload).unwrap();
                dispatch(openSnackbar({ message: "Thêm sản phẩm F&B thành công!", type: "success" }));
            } else {
                await updateItem({ id: itemData.id, ...payload }).unwrap();
                dispatch(openSnackbar({ message: "Cập nhật sản phẩm F&B thành công!", type: "success" }));
            }
            onClose();
        } catch (err) {
            const msg = err?.data?.message || err?.message || "Có lỗi xảy ra, vui lòng thử lại!";
            dispatch(openSnackbar({ message: msg, type: "error" }));
        }
    };

    const activeCategoryConfig =
        FNB_CATEGORY.find((c) => c.value === watchedCategory) || FNB_CATEGORY[0];

    return (
        <Dialog
            open={open}
            onClose={onClose}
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
                        <FastfoodOutlinedIcon sx={{ fontSize: 20 }} />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold text-[#131416] tracking-tight truncate">
                                {mode === "add"
                                    ? "Thêm món / combo bắp nước mới"
                                    : `Hiệu chỉnh: ${itemData?.name || "Món F&B"}`}
                            </h2>
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf] shrink-0">
                                {mode === "add" ? "Tạo mới" : "Cập nhật"}
                            </span>
                        </div>
                        <p className="text-xs text-[#5d5f60] mt-0.5 truncate">
                            {mode === "add"
                                ? "Khai báo thực đơn combo bắp nước, định mức giá và cấu hình phục vụ cho cụm rạp"
                                : "Chỉnh sửa biểu phí, hình ảnh nhận diện và trạng thái mở bán tại rạp chiếu"}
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
                            {FNB_SAMPLE_PRESETS.map((preset) => (
                                <button
                                    key={preset.name}
                                    type="button"
                                    onClick={() => handleApplyPreset(preset.data)}
                                    className="px-2 py-1 text-xs font-medium text-[#131416] hover:text-[#1d5fbf] hover:bg-white rounded transition-colors cursor-pointer"
                                >
                                    <span>{preset.name}</span>
                                </button>
                            ))}
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-md hover:bg-[#ebedee] text-[#5d5f60] hover:text-[#131416] flex items-center justify-center transition-colors cursor-pointer"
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
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* LEFT COLUMN */}
                        <div className="lg:col-span-7 flex flex-col gap-5">
                            <div className="p-5 rounded-lg bg-white border border-[#e8eaec] space-y-4">
                                <div className="flex items-center justify-between border-b border-[#f0f1f2] pb-2.5">
                                    <div className="flex items-center gap-2">
                                        <StorefrontOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                        <h3 className="text-xs font-semibold text-[#131416]">
                                            1. Thông tin nhận diện &amp; Định danh
                                        </h3>
                                    </div>
                                    <span className="text-[11px] text-[#5d5f60]">
                                        Cơ bản
                                    </span>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                        Thương hiệu áp dụng <span className="text-[#c4242a]">*</span>
                                    </label>
                                    <Controller
                                        name="brandId"
                                        control={control}
                                        render={({ field }) => (
                                            <div className="relative">
                                                <select
                                                    {...field}
                                                    className={`w-full pl-3 pr-8 py-2 text-xs font-semibold text-[#131416] rounded-lg border ${
                                                        errors.brandId
                                                            ? "border-[#c4242a] bg-[#ffedea]/40"
                                                            : "border-[#e8eaec] bg-[#f9fbfc] focus:bg-white"
                                                    } focus:border-[#1d5fbf] focus:outline-none transition-colors cursor-pointer`}
                                                >
                                                    <option value="">-- Chọn chuỗi cụm rạp --</option>
                                                    {brands.map((b) => (
                                                        <option key={b.id} value={b.id}>
                                                            {b.name}
                                                        </option>
                                                    ))}
                                                </select>
                                                {errors.brandId && (
                                                    <p className="mt-1 text-[11px] text-[#c4242a] font-medium">
                                                        {errors.brandId.message}
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                        Tên món ăn / Combo bắp nước <span className="text-[#c4242a]">*</span>
                                    </label>
                                    <Controller
                                        name="name"
                                        control={control}
                                        render={({ field }) => (
                                            <div>
                                                <input
                                                    {...field}
                                                    type="text"
                                                    placeholder="VD: Combo Couple Bắp Nước 2 Người..."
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

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                            Phân loại <span className="text-[#c4242a]">*</span>
                                        </label>
                                        <Controller
                                            name="category"
                                            control={control}
                                            render={({ field }) => (
                                                <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#f4f6f8] rounded-lg border border-[#e8eaec]">
                                                    {FNB_CATEGORY.map((cat) => {
                                                        const isSelected = field.value === cat.value;
                                                        return (
                                                            <button
                                                                key={cat.value}
                                                                type="button"
                                                                onClick={() => field.onChange(cat.value)}
                                                                className={`py-2 px-1 text-[11px] font-semibold rounded-md transition-colors text-center flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                                                                    isSelected
                                                                        ? "bg-white text-[#1d5fbf] border border-[#1d5fbf]/25"
                                                                        : "text-[#5d5f60] hover:text-[#131416] border border-transparent"
                                                                }`}
                                                            >
                                                                <FastfoodOutlinedIcon sx={{ fontSize: 15 }} />
                                                                <span>{cat.label}</span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        />
                                        {errors.category && (
                                            <p className="mt-1 text-[11px] text-[#c4242a] font-medium">
                                                {errors.category.message}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                            Đơn giá niêm yết (VNĐ) <span className="text-[#c4242a]">*</span>
                                        </label>
                                        <Controller
                                            name="price"
                                            control={control}
                                            render={({ field }) => (
                                                <div>
                                                    <div className="relative">
                                                        <AttachMoneyOutlinedIcon
                                                            sx={{ fontSize: 17 }}
                                                            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5d5f60]"
                                                        />
                                                        <input
                                                            {...field}
                                                            type="number"
                                                            step="1000"
                                                            placeholder="VD: 79000"
                                                            className={`w-full pl-9 pr-10 py-2 text-xs font-semibold rounded-lg border ${
                                                                errors.price
                                                                    ? "border-[#c4242a] bg-[#ffedea]/40"
                                                                    : "border-[#e8eaec] bg-[#f9fbfc] focus:bg-white"
                                                            } focus:border-[#1d5fbf] focus:outline-none transition-colors text-[#131416] tabular-nums`}
                                                        />
                                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#5d5f60]">
                                                            ₫
                                                        </span>
                                                    </div>
                                                    {errors.price && (
                                                        <p className="mt-1 text-[11px] text-[#c4242a] font-medium">
                                                            {errors.price.message}
                                                        </p>
                                                    )}

                                                    <div className="flex items-center gap-1 mt-2 flex-wrap tabular-nums">
                                                        <span className="text-[10px] text-[#5d5f60] font-medium mr-1">Nhanh:</span>
                                                        {QUICK_PRICES.map((p) => (
                                                            <button
                                                                key={p}
                                                                type="button"
                                                                onClick={() => field.onChange(p)}
                                                                className={`px-2 py-0.5 text-[10px] font-semibold rounded border transition-colors cursor-pointer ${
                                                                    Number(field.value) === p
                                                                        ? "bg-[#eef4fc] text-[#1d5fbf] border-[#1d5fbf]/30"
                                                                        : "bg-[#f4f6f8] text-[#5d5f60] border-[#e8eaec] hover:bg-[#ebedee]"
                                                                }`}
                                                            >
                                                                {(p / 1000).toLocaleString("vi-VN")}k
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="p-5 rounded-lg bg-white border border-[#e8eaec] space-y-4">
                                <div className="flex items-center gap-2 border-b border-[#f0f1f2] pb-2.5">
                                    <ImageIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                    <h3 className="text-xs font-semibold text-[#131416]">
                                        2. Hình ảnh món &amp; Trạng thái phục vụ
                                    </h3>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                        URL Hình ảnh sản phẩm <span className="text-[#c4242a]">*</span>
                                    </label>
                                    <Controller
                                        name="imageUrl"
                                        control={control}
                                        render={({ field }) => (
                                            <div>
                                                <input
                                                    {...field}
                                                    type="url"
                                                    placeholder="https://images.unsplash.com/photo-..."
                                                    className={`w-full px-3.5 py-2 text-xs font-medium rounded-lg border ${
                                                        errors.imageUrl
                                                            ? "border-[#c4242a] bg-[#ffedea]/40"
                                                            : "border-[#e8eaec] bg-[#f9fbfc] focus:bg-white"
                                                    } focus:border-[#1d5fbf] focus:outline-none transition-colors text-[#131416]`}
                                                />
                                                {errors.imageUrl && (
                                                    <p className="mt-1 text-[11px] text-[#c4242a] font-medium">
                                                        {errors.imageUrl.message}
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[#131416] mb-1.5">
                                        Trạng thái phục vụ tại rạp
                                    </label>
                                    <Controller
                                        name="available"
                                        control={control}
                                        render={({ field }) => (
                                            <div className="grid grid-cols-2 gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() => field.onChange(true)}
                                                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer flex items-center justify-between ${
                                                        field.value === true
                                                            ? "bg-[#dcfae5]/70 border-[#1e7b4f]"
                                                            : "bg-[#f9fbfc] border-[#e8eaec] hover:bg-white"
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-2.5">
                                                        <span className="w-2 h-2 rounded-full bg-[#1e7b4f]" />
                                                        <div>
                                                            <p className="text-xs font-semibold text-[#131416]">
                                                                Đang mở bán
                                                            </p>
                                                            <p className="text-[11px] text-[#5d5f60]">
                                                                Khách có thể đặt trong luồng vé
                                                            </p>
                                                        </div>
                                                    </div>
                                                    {field.value === true && (
                                                        <CheckCircleOutlineOutlinedIcon
                                                            sx={{ fontSize: 18 }}
                                                            className="text-[#1e7b4f]"
                                                        />
                                                    )}
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => field.onChange(false)}
                                                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer flex items-center justify-between ${
                                                        field.value === false
                                                            ? "bg-[#ffedea]/70 border-[#c4242a]"
                                                            : "bg-[#f9fbfc] border-[#e8eaec] hover:bg-white"
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-2.5">
                                                        <span className="w-2 h-2 rounded-full bg-[#c4242a]" />
                                                        <div>
                                                            <p className="text-xs font-semibold text-[#131416]">
                                                                Tạm ngưng phục vụ
                                                            </p>
                                                            <p className="text-[11px] text-[#5d5f60]">
                                                                Ẩn hoặc hiển thị hết hàng
                                                            </p>
                                                        </div>
                                                    </div>
                                                    {field.value === false && (
                                                        <CheckCircleOutlineOutlinedIcon
                                                            sx={{ fontSize: 18 }}
                                                            className="text-[#c4242a]"
                                                        />
                                                    )}
                                                </button>
                                            </div>
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="p-5 rounded-lg bg-white border border-[#e8eaec] space-y-3">
                                <div className="flex items-center gap-2 border-b border-[#f0f1f2] pb-2.5">
                                    <DescriptionOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                    <h3 className="text-xs font-semibold text-[#131416]">
                                        3. Mô tả chi tiết &amp; Thành phần
                                    </h3>
                                </div>

                                <Controller
                                    name="description"
                                    control={control}
                                    render={({ field }) => (
                                        <div>
                                            <textarea
                                                {...field}
                                                rows={3}
                                                placeholder="VD: 1 Hộp bắp rang bơ 64oz khổng lồ vị ngọt/phô mai + 2 Ly nước ngọt có gas 32oz..."
                                                className={`w-full px-3.5 py-2 text-xs font-medium rounded-lg border ${
                                                    errors.description
                                                        ? "border-[#c4242a] bg-[#ffedea]/40"
                                                        : "border-[#e8eaec] bg-[#f9fbfc] focus:bg-white"
                                                } focus:border-[#1d5fbf] focus:outline-none transition-colors resize-none text-[#131416]`}
                                            />
                                            <div className="flex items-center justify-between mt-1 text-[11px] text-[#5d5f60] tabular-nums">
                                                <span>Gợi ý: Liệt kê rõ số lượng bắp, kích cỡ ly nước ngọt để khách dễ chọn.</span>
                                                <span>{(field.value || "").length}/500</span>
                                            </div>
                                            {errors.description && (
                                                <p className="mt-1 text-[11px] text-[#c4242a] font-medium">
                                                    {errors.description.message}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                />
                            </div>
                        </div>

                        {/* RIGHT COLUMN: LIVE PREVIEW (matches ShowtimeModal / BrandModal) */}
                        <div className="lg:col-span-5">
                            <div className="sticky top-2 space-y-2.5">
                                <div className="flex items-center justify-between px-1">
                                    <div className="flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full bg-[#1e7b4f]" />
                                        <h4 className="text-xs font-semibold text-[#131416]">
                                            Xem trước đặt vé Client
                                        </h4>
                                    </div>
                                    <span className="text-[11px] font-medium text-[#1d5fbf] bg-[#eef4fc] px-2 py-0.5 rounded">
                                        CineMeow Mobile / Web
                                    </span>
                                </div>

                                <div className="relative rounded-xl bg-[#131416] border border-[#353736] text-white overflow-hidden p-5 space-y-4">
                                    <div className="bg-black/45 border border-white/10 rounded-lg p-4 space-y-3 relative overflow-hidden group">
                                        <div className="flex items-center justify-between text-xs">
                                            <div className="flex items-center gap-2">
                                                <div className="w-5 h-5 rounded-full bg-white/10 overflow-hidden shrink-0 flex items-center justify-center border border-white/15">
                                                    <img
                                                        src={
                                                            currentBrand?.logoUrl ||
                                                            "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=100"
                                                        }
                                                        alt="Brand Logo"
                                                        className="w-full h-full object-cover"
                                                        onError={(e) => {
                                                            e.currentTarget.src =
                                                                "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=100";
                                                        }}
                                                    />
                                                </div>
                                                <span className="text-[11px] font-semibold text-[#e8eaec] truncate max-w-[160px]">
                                                    {currentBrand?.name || "Hệ thống cụm rạp"}
                                                </span>
                                            </div>

                                            <span
                                                className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${activeCategoryConfig.badgeBg} ${activeCategoryConfig.badgeText} ${activeCategoryConfig.badgeBorder}`}
                                            >
                                                {activeCategoryConfig.label}
                                            </span>
                                        </div>

                                        <div className="relative w-full h-44 rounded-lg overflow-hidden bg-black/50 border border-white/10">
                                            <img
                                                src={
                                                    watchedImageUrl ||
                                                    "https://images.unsplash.com/photo-1572177812156-58036aae439c?w=600"
                                                }
                                                alt={watchedName || "Món ăn"}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                onError={(e) => {
                                                    e.currentTarget.src =
                                                        "https://images.unsplash.com/photo-1572177812156-58036aae439c?w=600";
                                                }}
                                            />

                                            {!watchedAvailable && (
                                                <div className="absolute inset-0 bg-[#131416]/80 flex items-center justify-center">
                                                    <span className="px-3 py-1 rounded-md bg-[#c4242a] text-white text-xs font-semibold">
                                                        Tạm ngưng phục vụ
                                                    </span>
                                                </div>
                                            )}

                                            <div className="absolute bottom-2 right-2 px-2.5 py-1 rounded-md bg-[#131416] border border-white/15 text-white font-semibold text-xs tabular-nums">
                                                {watchedPrice ? `${Number(watchedPrice).toLocaleString("vi-VN")} ₫` : "0 ₫"}
                                            </div>
                                        </div>

                                        <div className="space-y-1">
                                            <h4 className="text-sm font-semibold text-white leading-snug line-clamp-1">
                                                {watchedName || "Tên món ăn / Combo"}
                                            </h4>
                                            <p className="text-xs text-[#cdced1] leading-relaxed line-clamp-2">
                                                {watchedDescription ||
                                                    "Mô tả sản phẩm, kích thước bắp và loại nước uống đi kèm trong gói combo."}
                                            </p>
                                        </div>

                                        <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-[11px] text-[#cdced1] font-medium">Tình trạng:</span>
                                                {watchedAvailable ? (
                                                    <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                                        Sẵn sàng phục vụ
                                                    </span>
                                                ) : (
                                                    <span className="text-[11px] font-semibold text-rose-400">
                                                        Hết hàng
                                                    </span>
                                                )}
                                            </div>

                                            <button
                                                type="button"
                                                disabled={!watchedAvailable}
                                                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                                                    watchedAvailable
                                                        ? "bg-[#1d5fbf] hover:bg-[#174ca0] text-white"
                                                        : "bg-white/10 text-[#cdced1] cursor-not-allowed"
                                                }`}
                                            >
                                                <AddShoppingCartOutlinedIcon sx={{ fontSize: 14 }} />
                                                <span>Chọn mua</span>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="p-3 rounded-lg bg-black/45 border border-white/10 text-[11px] text-[#cdced1] space-y-1">
                                        <p className="font-semibold text-white flex items-center gap-1.5">
                                            <InfoOutlinedIcon sx={{ fontSize: 14 }} className="text-[#eef4fc]" />
                                            <span>Lưu ý hiển thị:</span>
                                        </p>
                                        <p>• Hình ảnh rõ nét tỷ lệ 16:9 hoặc 4:3 sẽ đem lại trải nghiệm thị giác tốt nhất.</p>
                                        <p>• Các combo có mô tả chi tiết thường có tỷ lệ chốt đơn cao hơn 35%.</p>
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
                            className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium transition-colors cursor-pointer"
                        >
                            Hủy bỏ
                        </button>

                        <button
                            type="submit"
                            disabled={isCreating || isUpdating}
                            className="h-8 px-4 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                        >
                            {isCreating || isUpdating ? (
                                <CircularProgress size={14} color="inherit" />
                            ) : (
                                <CheckCircleOutlineOutlinedIcon sx={{ fontSize: 16 }} />
                            )}
                            <span>{mode === "add" ? "Tạo sản phẩm F&B" : "Lưu thay đổi"}</span>
                        </button>
                    </div>
                </div>
            </form>
        </Dialog>
    );
}
