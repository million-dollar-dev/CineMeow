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
                subtitle: `${statsData?.rejectedCount ?? 0} từ chối • ${statsData?.hiddenCount ?? 0} đã ẩn`,
                icon: <RateReviewOutlinedIcon fontSize="medium" />,
                bigIcon: <RateReviewOutlinedIcon fontSize="inherit" />,
                bgColor: "#7C3AED",
            },
            {
                title: "Chờ kiểm duyệt",
                value: `${pending}`,
                subtitle: pending > 0 ? "Cần quản trị viên xử lý" : "Không có bài tồn đọng",
                icon: <HourglassEmptyOutlinedIcon fontSize="medium" />,
                bigIcon: <HourglassEmptyOutlinedIcon fontSize="inherit" />,
                bgColor: "#F59E0B",
            },
            {
                title: "Đã duyệt hiển thị",
                value: `${approved}`,
                subtitle: `${verified} đánh giá đã mua vé`,
                icon: <CheckCircleOutlineOutlinedIcon fontSize="medium" />,
                bigIcon: <CheckCircleOutlineOutlinedIcon fontSize="inherit" />,
                bgColor: "#10B981",
            },
            {
                title: "Điểm trung bình",
                value: `${avg} / 10`,
                subtitle: "Tính trên các bài đã duyệt",
                icon: <StarOutlineRoundedIcon fontSize="medium" />,
                bigIcon: <StarOutlineRoundedIcon fontSize="inherit" />,
                bgColor: "#0284C7",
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
                            className="w-8 h-11 rounded-md object-cover border border-slate-200 shrink-0"
                        />
                    )}
                    <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">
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
                        <span className="text-xs font-bold text-slate-800 truncate">{params.value}</span>
                        {params.row.verifiedTicket && (
                            <Tooltip title="Đã mua vé xem phim tại rạp">
                                <VerifiedOutlinedIcon sx={{ fontSize: 14 }} className="text-emerald-600" />
                            </Tooltip>
                        )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                        {params.row.verifiedTicket ? "Đã xem rạp" : "Khán giả tự do"}
                    </p>
                </div>
            ),
        },
        {
            field: "rating",
            headerName: "Điểm",
            width: 90,
            renderCell: (params) => (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 font-bold text-xs">
                    ★ {Number(params.value || 0).toFixed(1)}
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
                        <p className="text-xs font-bold text-slate-800 truncate">{params.row.title}</p>
                    )}
                    <p className="text-xs text-slate-600 line-clamp-2">{params.value}</p>
                    {params.row.moderationNote && (
                        <p className="text-[11px] text-rose-600 font-medium truncate mt-0.5">
                            Ghi chú: {params.row.moderationNote}
                        </p>
                    )}
                </div>
            ),
        },
        {
            field: "likesCount",
            headerName: "Hữu ích",
            width: 85,
            renderCell: (params) => (
                <span className="text-xs font-semibold text-slate-600">{params.value ?? 0} 👍</span>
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
                <span className="text-xs text-slate-500">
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
                                className="text-violet-600 hover:bg-violet-50"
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
                                    className="text-emerald-600 hover:bg-emerald-50"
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
                                    className="text-amber-600 hover:bg-amber-50"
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
                                    className="text-sky-600 hover:bg-sky-50"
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
                                className="text-rose-600 hover:bg-rose-50"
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
        <div className="py-6 space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
                        <RateReviewOutlinedIcon className="text-violet-600" />
                        <span>Kiểm Duyệt Đánh Giá & Bình Luận Phim</span>
                    </h2>
                    <p className="text-xs text-slate-400 font-medium mt-1">
                        Quản lý bài review từ khán giả, kiểm duyệt nội dung vi phạm và đồng bộ điểm đánh giá phim
                    </p>
                </div>

                <Button
                    variant="outlined"
                    size="small"
                    startIcon={<RefreshOutlinedIcon />}
                    onClick={handleRefresh}
                    sx={{
                        borderRadius: "12px",
                        textTransform: "none",
                        fontWeight: 700,
                        borderColor: "#E2E8F0",
                        color: "#334155",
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
                        onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setPaginationModel((prev) => ({ ...prev, page: 0 }));
                        }}
                        placeholder="Tìm theo tên người gửi, tiêu đề, nội dung..."
                    />
                    <FilterSelect
                        value={verifiedFilter}
                        onChange={(e) => {
                            setVerifiedFilter(e.target.value);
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
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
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
                            "& .MuiDataGrid-columnHeaders": {
                                backgroundColor: "#F8FAFC",
                                fontWeight: 700,
                                fontSize: "12px",
                                color: "#475569",
                            },
                            "& .MuiDataGrid-cell": {
                                display: "flex",
                                alignItems: "center",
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
                PaperProps={{ sx: { borderRadius: "20px", p: 1 } }}
            >
                <DialogTitle sx={{ fontWeight: 800, fontSize: "18px" }}>
                    Chi Tiết & Kiểm Duyệt Đánh Giá
                </DialogTitle>
                <DialogContent dividers className="space-y-4">
                    {selectedReview && (
                        <>
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-sm font-bold text-slate-900">
                                        {selectedReview.movieTitle || selectedReview.movieId}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        Người viết: <strong>{selectedReview.reviewerName}</strong> •{" "}
                                        {selectedReview.verifiedTicket ? "Đã mua vé rạp" : "Chưa mua vé"}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 font-bold text-xs">
                                        ★ {selectedReview.rating}/10
                                    </span>
                                    <StatusChip status={selectedReview.status} configs={REVIEW_STATUS_CONFIG} />
                                </div>
                            </div>

                            {selectedReview.title && (
                                <p className="text-sm font-bold text-slate-800">{selectedReview.title}</p>
                            )}

                            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 whitespace-pre-line">
                                {selectedReview.content}
                            </div>

                            {Array.isArray(selectedReview.tags) && selectedReview.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                    {selectedReview.tags.map((t, i) => (
                                        <span
                                            key={i}
                                            className="px-2 py-0.5 rounded-md bg-violet-50 border border-violet-200 text-violet-700 text-xs font-semibold"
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
                                label="Ghi chú kiểm duyệt (moderationNote)"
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
                        sx={{ textTransform: "none", color: "#64748B", fontWeight: 700 }}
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
                                sx={{ textTransform: "none", borderRadius: "10px", fontWeight: 700 }}
                            >
                                Từ chối
                            </Button>
                            <Button
                                variant="contained"
                                color="success"
                                startIcon={<CheckCircleOutlineOutlinedIcon />}
                                disabled={isModerating}
                                onClick={() =>
                                    executeModeration(
                                        selectedReview.id,
                                        "APPROVE",
                                        moderationNote || "Hợp lệ"
                                    )
                                }
                                sx={{ textTransform: "none", borderRadius: "10px", fontWeight: 700 }}
                            >
                                Duyệt hiển thị
                            </Button>
                        </>
                    )}

                    {selectedReview?.status === "APPROVED" && (
                        <Button
                            variant="contained"
                            color="warning"
                            startIcon={<VisibilityOffOutlinedIcon />}
                            disabled={isModerating}
                            onClick={() =>
                                executeModeration(
                                    selectedReview.id,
                                    "HIDE",
                                    moderationNote || "Ẩn bởi quản trị viên"
                                )
                            }
                            sx={{ textTransform: "none", borderRadius: "10px", fontWeight: 700 }}
                        >
                            Ẩn bài viết
                        </Button>
                    )}

                    {(selectedReview?.status === "HIDDEN" || selectedReview?.status === "REJECTED") && (
                        <Button
                            variant="contained"
                            color="primary"
                            startIcon={<RestoreOutlinedIcon />}
                            disabled={isModerating}
                            onClick={() =>
                                executeModeration(
                                    selectedReview.id,
                                    "RESTORE",
                                    moderationNote || "Khôi phục hiển thị"
                                )
                            }
                            sx={{ textTransform: "none", borderRadius: "10px", fontWeight: 700 }}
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
                PaperProps={{ sx: { borderRadius: "20px", p: 1 } }}
            >
                <DialogTitle sx={{ fontWeight: 800, display: "flex", alignItems: "center", gap: 1 }}>
                    <WarningAmberOutlinedIcon color="error" />
                    Xác nhận xóa đánh giá
                </DialogTitle>
                <DialogContent>
                    <p className="text-xs sm:text-sm text-slate-600">
                        Bạn có chắc chắn muốn xóa vĩnh viễn bài đánh giá của{" "}
                        <strong>{reviewToDelete?.reviewerName}</strong>? Hành động này không thể hoàn tác.
                    </p>
                </DialogContent>
                <DialogActions sx={{ px: 3, py: 2 }}>
                    <Button
                        onClick={() => setDeleteModalOpen(false)}
                        sx={{ textTransform: "none", color: "#64748B", fontWeight: 700 }}
                    >
                        Hủy
                    </Button>
                    <Button
                        variant="contained"
                        color="error"
                        disabled={isDeleting}
                        onClick={handleConfirmDelete}
                        sx={{ textTransform: "none", borderRadius: "10px", fontWeight: 700 }}
                    >
                        {isDeleting ? "Đang xóa..." : "Xóa vĩnh viễn"}
                    </Button>
                </DialogActions>
            </Dialog>
        </div>
    );
}
