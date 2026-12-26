import React, { useState, useMemo, useEffect } from "react";
import {
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Tooltip,
    IconButton,
    TextField,
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import { useDispatch, useSelector } from "react-redux";
import dayjs from "dayjs";

import StatCard from "../components/OverviewStats/StatCard.jsx";
import StatusChip from "../components/StatusChip.jsx";
import TableSkeleton from "../components/MovieManagement/TableSkeleton.jsx";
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

import { openSnackbar } from "../redux/slices/snackbarSlice.js";
import { REVIEW_STATUS_CONFIG, REVIEW_QUICK_TABS } from "../constants/reviewConstants.js";
import {
    useSearchAdminReviewsQuery,
    useGetAdminReviewStatsQuery,
    useModerateReviewMutation,
    useAdminDeleteReviewMutation,
} from "../services/reviewService.js";

import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import HourglassEmptyOutlinedIcon from "@mui/icons-material/HourglassEmptyOutlined";
import StarOutlineRoundedIcon from "@mui/icons-material/StarOutlineRounded";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import RestoreOutlinedIcon from "@mui/icons-material/RestoreOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import StarRateRoundedIcon from "@mui/icons-material/StarRateRounded";
import ThumbUpAltOutlinedIcon from "@mui/icons-material/ThumbUpAltOutlined";

export default function ReviewManagementPage() {
    const dispatch = useDispatch();
    const currentAdmin = useSelector((state) => state.user);

    const [statusTab, setStatusTab] = useState("ALL");
    const [verifiedFilter, setVerifiedFilter] = useState("ALL");
    const [searchQuery, setSearchQuery] = useState("");
    const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 20 });

    const [selectedReview, setSelectedReview] = useState(null);
    const [moderateModalOpen, setModerateModalOpen] = useState(false);
    const [moderationNote, setModerationNote] = useState("");
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [reviewToDelete, setReviewToDelete] = useState(null);

    const {
        data: reviewPage,
        isLoading,
        isError,
        error,
        refetch,
    } = useSearchAdminReviewsQuery({
        status: statusTab,
        verifiedTicket:
            verifiedFilter === "ALL" ? undefined : verifiedFilter === "VERIFIED",
        keyword: searchQuery.trim() || undefined,
        pageNo: paginationModel.page,
        pageSize: paginationModel.pageSize,
    });

    const { data: statsData, refetch: refetchStats } = useGetAdminReviewStatsQuery();
    const [moderateReview, { isLoading: isModerating }] = useModerateReviewMutation();
    const [deleteReview, { isLoading: isDeleting }] = useAdminDeleteReviewMutation();

    useEffect(() => {
        if (isError) {
            dispatch(
                openSnackbar({
                    message:
                        error?.data?.message ||
                        error?.error ||
                        "Không thể tải danh sách đánh giá phim từ máy chủ.",
                    type: "error",
                })
            );
        }
    }, [isError, error, dispatch]);

    const rows = useMemo(() => reviewPage?.content || [], [reviewPage]);
    const totalElements = reviewPage?.totalElements || 0;

    const kpiCards = useMemo(() => {
        const total = statsData?.totalReviews ?? 0;
        const pending = statsData?.pendingCount ?? 0;
        const approved = statsData?.approvedCount ?? 0;
        const verified = statsData?.verifiedCount ?? 0;
        const avg = statsData?.averageRating !== undefined ? Number(statsData.averageRating).toFixed(1) : "0.0";

        return [
            {
                title: "Tổng số đánh giá",
                value: `${total}`,
                subtitle: `${statsData?.rejectedCount ?? 0} từ chối · ${statsData?.hiddenCount ?? 0} đã ẩn`,
                icon: <RateReviewOutlinedIcon fontSize="medium" />,
                bigIcon: <RateReviewOutlinedIcon fontSize="inherit" />,
                bgColor: "#1976d2",
            },
            {
                title: "Chờ kiểm duyệt",
                value: `${pending}`,
                subtitle: pending > 0 ? "Cần quản trị viên xử lý" : "Không có bài tồn đọng",
                icon: <HourglassEmptyOutlinedIcon fontSize="medium" />,
                bigIcon: <HourglassEmptyOutlinedIcon fontSize="inherit" />,
                bgColor: "#f57c00",
            },
            {
                title: "Đã duyệt hiển thị",
                value: `${approved}`,
                subtitle: `${verified} đánh giá đã mua vé`,
                icon: <CheckCircleOutlineOutlinedIcon fontSize="medium" />,
                bigIcon: <CheckCircleOutlineOutlinedIcon fontSize="inherit" />,
                bgColor: "#2e7d32",
            },
            {
                title: "Điểm trung bình",
                value: `${avg} / 10`,
                subtitle: "Tính trên các bài đã duyệt",
                icon: <StarOutlineRoundedIcon fontSize="medium" />,
                bigIcon: <StarOutlineRoundedIcon fontSize="inherit" />,
                bgColor: "#0284c7",
            },
        ];
    }, [statsData]);

    const handleRefresh = () => {
        refetch();
        refetchStats();
        dispatch(openSnackbar({ message: "Đã làm mới danh sách đánh giá.", type: "info" }));
    };

    const handleResetFilters = () => {
        setStatusTab("ALL");
        setVerifiedFilter("ALL");
        setSearchQuery("");
        setPaginationModel((prev) => ({ ...prev, page: 0 }));
    };

    const openModerationDialog = (review) => {
        setSelectedReview(review);
        setModerationNote(review.moderationNote || "");
        setModerateModalOpen(true);
    };

    const executeModeration = async (reviewId, action, noteValue) => {
        try {
            await moderateReview({
                reviewId,
                action,
                moderationNote: noteValue,
                moderatedBy: currentAdmin?.userId || "ADMIN",
            }).unwrap();

            const actionLabel = {
                APPROVE: "Đã duyệt hiển thị đánh giá!",
                REJECT: "Đã từ chối đánh giá.",
                HIDE: "Đã ẩn đánh giá khỏi trang phim.",
                RESTORE: "Đã khôi phục hiển thị đánh giá.",
            }[action];

            dispatch(openSnackbar({ message: actionLabel || "Cập nhật thành công!", type: "success" }));
            setModerateModalOpen(false);
            setSelectedReview(null);
        } catch (err) {
            dispatch(
                openSnackbar({
                    message: err?.data?.message || "Thao tác kiểm duyệt thất bại.",
                    type: "error",
                })
            );
        }
    };

    const handleConfirmDelete = async () => {
        if (!reviewToDelete) return;
        try {
            await deleteReview(reviewToDelete.id).unwrap();
            dispatch(openSnackbar({ message: "Đã xóa vĩnh viễn bài đánh giá.", type: "success" }));
            setDeleteModalOpen(false);
            setReviewToDelete(null);
        } catch (err) {
            dispatch(
                openSnackbar({
                    message: err?.data?.message || "Không thể xóa đánh giá.",
                    type: "error",
                })
            );
        }
    };

    const columns = [
        {
            field: "movieTitle",
            headerName: "Phim",
            minWidth: 190,
            flex: 1,
            renderCell: (params) => (
                <div className="flex items-center gap-2.5 py-2">
                    {params.row.moviePoster && (
                        <img
                            src={params.row.moviePoster}
                            alt={params.value}
                            className="w-8 h-11 rounded object-cover border border-[#e8eaec] shrink-0"
                        />
                    )}
                    <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#131416] truncate">
                            {params.value || params.row.movieId}
                        </p>
                    </div>
                </div>
            ),
        },
        {
            field: "reviewerName",
            headerName: "Người đánh giá",
            minWidth: 170,
            flex: 0.9,
            renderCell: (params) => (
                <div className="py-2">
                    <div className="flex items-center gap-1">
                        <span className="text-xs font-semibold text-[#131416] truncate">{params.value}</span>
                        {params.row.verifiedTicket && (
                            <Tooltip title="Đã mua vé xem phim tại rạp">
                                <VerifiedOutlinedIcon sx={{ fontSize: 14 }} className="text-[#1e7b4f]" />
                            </Tooltip>
                        )}
                    </div>
                    <p className="text-[11px] text-[#5d5f60]">
                        {params.row.verifiedTicket ? "Đã xem rạp" : "Khán giả tự do"}
                    </p>
                </div>
            ),
        },
        {
            field: "rating",
            headerName: "Điểm",
            width: 90,
            align: "right",
            headerAlign: "right",
            renderCell: (params) => (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#fffbeb] border border-[#a86f0c]/20 text-[#92400e] font-semibold text-xs tabular-nums">
                    <StarRateRoundedIcon sx={{ fontSize: 14 }} />
                    {Number(params.value || 0).toFixed(1)}
                </span>
            ),
        },
        {
            field: "content",
            headerName: "Nội dung đánh giá",
            minWidth: 260,
            flex: 1.5,
            renderCell: (params) => (
                <div className="py-2 min-w-0">
                    {params.row.title && (
                        <p className="text-xs font-semibold text-[#131416] truncate">{params.row.title}</p>
                    )}
                    <p className="text-xs text-[#5d5f60] line-clamp-2">{params.value}</p>
                    {params.row.moderationNote && (
                        <p className="text-[11px] text-[#c4242a] font-medium truncate mt-0.5">
                            Ghi chú: {params.row.moderationNote}
                        </p>
                    )}
                </div>
            ),
        },
        {
            field: "likesCount",
            headerName: "Hữu ích",
            width: 90,
            align: "right",
            headerAlign: "right",
            renderCell: (params) => (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#5d5f60] tabular-nums">
                    {params.value ?? 0}
                    <ThumbUpAltOutlinedIcon sx={{ fontSize: 13 }} />
                </span>
            ),
        },
        {
            field: "status",
            headerName: "Trạng thái",
            width: 130,
            renderCell: (params) => (
                <StatusChip status={params.value} configs={REVIEW_STATUS_CONFIG} />
            ),
        },
        {
            field: "createdAt",
            headerName: "Ngày gửi",
            width: 135,
            renderCell: (params) => (
                <span className="text-xs text-[#5d5f60] tabular-nums">
                    {params.value ? dayjs(params.value).format("DD/MM/YYYY HH:mm") : "—"}
                </span>
            ),
        },
        {
            field: "actions",
            headerName: "Thao tác",
            width: 155,
            sortable: false,
            renderCell: (params) => {
                const row = params.row;
                return (
                    <div className="flex items-center gap-1">
                        <Tooltip title="Xem chi tiết & Kiểm duyệt">
                            <IconButton
                                size="small"
                                onClick={() => openModerationDialog(row)}
                                sx={{ color: "#1d5fbf", borderRadius: "6px", "&:hover": { bgcolor: "#eef4fc" } }}
                            >
                                <VisibilityOutlinedIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>

                        {row.status === "PENDING" && (
                            <Tooltip title="Duyệt nhanh">
                                <IconButton
                                    size="small"
                                    disabled={isModerating}
                                    onClick={() => executeModeration(row.id, "APPROVE", "Đã duyệt")}
                                    sx={{ color: "#1e7b4f", borderRadius: "6px", "&:hover": { bgcolor: "#dcfae5" } }}
                                >
                                    <CheckCircleOutlineOutlinedIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        )}

                        {row.status === "APPROVED" && (
                            <Tooltip title="Ẩn đánh giá">
                                <IconButton
                                    size="small"
                                    disabled={isModerating}
                                    onClick={() => openModerationDialog(row)}
                                    sx={{ color: "#92400e", borderRadius: "6px", "&:hover": { bgcolor: "#fffbeb" } }}
                                >
                                    <VisibilityOffOutlinedIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        )}

                        {(row.status === "HIDDEN" || row.status === "REJECTED") && (
                            <Tooltip title="Khôi phục & Duyệt">
                                <IconButton
                                    size="small"
                                    disabled={isModerating}
                                    onClick={() => executeModeration(row.id, "RESTORE", "Đã khôi phục")}
                                    sx={{ color: "#1d5fbf", borderRadius: "6px", "&:hover": { bgcolor: "#eef4fc" } }}
                                >
                                    <RestoreOutlinedIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        )}

                        <Tooltip title="Xóa vĩnh viễn">
                            <IconButton
                                size="small"
                                onClick={() => {
                                    setReviewToDelete(row);
                                    setDeleteModalOpen(true);
                                }}
                                sx={{ color: "#c4242a", borderRadius: "6px", "&:hover": { bgcolor: "#ffedea" } }}
                            >
                                <DeleteOutlineOutlinedIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    </div>
                );
            },
        },
    ];

    return (
        <div className="py-6 space-y-5">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-[22px] font-semibold text-[#131416] tracking-tight">
                        Đánh giá & Bình luận phim
                    </h2>
                    <p className="text-xs text-[#5d5f60] mt-1">
                        Kiểm duyệt nội dung đánh giá từ khán giả và đồng bộ điểm trung bình phim
                    </p>
                </div>

                <Button
                    variant="outlined"
                    size="small"
                    startIcon={<RefreshOutlinedIcon sx={{ fontSize: 16 }} />}
                    onClick={handleRefresh}
                    sx={{
                        height: "32px",
                        borderRadius: "6px",
                        textTransform: "none",
                        fontWeight: 500,
                        fontSize: "12px",
                        borderColor: "#e8eaec",
                        color: "#131416",
                        bgcolor: "#ffffff",
                        "&:hover": { borderColor: "#cdced1", bgcolor: "#f4f6f8" },
                    }}
                >
                    Làm mới
                </Button>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {kpiCards.map((card, idx) => (
                    <StatCard key={idx} {...card} />
                ))}
            </div>

            {/* Filter Toolbar */}
            <FilterToolbar>
                <FilterToolbarHeader>
                    <FilterTabs
                        tabs={REVIEW_QUICK_TABS}
                        activeTab={statusTab}
                        onChange={(val) => {
                            setStatusTab(val);
                            setPaginationModel((prev) => ({ ...prev, page: 0 }));
                        }}
                    />
                    <div className="flex items-center gap-2">
                        <ResultCountBadge count={totalElements} unit="đánh giá" />
                        <ResetFilterButton onClick={handleResetFilters} />
                    </div>
                </FilterToolbarHeader>

                <FilterToolbarControls>
                    <SearchInput
                        value={searchQuery}
                        onChange={(val) => {
                            setSearchQuery(val);
                            setPaginationModel((prev) => ({ ...prev, page: 0 }));
                        }}
                        placeholder="Tìm theo tên người gửi, tiêu đề, nội dung..."
                    />
                    <FilterSelect
                        value={verifiedFilter}
                        onChange={(val) => {
                            setVerifiedFilter(val);
                            setPaginationModel((prev) => ({ ...prev, page: 0 }));
                        }}
                        options={[
                            { value: "ALL", label: "Tất cả xác thực vé" },
                            { value: "VERIFIED", label: "Đã mua vé (Verified)" },
                            { value: "UNVERIFIED", label: "Chưa xác thực vé" },
                        ]}
                    />
                </FilterToolbarControls>
            </FilterToolbar>

            {/* DataGrid */}
            <div className="bg-white rounded-lg border border-[#e8eaec] overflow-hidden">
                {isLoading ? (
                    <TableSkeleton />
                ) : (
                    <DataGrid
                        rows={rows}
                        columns={columns}
                        getRowHeight={() => "auto"}
                        rowCount={totalElements}
                        paginationMode="server"
                        paginationModel={paginationModel}
                        onPaginationModelChange={setPaginationModel}
                        pageSizeOptions={[10, 20, 50]}
                        disableRowSelectionOnClick
                        autoHeight
                        sx={{
                            border: "none",
                            fontFamily: "inherit",
                            "& .MuiDataGrid-columnHeaders": {
                                backgroundColor: "#f9fbfc",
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
                                backgroundColor: "#f4f6f8",
                            },
                        }}
                    />
                )}
            </div>

            {/* Moderation Detail Dialog */}
            <Dialog
                open={moderateModalOpen}
                onClose={() => setModerateModalOpen(false)}
                maxWidth="sm"
                fullWidth
                PaperProps={{ elevation: 0, sx: { borderRadius: "12px", border: "1px solid #e8eaec", p: 0.5 } }}
            >
                <DialogTitle sx={{ fontWeight: 600, fontSize: "16px", color: "#131416" }}>
                    Chi tiết & Kiểm duyệt đánh giá
                </DialogTitle>
                <DialogContent dividers className="space-y-4">
                    {selectedReview && (
                        <>
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-sm font-semibold text-[#131416]">
                                        {selectedReview.movieTitle || selectedReview.movieId}
                                    </p>
                                    <p className="text-xs text-[#5d5f60]">
                                        Người viết: <strong>{selectedReview.reviewerName}</strong> ·{" "}
                                        {selectedReview.verifiedTicket ? "Đã mua vé rạp" : "Chưa mua vé"}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#fffbeb] border border-[#a86f0c]/20 text-[#92400e] font-semibold text-xs tabular-nums">
                                        <StarRateRoundedIcon sx={{ fontSize: 14 }} />
                                        {selectedReview.rating}/10
                                    </span>
                                    <StatusChip status={selectedReview.status} configs={REVIEW_STATUS_CONFIG} />
                                </div>
                            </div>

                            {selectedReview.title && (
                                <p className="text-sm font-semibold text-[#131416]">{selectedReview.title}</p>
                            )}

                            <div className="p-3 rounded-lg bg-[#f4f6f8] border border-[#e8eaec] text-xs sm:text-sm text-[#131416] whitespace-pre-line">
                                {selectedReview.content}
                            </div>

                            {Array.isArray(selectedReview.tags) && selectedReview.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                    {selectedReview.tags.map((t, i) => (
                                        <span
                                            key={i}
                                            className="px-2 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf] text-xs font-medium"
                                        >
                                            #{t}
                                        </span>
                                    ))}
                                </div>
                            )}

                            <TextField
                                fullWidth
                                multiline
                                rows={2}
                                label="Ghi chú kiểm duyệt"
                                value={moderationNote}
                                onChange={(e) => setModerationNote(e.target.value)}
                                placeholder="Nhập lý do duyệt / từ chối / ẩn bài..."
                                size="small"
                            />
                        </>
                    )}
                </DialogContent>
                <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
                    <Button
                        onClick={() => setModerateModalOpen(false)}
                        sx={{ textTransform: "none", color: "#5d5f60", fontWeight: 500 }}
                    >
                        Đóng
                    </Button>

                    {selectedReview?.status === "PENDING" && (
                        <>
                            <Button
                                variant="outlined"
                                color="error"
                                startIcon={<BlockOutlinedIcon />}
                                disabled={isModerating}
                                onClick={() =>
                                    executeModeration(
                                        selectedReview.id,
                                        "REJECT",
                                        moderationNote || "Nội dung không phù hợp"
                                    )
                                }
                                sx={{ textTransform: "none", borderRadius: "6px", fontWeight: 600 }}
                            >
                                Từ chối
                            </Button>
                            <Button
                                variant="contained"
                                startIcon={<CheckCircleOutlineOutlinedIcon />}
                                disabled={isModerating}
                                onClick={() =>
                                    executeModeration(
                                        selectedReview.id,
                                        "APPROVE",
                                        moderationNote || "Hợp lệ"
                                    )
                                }
                                sx={{
                                    textTransform: "none",
                                    borderRadius: "6px",
                                    fontWeight: 600,
                                    bgcolor: "#1e7b4f",
                                    "&:hover": { bgcolor: "#165c3b" },
                                }}
                            >
                                Duyệt hiển thị
                            </Button>
                        </>
                    )}

                    {selectedReview?.status === "APPROVED" && (
                        <Button
                            variant="contained"
                            startIcon={<VisibilityOffOutlinedIcon />}
                            disabled={isModerating}
                            onClick={() =>
                                executeModeration(
                                    selectedReview.id,
                                    "HIDE",
                                    moderationNote || "Ẩn bởi quản trị viên"
                                )
                            }
                            sx={{
                                textTransform: "none",
                                borderRadius: "6px",
                                fontWeight: 600,
                                bgcolor: "#92400e",
                                "&:hover": { bgcolor: "#78350f" },
                            }}
                        >
                            Ẩn bài viết
                        </Button>
                    )}

                    {(selectedReview?.status === "HIDDEN" || selectedReview?.status === "REJECTED") && (
                        <Button
                            variant="contained"
                            startIcon={<RestoreOutlinedIcon />}
                            disabled={isModerating}
                            onClick={() =>
                                executeModeration(
                                    selectedReview.id,
                                    "RESTORE",
                                    moderationNote || "Khôi phục hiển thị"
                                )
                            }
                            sx={{
                                textTransform: "none",
                                borderRadius: "6px",
                                fontWeight: 600,
                                bgcolor: "#1d5fbf",
                                "&:hover": { bgcolor: "#174ca0" },
                            }}
                        >
                            Khôi phục & Duyệt
                        </Button>
                    )}
                </DialogActions>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog
                open={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{ elevation: 0, sx: { borderRadius: "12px", border: "1px solid #e8eaec", p: 0.5 } }}
            >
                <DialogTitle sx={{ fontWeight: 600, fontSize: "16px", display: "flex", alignItems: "center", gap: 1, color: "#131416" }}>
                    <WarningAmberOutlinedIcon sx={{ color: "#c4242a", fontSize: 20 }} />
                    Xác nhận xóa đánh giá
                </DialogTitle>
                <DialogContent>
                    <p className="text-xs sm:text-sm text-[#5d5f60]">
                        Bạn có chắc chắn muốn xóa vĩnh viễn bài đánh giá của{" "}
                        <strong className="text-[#131416]">{reviewToDelete?.reviewerName}</strong>? Hành động này không thể hoàn tác.
                    </p>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button
                        onClick={() => setDeleteModalOpen(false)}
                        sx={{ textTransform: "none", color: "#5d5f60", fontWeight: 500 }}
                    >
                        Hủy
                    </Button>
                    <Button
                        variant="contained"
                        disabled={isDeleting}
                        onClick={handleConfirmDelete}
                        sx={{
                            textTransform: "none",
                            borderRadius: "6px",
                            fontWeight: 600,
                            bgcolor: "#c4242a",
                            "&:hover": { bgcolor: "#831c1e" },
                        }}
                    >
                        {isDeleting ? "Đang xóa..." : "Xóa vĩnh viễn"}
                    </Button>
                </DialogActions>
            </Dialog>
        </div>
    );
}
