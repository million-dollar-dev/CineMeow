import React, { useEffect, useState, useMemo } from "react";
import { Dialog, TextField, CircularProgress, InputAdornment } from "@mui/material";
import { useDispatch } from "react-redux";

// Material Icons
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import AutoFixHighOutlinedIcon from "@mui/icons-material/AutoFixHighOutlined";
import TableChartOutlinedIcon from "@mui/icons-material/TableChartOutlined";
import RestartAltOutlinedIcon from "@mui/icons-material/RestartAltOutlined";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import TrendingDownOutlinedIcon from "@mui/icons-material/TrendingDownOutlined";
import ChairOutlinedIcon from "@mui/icons-material/ChairOutlined";
import WeekendOutlinedIcon from "@mui/icons-material/WeekendOutlined";
import VerifiedIcon from "@mui/icons-material/Verified";

// Services, Redux & Mock
import {
    useGetAllPriceByBrandQuery,
    useUpdatePricingMutation,
    useCreatePricingMutation,
} from "../../services/bookingService.js";
import { openSnackbar } from "../../redux/slices/snackbarSlice.js";
import {
    ROOM_TYPES,
    ROOM_FORMAT_CONFIG,
    PRICING_PRESETS,
    formatPricingMatrix,
} from "../../mock/mockPricing.js";

export default function TicketPriceModal({ open, onClose, brand }) {
    const dispatch = useDispatch();

    const {
        data: pricingList,
        isLoading: isGetLoading,
        isError: isLoadingError,
        error: loadingError,
        refetch,
    } = useGetAllPriceByBrandQuery(brand?.id, { skip: !brand?.id });

    const [updatePrice, { isLoading: isUpdating }] = useUpdatePricingMutation();
    const [createPrice, { isLoading: isCreating }] = useCreatePricingMutation();

    const [matrix, setMatrix] = useState([]);
    const [previewFormat, setPreviewFormat] = useState("_2D");

    useEffect(() => {
        if (!open) return;
        const initialMatrix = formatPricingMatrix(pricingList || [], brand?.id);
        setMatrix(initialMatrix);
        setPreviewFormat("_2D");
    }, [pricingList, brand, open]);

    useEffect(() => {
        if (isLoadingError && loadingError) {
            dispatch(
                openSnackbar({
                    message: loadingError?.data?.message || "Không thể tải dữ liệu bảng giá vé từ máy chủ.",
                    type: "error",
                })
            );
        }
    }, [isLoadingError, loadingError, dispatch]);

    const handlePriceChange = (roomType, seatType, newValue) => {
        const parsed = Math.max(0, parseInt(String(newValue).replace(/\D/g, "") || "0", 10));
        setMatrix((prev) =>
            prev.map((r) => {
                if (r.roomType !== roomType) return r;
                return {
                    ...r,
                    seats: r.seats.map((s) => {
                        if (s.seatType !== seatType) return s;
                        return { ...s, price: parsed };
                    }),
                };
            })
        );
    };

    const handleBatchPercentageChange = (multiplier) => {
        setMatrix((prev) =>
            prev.map((r) => ({
                ...r,
                seats: r.seats.map((s) => ({
                    ...s,
                    price: Math.max(10000, Math.round((s.price * multiplier) / 5000) * 5000),
                })),
            }))
        );
        dispatch(
            openSnackbar({
                message: multiplier > 1 ? "Đã tăng toàn bộ biểu giá +10%" : "Đã giảm toàn bộ biểu giá -10%",
                type: "info",
            })
        );
    };

    const handleApplyPreset = (preset) => {
        setMatrix((prev) =>
            prev.map((r) => {
                const presetRoom = preset.values[r.roomType];
                if (!presetRoom) return r;
                return {
                    ...r,
                    seats: r.seats.map((s) => ({
                        ...s,
                        price: presetRoom[s.seatType] !== undefined ? presetRoom[s.seatType] : s.price,
                    })),
                };
            })
        );
        dispatch(
            openSnackbar({
                message: `Đã áp dụng mẫu giá: ${preset.name}`,
                type: "success",
            })
        );
    };

    const handleResetDefaults = () => {
        setMatrix(formatPricingMatrix([], brand?.id));
        dispatch(
            openSnackbar({
                message: "Đã thiết lập lại biểu giá theo định mức tiêu chuẩn",
                type: "info",
            })
        );
    };

    const handleSave = async () => {
        const flattened = matrix.flatMap((room) =>
            room.seats.map((seat) => ({
                id: seat.id,
                brandId: brand?.id,
                roomType: seat.roomType,
                seatType: seat.seatType,
                price: Number(seat.price),
            }))
        );

        const rawList = pricingList || [];
        const toUpdate = flattened.filter((newItem) => {
            if (!newItem.id) return false;
            const old = rawList.find((o) => o.id === newItem.id);
            return old && Number(old.price) !== newItem.price;
        });

        const toCreate = flattened.filter((newItem) => !newItem.id);

        if (toUpdate.length === 0 && toCreate.length === 0) {
            dispatch(openSnackbar({ message: "Không có thay đổi nào để lưu.", type: "info" }));
            onClose?.();
            return;
        }

        try {
            for (const item of toUpdate) {
                await updatePrice({ id: item.id, ...item }).unwrap();
            }
            for (const item of toCreate) {
                await createPrice(item).unwrap();
            }

            dispatch(
                openSnackbar({
                    message: `Đã cập nhật biểu giá vé cho ${brand?.name} thành công!`,
                    type: "success",
                })
            );
            refetch?.();
            onClose?.();
        } catch (error) {
            dispatch(
                openSnackbar({
                    message: error?.data?.message || "Cập nhật biểu giá thất bại. Vui lòng thử lại!",
                    type: "error",
                })
            );
        }
    };

    const isSubmitting = isUpdating || isCreating;

    const activePreviewRoom = useMemo(() => {
        return matrix.find((r) => r.roomType === previewFormat) || matrix[0];
    }, [matrix, previewFormat]);

    const previewNormalSeat = activePreviewRoom?.seats.find((s) => s.seatType === "NORMAL");
    const previewCoupleSeat = activePreviewRoom?.seats.find((s) => s.seatType === "COUPLE");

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
            {/* 1. MODAL HEADER (AdminModalHeader spec) */}
            <div className="px-6 py-4 border-b border-[#f0f1f2] flex items-center justify-between bg-white shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#f4f6f8] text-[#1d5fbf] flex items-center justify-center shrink-0">
                        <PaymentsOutlinedIcon sx={{ fontSize: 20 }} />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold text-[#131416] tracking-tight truncate">
                                Thiết lập biểu giá vé: {brand?.name || "Chuỗi rạp"}
                            </h2>
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf] shrink-0">
                                Ma trận định giá
                            </span>
                        </div>
                        <p className="text-xs text-[#5d5f60] mt-0.5 truncate">
                            Cấu hình mức phí vé theo từng định dạng phòng chiếu (2D, 3D, IMAX, 4DX) và phân hạng ghế khách hàng
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    className="w-8 h-8 rounded-md hover:bg-[#ebedee] text-[#5d5f60] hover:text-[#131416] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    title="Đóng cửa sổ"
                    aria-label="Đóng cửa sổ"
                >
                    <CloseOutlinedIcon sx={{ fontSize: 18 }} />
                </button>
            </div>

            {/* 2. MODAL BODY */}
            <div className="flex-1 overflow-y-auto px-6 py-5 bg-white">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* LEFT COLUMN: Pricing Matrix Table & Presets */}
                    <div className="lg:col-span-7 flex flex-col gap-5">
                        <div className="flex flex-col gap-4 p-5 rounded-lg bg-white border border-[#e8eaec]">
                            <div className="flex items-center justify-between border-b border-[#f0f1f2] pb-2.5">
                                <div className="flex items-center gap-2">
                                    <TableChartOutlinedIcon sx={{ fontSize: 17 }} className="text-[#1d5fbf]" />
                                    <h3 className="text-xs font-semibold text-[#131416]">
                                        1. Ma trận giá vé chi tiết toàn hệ thống
                                    </h3>
                                </div>
                                <span className="text-[11px] text-[#5d5f60]">
                                    Đơn vị tính: VNĐ (₫)
                                </span>
                            </div>

                            {isGetLoading ? (
                                <div className="py-12 flex flex-col items-center justify-center gap-3 text-[#5d5f60]">
                                    <CircularProgress size={28} sx={{ color: "#1d5fbf" }} />
                                    <span className="text-xs font-semibold">Đang tải bảng giá hiện hành...</span>
                                </div>
                            ) : (
                                <div className="overflow-x-auto rounded-lg border border-[#e8eaec]">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="bg-[#f4f6f8] border-b border-[#e8eaec] text-xs font-semibold text-[#5d5f60]">
                                                <th className="py-3 px-4 w-[36%]">Định dạng phòng</th>
                                                <th className="py-3 px-4 w-[32%] text-center">
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        <ChairOutlinedIcon sx={{ fontSize: 15 }} className="text-[#5d5f60]" />
                                                        <span>Ghế đơn (NORMAL)</span>
                                                    </div>
                                                </th>
                                                <th className="py-3 px-4 w-[32%] text-center">
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        <WeekendOutlinedIcon sx={{ fontSize: 15 }} className="text-[#c4242a]" />
                                                        <span>Ghế đôi (COUPLE)</span>
                                                    </div>
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#f0f1f2] text-xs tabular-nums">
                                            {matrix.map((row) => {
                                                const config = ROOM_FORMAT_CONFIG[row.roomType] || {};
                                                const normalSeat = row.seats.find((s) => s.seatType === "NORMAL");
                                                const coupleSeat = row.seats.find((s) => s.seatType === "COUPLE");
                                                const normalVal = normalSeat?.price || 0;
                                                const coupleVal = coupleSeat?.price || 0;
                                                const diffRatio =
                                                    normalVal > 0 ? Math.round(((coupleVal - normalVal) / normalVal) * 100) : 0;

                                                return (
                                                    <tr key={row.roomType} className="hover:bg-[#f9fbfc] transition-colors">
                                                        <td className="py-3.5 px-4 align-middle">
                                                            <div className="flex items-center gap-2">
                                                                <span
                                                                    className={`w-2 h-2 rounded-full ${config.pillColor || "bg-[#1d5fbf]"}`}
                                                                />
                                                                <span className="font-semibold text-[#131416] text-xs">
                                                                    {config.label || row.roomType}
                                                                </span>
                                                                <span
                                                                    className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border ${config.badgeColor}`}
                                                                >
                                                                    {config.shortLabel}
                                                                </span>
                                                            </div>
                                                            <p className="text-[11px] text-[#5d5f60] mt-0.5 line-clamp-1">
                                                                {config.description}
                                                            </p>
                                                        </td>

                                                        <td className="py-3.5 px-3 align-middle text-center">
                                                            <div className="flex flex-col items-center gap-1">
                                                                <TextField
                                                                    size="small"
                                                                    value={normalVal.toLocaleString("vi-VN")}
                                                                    onChange={(e) =>
                                                                        handlePriceChange(row.roomType, "NORMAL", e.target.value)
                                                                    }
                                                                    slotProps={{
                                                                        input: {
                                                                            endAdornment: (
                                                                                <InputAdornment position="end">
                                                                                    <span className="text-[11px] font-semibold text-[#5d5f60]">
                                                                                        ₫
                                                                                    </span>
                                                                                </InputAdornment>
                                                                            ),
                                                                            sx: {
                                                                                borderRadius: "8px",
                                                                                fontSize: "13px",
                                                                                fontWeight: 600,
                                                                                backgroundColor: "#f9fbfc",
                                                                                "& input": { textAlign: "right", pr: 0.5 },
                                                                            },
                                                                        },
                                                                    }}
                                                                    sx={{ width: 140 }}
                                                                />
                                                            </div>
                                                        </td>

                                                        <td className="py-3.5 px-3 align-middle text-center">
                                                            <div className="flex flex-col items-center gap-1">
                                                                <TextField
                                                                    size="small"
                                                                    value={coupleVal.toLocaleString("vi-VN")}
                                                                    onChange={(e) =>
                                                                        handlePriceChange(row.roomType, "COUPLE", e.target.value)
                                                                    }
                                                                    slotProps={{
                                                                        input: {
                                                                            endAdornment: (
                                                                                <InputAdornment position="end">
                                                                                    <span className="text-[11px] font-semibold text-[#c4242a]">
                                                                                        ₫
                                                                                    </span>
                                                                                </InputAdornment>
                                                                            ),
                                                                            sx: {
                                                                                borderRadius: "8px",
                                                                                fontSize: "13px",
                                                                                fontWeight: 600,
                                                                                backgroundColor: "#ffedea",
                                                                                "& input": {
                                                                                    textAlign: "right",
                                                                                    pr: 0.5,
                                                                                    color: "#831c1e",
                                                                                },
                                                                            },
                                                                        },
                                                                    }}
                                                                    sx={{ width: 140 }}
                                                                />
                                                                <span className="text-[10px] font-medium text-[#5d5f60]">
                                                                    +{diffRatio}% vs ghế đơn
                                                                </span>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        {/* Card 2: Presets & Batch Tools */}
                        <div className="flex flex-col gap-4 p-5 rounded-lg bg-white border border-[#e8eaec]">
                            <div className="flex items-center justify-between border-b border-[#f0f1f2] pb-2.5">
                                <div className="flex items-center gap-2">
                                    <AutoFixHighOutlinedIcon sx={{ fontSize: 17 }} className="text-[#a86f0c]" />
                                    <h3 className="text-xs font-semibold text-[#131416]">
                                        2. Mẫu biểu phí chuẩn &amp; Công cụ điều chỉnh
                                    </h3>
                                </div>
                                <span className="text-[11px] text-[#5d5f60]">
                                    1-Click Setup
                                </span>
                            </div>

                            <div>
                                <span className="text-xs font-medium text-[#5d5f60] block mb-2">
                                    Mẫu biểu phí gợi ý theo phân khúc rạp:
                                </span>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                    {PRICING_PRESETS.map((p) => (
                                        <button
                                            key={p.name}
                                            type="button"
                                            onClick={() => handleApplyPreset(p)}
                                            className="p-3 rounded-lg border border-[#e8eaec] hover:border-[#1d5fbf]/40 hover:bg-[#eef4fc]/50 text-left transition-colors group cursor-pointer"
                                        >
                                            <p className="text-xs font-semibold text-[#131416] group-hover:text-[#1d5fbf]">
                                                {p.name}
                                            </p>
                                            <p className="text-[11px] text-[#5d5f60] mt-1 line-clamp-1">
                                                {p.description}
                                            </p>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="pt-3 border-t border-[#f0f1f2] flex items-center justify-between flex-wrap gap-2">
                                <div className="flex items-center gap-2">
                                    <span className="text-[11px] font-medium text-[#5d5f60]">
                                        Tỷ lệ nhanh:
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleBatchPercentageChange(1.1)}
                                        className="h-7 px-2.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#dcfae5] text-xs font-semibold text-[#1e7b4f] flex items-center gap-1 transition-colors cursor-pointer"
                                    >
                                        <TrendingUpOutlinedIcon sx={{ fontSize: 14 }} />
                                        <span>Tăng +10%</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleBatchPercentageChange(0.9)}
                                        className="h-7 px-2.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#ffedea] text-xs font-semibold text-[#c4242a] flex items-center gap-1 transition-colors cursor-pointer"
                                    >
                                        <TrendingDownOutlinedIcon sx={{ fontSize: 14 }} />
                                        <span>Giảm -10%</span>
                                    </button>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleResetDefaults}
                                    className="h-7 px-2.5 rounded-md text-xs font-medium text-[#5d5f60] hover:text-[#131416] hover:bg-[#f4f6f8] flex items-center gap-1 transition-colors cursor-pointer"
                                >
                                    <RestartAltOutlinedIcon sx={{ fontSize: 14 }} />
                                    <span>Đặt lại mặc định</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT COLUMN: LIVE CLIENT PRICING PREVIEW (matches ShowtimeModal / BrandModal) */}
                    <div className="lg:col-span-5">
                        <div className="sticky top-2 space-y-2.5">
                            <div className="flex items-center justify-between px-1">
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-[#1e7b4f]" />
                                    <h4 className="text-xs font-semibold text-[#131416]">
                                        Xem trước bảng giá vé khách hàng
                                    </h4>
                                </div>
                                <span className="text-[11px] font-medium text-[#1d5fbf] bg-[#eef4fc] px-2 py-0.5 rounded">
                                    client-frontend / BookingSeatSelection
                                </span>
                            </div>

                            <div className="relative w-full overflow-hidden bg-[#131416] border border-[#353736] rounded-xl text-white select-none p-5">
                                <div className="flex items-center gap-3 pb-4 border-b border-white/10">
                                    <div className="w-11 h-11 rounded-lg bg-white p-1 border border-white/20 shrink-0 flex items-center justify-center overflow-hidden">
                                        <img
                                            src={brand?.logoUrl || "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=150"}
                                            alt={brand?.name}
                                            className="w-full h-full object-contain"
                                            onError={(e) => {
                                                e.currentTarget.src =
                                                    "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=150";
                                            }}
                                        />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5">
                                            <h4 className="text-sm font-semibold text-white truncate">
                                                {brand?.name || "CineMeow Cinema"}
                                            </h4>
                                            <VerifiedIcon sx={{ fontSize: 14 }} className="text-[#eef4fc] shrink-0" />
                                        </div>
                                        <p className="text-[11px] text-[#cdced1] truncate mt-0.5">
                                            Bảng biểu phí chính thức áp dụng tại các phòng chiếu
                                        </p>
                                    </div>
                                </div>

                                <div className="py-3">
                                    <span className="text-[11px] font-medium text-[#cdced1] block mb-2">
                                        Chọn định dạng xem thử:
                                    </span>
                                    <div className="grid grid-cols-4 gap-1.5 p-1 bg-black/40 rounded-lg border border-white/10">
                                        {ROOM_TYPES.map((fmt) => {
                                            const isActive = previewFormat === fmt;
                                            const cfg = ROOM_FORMAT_CONFIG[fmt];
                                            return (
                                                <button
                                                    key={fmt}
                                                    type="button"
                                                    onClick={() => setPreviewFormat(fmt)}
                                                    className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                                                        isActive
                                                            ? "bg-[#1d5fbf] text-white"
                                                            : "text-[#cdced1] hover:text-white"
                                                    }`}
                                                >
                                                    {cfg.shortLabel}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="p-3 rounded-lg bg-black/35 border border-white/10 mb-3 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`w-2 h-2 rounded-full ${
                                                ROOM_FORMAT_CONFIG[previewFormat]?.pillColor || "bg-[#1d5fbf]"
                                            }`}
                                        />
                                        <span className="text-xs font-semibold text-white">
                                            {ROOM_FORMAT_CONFIG[previewFormat]?.label}
                                        </span>
                                    </div>
                                    <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-[#1d5fbf]/30 text-[#eef4fc] border border-[#1d5fbf]/40">
                                        {ROOM_FORMAT_CONFIG[previewFormat]?.badge}
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-3 mb-4 tabular-nums">
                                    <div className="p-3.5 rounded-lg bg-black/45 border border-white/10">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-[#e8eaec]">
                                                <ChairOutlinedIcon sx={{ fontSize: 18 }} />
                                            </div>
                                            <span className="text-[11px] font-medium text-[#cdced1]">
                                                1 Vé
                                            </span>
                                        </div>
                                        <span className="text-[11px] font-medium text-[#e8eaec] block">
                                            Ghế đơn
                                        </span>
                                        <span className="text-lg font-semibold text-white mt-0.5 block tracking-tight">
                                            {(previewNormalSeat?.price || 0).toLocaleString("vi-VN")} ₫
                                        </span>
                                        <p className="text-[10px] text-[#cdced1] mt-1 line-clamp-1">
                                            Ghế nỉ cao cấp tiêu chuẩn
                                        </p>
                                    </div>

                                    <div className="p-3.5 rounded-lg bg-black/45 border border-[#c4242a]/35">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="w-8 h-8 rounded-lg bg-[#c4242a]/20 flex items-center justify-center text-rose-300">
                                                <WeekendOutlinedIcon sx={{ fontSize: 18 }} />
                                            </div>
                                            <span className="text-[11px] font-medium text-rose-300">
                                                2 Vé
                                            </span>
                                        </div>
                                        <span className="text-[11px] font-medium text-rose-200 block">
                                            Ghế đôi Sweetbox
                                        </span>
                                        <span className="text-lg font-semibold text-rose-400 mt-0.5 block tracking-tight">
                                            {(previewCoupleSeat?.price || 0).toLocaleString("vi-VN")} ₫
                                        </span>
                                        <p className="text-[10px] text-[#cdced1] mt-1 line-clamp-1">
                                            Sofa đôi riêng tư cho 2 người
                                        </p>
                                    </div>
                                </div>

                                <div className="rounded-lg bg-black/45 p-3.5 border border-white/10 space-y-2 tabular-nums">
                                    <div className="flex items-center justify-between text-xs text-[#cdced1] pb-2 border-b border-white/10">
                                        <span>Phòng vé mô phỏng (2 vé đơn)</span>
                                        <span className="font-semibold text-white">
                                            {((previewNormalSeat?.price || 0) * 2).toLocaleString("vi-VN")} ₫
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-xs text-[#cdced1]">
                                        <span>Phòng vé mô phỏng (1 ghế đôi)</span>
                                        <span className="font-semibold text-rose-400">
                                            {(previewCoupleSeat?.price || 0).toLocaleString("vi-VN")} ₫
                                        </span>
                                    </div>
                                </div>

                                <p className="text-[11px] text-[#cdced1] text-center mt-3 leading-relaxed">
                                    * Giá vé đã bao gồm 8% thuế VAT &amp; áp dụng tại tất cả các cụm rạp của hệ thống.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* 3. MODAL FOOTER (AdminModalFooter spec) */}
            <div className="px-6 py-3.5 border-t border-[#f0f1f2] bg-[#f4f6f8]/60 flex items-center justify-between gap-3 shrink-0">
                <span className="text-xs text-[#5d5f60]">
                    * Mức giá sau khi lưu sẽ có hiệu lực ngay cho các suất chiếu mới mở bán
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
                        type="button"
                        onClick={handleSave}
                        disabled={isSubmitting || isGetLoading}
                        className="h-8 px-4 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
                    >
                        {isSubmitting ? (
                            <>
                                <CircularProgress size={14} color="inherit" />
                                <span>Đang lưu biểu giá...</span>
                            </>
                        ) : (
                            <>
                                <CheckCircleOutlineOutlinedIcon sx={{ fontSize: 16 }} />
                                <span>Lưu biểu giá vé</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </Dialog>
    );
}
