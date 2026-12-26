import React, { useState, useMemo, useEffect, useCallback } from "react";
import { Tooltip, IconButton } from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import { useDispatch } from "react-redux";
import dayjs from "dayjs";

// Redux
import { openSnackbar } from "../redux/slices/snackbarSlice.js";

// Constants & Mock
import {
    TRANSACTION_STORAGE_KEY,
    TRANSACTION_STATUS_CONFIG,
    PAYMENT_GATEWAYS,
    TRANSACTION_TYPES,
    TRANSACTION_QUICK_TABS,
    TRANSACTION_SORT_OPTIONS,
} from "../constants/transactionConstants.js";
import { MOCK_TRANSACTIONS } from "../mock/mockTransactions.js";

// Components
import StatCard from "../components/OverviewStats/StatCard.jsx";
import StatusChip from "../components/StatusChip.jsx";
import TransactionDetailModal from "../components/TransactionManagement/TransactionDetailModal.jsx";
import RefundTransactionModal from "../components/TransactionManagement/RefundTransactionModal.jsx";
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

// Icons
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import SyncOutlinedIcon from "@mui/icons-material/SyncOutlined";
import FilterListOutlinedIcon from "@mui/icons-material/FilterListOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import CurrencyExchangeOutlinedIcon from "@mui/icons-material/CurrencyExchangeOutlined";
import AttachMoneyOutlinedIcon from "@mui/icons-material/AttachMoneyOutlined";
import DoneAllOutlinedIcon from "@mui/icons-material/DoneAllOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";

export default function TransactionManagementPage() {
    const dispatch = useDispatch();

    // 1. Transactions State with LocalStorage Persistence
    const [transactions, setTransactions] = useState(() => {
        try {
            const saved = localStorage.getItem(TRANSACTION_STORAGE_KEY);
            if (saved) return JSON.parse(saved);
        } catch (e) {
            console.error("Failed to parse saved transactions:", e);
        }
        return MOCK_TRANSACTIONS;
    });

    useEffect(() => {
        try {
            localStorage.setItem(TRANSACTION_STORAGE_KEY, JSON.stringify(transactions));
        } catch (e) {
            console.error("Failed to save transactions to localStorage:", e);
        }
    }, [transactions]);

    // 2. Filter & Search States
    const [statusTab, setStatusTab] = useState("ALL");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedGateway, setSelectedGateway] = useState("ALL");
    const [selectedType, setSelectedType] = useState("ALL");
    const [sortBy, setSortBy] = useState("NEWEST");

    // 3. Modals State
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedTxn, setSelectedTxn] = useState(null);

    const [refundModalOpen, setRefundModalOpen] = useState(false);
    const [txnToRefund, setTxnToRefund] = useState(null);
    const [isRefreshing, setIsRefreshing] = useState(false);

    // 4. Data Refresh Handler
    const handleRefresh = () => {
        setIsRefreshing(true);
        setTransactions(MOCK_TRANSACTIONS);
        localStorage.setItem(TRANSACTION_STORAGE_KEY, JSON.stringify(MOCK_TRANSACTIONS));
        dispatch(
            openSnackbar({
                message: "Đã làm mới và đồng bộ lại toàn bộ dữ liệu giao dịch!",
                type: "success",
            })
        );
        setTimeout(() => setIsRefreshing(false), 600);
    };

    // 6. Sync All Gateways Handler (Reconciliation Simulation)
    const handleSyncAllGateways = () => {
        let reconciledCount = 0;
        const now = dayjs().format("YYYY-MM-DD HH:mm:ss");
        const updated = transactions.map((t) => {
            if (t.status === "PENDING") {
                reconciledCount++;
                return {
                    ...t,
                    status: "SUCCESS",
                    completedAt: now,
                    responseCode: "00",
                    responseMessage: "Cổng thanh toán xác thực: Giao dịch đã thanh toán thành công",
                    timeline: [
                        ...(t.timeline || []),
                        {
                            time: now,
                            title: "Đối soát tự động thành công",
                            description: "Hệ thống truy vấn QueryDR và đối chiếu khớp lệnh với cổng",
                            status: "SUCCESS",
                        },
                    ],
                };
            }
            return t;
        });

        setTransactions(updated);
        dispatch(
            openSnackbar({
                message:
                    reconciledCount > 0
                        ? `Đối soát thành công! Đã khớp lệnh ${reconciledCount} giao dịch đang chờ.`
                        : "Toàn bộ giao dịch trên các cổng đều đã ở trạng thái đồng bộ!",
                type: "success",
            })
        );
    };

    // 7. Single Transaction Recheck with Gateway
    const handleRecheckGateway = useCallback(
        (txn) => {
            if (!txn) return;
            const now = dayjs().format("YYYY-MM-DD HH:mm:ss");

            setTransactions((prevList) =>
                prevList.map((t) => {
                    if (t.id === txn.id) {
                        const isNowSuccess = t.status === "PENDING" ? "SUCCESS" : t.status;
                        const newTimelineItem = {
                            time: now,
                            title: "Truy vấn trạng thái cổng (QueryDR)",
                            description: `Kiểm tra mã tham chiếu ${t.gatewayRef}. Kết quả: Hợp lệ.`,
                            status: isNowSuccess,
                        };
                        return {
                            ...t,
                            status: isNowSuccess,
                            completedAt: isNowSuccess === "SUCCESS" && !t.completedAt ? now : t.completedAt,
                            responseMessage: `Đã đối soát lại lúc ${now}`,
                            timeline: [...(t.timeline || []), newTimelineItem],
                        };
                    }
                    return t;
                })
            );

            setSelectedTxn((prev) =>
                prev && prev.id === txn.id
                    ? {
                          ...prev,
                          status: prev.status === "PENDING" ? "SUCCESS" : prev.status,
                          responseMessage: `Đã đối soát lại lúc ${now}`,
                      }
                    : prev
            );

            dispatch(
                openSnackbar({
                    message: `Đã kiểm tra lại giao dịch #${txn.txnCode} với cổng ${txn.gateway}!`,
                    type: "success",
                })
            );
        },
        [dispatch]
    );

    // 8. Refund Action Confirmation
    const handleConfirmRefund = ({ transactionId, refundAmount, reason, refundMethod }) => {
        const now = dayjs().format("YYYY-MM-DD HH:mm:ss");

        const updated = transactions.map((t) => {
            if (t.id === transactionId) {
                const newTimelineItem = {
                    time: now,
                    title: "Thực hiện hoàn tiền",
                    description: `Hoàn ${refundAmount.toLocaleString("vi-VN")} ₫. Phương thức: ${refundMethod}. Lý do: ${reason}`,
                    status: "REFUNDED",
                };
                return {
                    ...t,
                    status: "REFUNDED",
                    type: "REFUND",
                    completedAt: now,
                    responseCode: "REFUND_SUCCESS",
                    responseMessage: `Đã hoàn tiền ${refundAmount.toLocaleString("vi-VN")} ₫`,
                    timeline: [...(t.timeline || []), newTimelineItem],
                };
            }
            return t;
        });

        setTransactions(updated);
        setRefundModalOpen(false);
        setTxnToRefund(null);

        if (detailModalOpen && selectedTxn?.id === transactionId) {
            setSelectedTxn((prev) => ({
                ...prev,
                status: "REFUNDED",
                type: "REFUND",
                responseMessage: `Đã hoàn tiền ${refundAmount.toLocaleString("vi-VN")} ₫`,
            }));
        }

        dispatch(
            openSnackbar({
                message: `Đã hoàn trả thành công ${refundAmount.toLocaleString("vi-VN")} ₫ cho khách hàng!`,
                type: "success",
            })
        );
    };

    // 9. Copy Helper
    const handleCopyCode = useCallback(
        (code, e) => {
            if (e) e.stopPropagation();
            navigator.clipboard.writeText(code);
            dispatch(
                openSnackbar({
                    message: `Đã sao chép mã ${code} vào bộ nhớ tạm!`,
                    type: "info",
                })
            );
        },
        [dispatch]
    );

    // 10. KPI Statistics Calculation
    const stats = useMemo(() => {
        const total = transactions.length;
        const successTxns = transactions.filter((t) => t.status === "SUCCESS");
        const totalRevenue = successTxns.reduce(
            (sum, t) => sum + (t.type === "PAYMENT" || t.type === "TOPUP" ? t.amount : 0),
            0
        );
        const pendingCount = transactions.filter((t) => t.status === "PENDING").length;
        const refundTotal = transactions
            .filter((t) => t.status === "REFUNDED" || t.type === "REFUND")
            .reduce((sum, t) => sum + t.amount, 0);

        const successRate = total > 0 ? ((successTxns.length / total) * 100).toFixed(1) : 0;

        return [
            {
                title: "Tổng doanh thu quyết toán",
                value: `${totalRevenue.toLocaleString("vi-VN")} ₫`,
                subtitle: "+18.2% tăng trưởng dòng tiền",
                icon: <AttachMoneyOutlinedIcon fontSize="medium" />,
                bigIcon: <AttachMoneyOutlinedIcon fontSize="inherit" />,
                bgColor: "#1976d2",
            },
            {
                title: "Giao dịch thành công",
                value: `${successRate}%`,
                subtitle: `${successTxns.length} / ${total} giao dịch hoàn tất`,
                icon: <DoneAllOutlinedIcon fontSize="medium" />,
                bigIcon: <DoneAllOutlinedIcon fontSize="inherit" />,
                bgColor: "#2e7d32",
            },
            {
                title: "Đang chờ đối soát",
                value: `${pendingCount} giao dịch`,
                subtitle: "Cần xác thực IPN Webhook",
                icon: <AccessTimeOutlinedIcon fontSize="medium" />,
                bigIcon: <AccessTimeOutlinedIcon fontSize="inherit" />,
                bgColor: "#f57c00",
            },
            {
                title: "Tổng tiền đã hoàn trả",
                value: `${refundTotal.toLocaleString("vi-VN")} ₫`,
                subtitle: "Quyết toán qua cổng & ví",
                icon: <CurrencyExchangeOutlinedIcon fontSize="medium" />,
                bigIcon: <CurrencyExchangeOutlinedIcon fontSize="inherit" />,
                bgColor: "#0284c7",
            },
        ];
    }, [transactions]);

    // 11. Filter & Sort Logic
    const filteredTransactions = useMemo(() => {
        let result = [...transactions];

        if (statusTab !== "ALL") {
            result = result.filter((t) => t.status === statusTab);
        }

        if (selectedGateway !== "ALL") {
            result = result.filter((t) => t.gateway === selectedGateway);
        }

        if (selectedType !== "ALL") {
            result = result.filter((t) => t.type === selectedType);
        }

        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase().trim();
            result = result.filter(
                (t) =>
                    t.txnCode.toLowerCase().includes(query) ||
                    (t.gatewayRef && t.gatewayRef.toLowerCase().includes(query)) ||
                    (t.orderCode && t.orderCode.toLowerCase().includes(query)) ||
                    (t.customer?.name && t.customer.name.toLowerCase().includes(query)) ||
                    (t.customer?.phone && t.customer.phone.includes(query))
            );
        }

        result.sort((a, b) => {
            if (sortBy === "NEWEST") {
                return dayjs(b.createdAt).diff(dayjs(a.createdAt));
            }
            if (sortBy === "OLDEST") {
                return dayjs(a.createdAt).diff(dayjs(b.createdAt));
            }
            if (sortBy === "AMOUNT_DESC") {
                return (b.amount || 0) - (a.amount || 0);
            }
            if (sortBy === "AMOUNT_ASC") {
                return (a.amount || 0) - (b.amount || 0);
            }
            return 0;
        });

        return result;
    }, [transactions, statusTab, selectedGateway, selectedType, searchQuery, sortBy]);

    // 5. Export Report Handler (JSON)
    const handleExportData = () => {
        const dataStr =
            "data:text/json;charset=utf-8," +
            encodeURIComponent(JSON.stringify(filteredTransactions, null, 2));
        const downloadAnchor = document.createElement("a");
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute(
            "download",
            `CineMeow_Transactions_Report_${dayjs().format("YYYYMMDD_HHmmss")}.json`
        );
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();

        dispatch(
            openSnackbar({
                message: `Đã xuất báo cáo ${filteredTransactions.length} giao dịch thành công!`,
                type: "success",
            })
        );
    };

    // 12. Reset All Filters
    const handleResetFilters = () => {
        setStatusTab("ALL");
        setSearchQuery("");
        setSelectedGateway("ALL");
        setSelectedType("ALL");
        setSortBy("NEWEST");
    };

    const hasActiveFilters = useMemo(() => {
        return (
            statusTab !== "ALL" ||
            Boolean(searchQuery.trim()) ||
            selectedGateway !== "ALL" ||
            selectedType !== "ALL" ||
            sortBy !== "NEWEST"
        );
    }, [statusTab, searchQuery, selectedGateway, selectedType, sortBy]);

    // 13. DataGrid Columns Definition
    const columns = useMemo(
        () => [
            {
                field: "txnCode",
                headerName: "Mã giao dịch",
                flex: 1.1,
                minWidth: 165,
                renderCell: (params) => {
                    const row = params.row;
                    return (
                        <div className="flex flex-col justify-center min-w-0">
                            <div className="flex items-center gap-1 leading-none">
                                <code className="text-xs font-bold text-[#131416] truncate">
                                    {row.txnCode}
                                </code>
                                <Tooltip title="Sao chép mã" arrow>
                                    <button
                                        type="button"
                                        onClick={(e) => handleCopyCode(row.txnCode, e)}
                                        className="text-[#787a7d] hover:text-[#1d5fbf] cursor-pointer p-0.5"
                                    >
                                        <ContentCopyOutlinedIcon sx={{ fontSize: 11 }} />
                                    </button>
                                </Tooltip>
                            </div>
                            <div className="flex items-center gap-1 mt-1 leading-none">
                                <code className="text-[10px] font-medium text-[#5d5f60] truncate">
                                    Ref: {row.gatewayRef || "N/A"}
                                </code>
                            </div>
                        </div>
                    );
                },
            },
            {
                field: "typeAndAmount",
                headerName: "Số tiền & Phân loại",
                flex: 1,
                minWidth: 145,
                align: "right",
                headerAlign: "right",
                renderCell: (params) => {
                    const row = params.row;
                    const isRefund = row.type === "REFUND";
                    const isPayment = row.type === "PAYMENT";
                    return (
                        <div className="flex flex-col items-end justify-center min-w-0 w-full">
                            <span
                                className={`text-xs font-semibold tracking-tight leading-none tabular-nums ${
                                    isRefund ? "text-[#c4242a]" : "text-[#1e7b4f]"
                                }`}
                            >
                                {isRefund ? "-" : "+"}
                                {(row.amount || 0).toLocaleString("vi-VN")} ₫
                            </span>
                            <span className="text-[10px] font-medium text-[#5d5f60] mt-1 leading-none truncate">
                                {isPayment ? "Thanh toán" : isRefund ? "Hoàn tiền" : "Nạp ví"}
                            </span>
                        </div>
                    );
                },
            },
            {
                field: "gateway",
                headerName: "Cổng thanh toán",
                flex: 0.8,
                minWidth: 120,
                renderCell: (params) => {
                    const row = params.row;
                    const gw = PAYMENT_GATEWAYS[row.gateway] || {
                        shortLabel: row.gateway,
                        badgeClass: "bg-[#f5f7fb] text-[#5d5f60] border-[#e8eaec]",
                    };
                    return (
                        <div className="flex flex-col justify-center min-w-0">
                            <span
                                className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border w-fit leading-none ${gw.badgeClass}`}
                            >
                                {gw.shortLabel}
                            </span>
                            <code className="text-[10px] text-[#5d5f60] mt-1 leading-none truncate">
                                Bank: {row.bankCode || "DIRECT"}
                            </code>
                        </div>
                    );
                },
            },
            {
                field: "customerInfo",
                headerName: "Khách hàng",
                flex: 1.3,
                minWidth: 180,
                renderCell: (params) => {
                    const row = params.row;
                    const cust = row.customer || {};
                    const initials = cust.name
                        ? cust.name
                              .split(" ")
                              .filter(Boolean)
                              .slice(-2)
                              .map((w) => w[0])
                              .join("")
                              .toUpperCase()
                        : "KH";

                    return (
                        <div className="flex items-center gap-2.5 w-full h-full min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-[#eef4fc] text-[#1d5fbf] border border-[#1d5fbf]/20 font-semibold text-xs flex items-center justify-center shrink-0 self-center">
                                {initials}
                            </div>

                            <div className="min-w-0 flex-1 flex flex-col justify-center overflow-hidden">
                                <div className="flex items-center gap-1 leading-none">
                                    <span className="text-xs font-semibold text-[#131416] truncate">
                                        {cust.name}
                                    </span>
                                    <code className="text-[10px] font-semibold text-[#5d5f60] bg-[#f5f7fb] border border-[#e8eaec] px-1 py-0.2 rounded shrink-0">
                                        {cust.membershipCode || "MEM"}
                                    </code>
                                </div>
                                <div className="text-[11px] text-[#5d5f60] truncate mt-0.5 leading-tight tabular-nums">
                                    {cust.phone}
                                </div>
                            </div>
                        </div>
                    );
                },
            },
            {
                field: "status",
                headerName: "Trạng thái",
                flex: 0.8,
                minWidth: 115,
                renderCell: (params) => (
                    <div className="flex items-center h-full">
                        <StatusChip status={params.row.status} configs={TRANSACTION_STATUS_CONFIG} />
                    </div>
                ),
            },
            {
                field: "createdAt",
                headerName: "Thời gian",
                flex: 0.7,
                minWidth: 100,
                renderCell: (params) => {
                    const row = params.row;
                    return (
                        <div className="flex flex-col justify-center min-w-0 leading-tight tabular-nums">
                            <span className="text-xs font-medium text-[#131416]">
                                {dayjs(row.createdAt).format("HH:mm")}
                            </span>
                            <span className="text-[10px] text-[#5d5f60] mt-0.5">
                                {dayjs(row.createdAt).format("DD/MM/YYYY")}
                            </span>
                        </div>
                    );
                },
            },
            {
                field: "actions",
                headerName: "Thao tác",
                width: 110,
                minWidth: 110,
                sortable: false,
                align: "right",
                headerAlign: "right",
                renderCell: (params) => {
                    const row = params.row;
                    return (
                        <div className="flex items-center justify-end gap-0.5 w-full h-full">
                            <Tooltip title="Chi tiết" arrow>
                                <IconButton
                                    size="small"
                                    onClick={() => {
                                        setSelectedTxn(row);
                                        setDetailModalOpen(true);
                                    }}
                                    sx={{
                                        p: "4px",
                                        color: "#5d5f60",
                                        borderRadius: "8px",
                                        "&:hover": {
                                            backgroundColor: "#eef4fc",
                                            color: "#1d5fbf",
                                        },
                                    }}
                                >
                                    <VisibilityOutlinedIcon sx={{ fontSize: 17 }} />
                                </IconButton>
                            </Tooltip>

                            <Tooltip title="Đối soát" arrow>
                                <IconButton
                                    size="small"
                                    onClick={() => handleRecheckGateway(row)}
                                    sx={{
                                        p: "4px",
                                        color: "#5d5f60",
                                        borderRadius: "8px",
                                        "&:hover": {
                                            backgroundColor: "#dcfae5",
                                            color: "#1e7b4f",
                                        },
                                    }}
                                >
                                    <SyncOutlinedIcon sx={{ fontSize: 17 }} />
                                </IconButton>
                            </Tooltip>

                            {row.status === "SUCCESS" && row.type === "PAYMENT" && (
                                <Tooltip title="Hoàn tiền" arrow>
                                    <IconButton
                                        size="small"
                                        onClick={() => {
                                            setTxnToRefund(row);
                                            setRefundModalOpen(true);
                                        }}
                                        sx={{
                                            p: "4px",
                                            color: "#5d5f60",
                                            borderRadius: "8px",
                                            "&:hover": {
                                                backgroundColor: "#ffedea",
                                                color: "#c4242a",
                                            },
                                        }}
                                    >
                                        <CurrencyExchangeOutlinedIcon sx={{ fontSize: 17 }} />
                                    </IconButton>
                                </Tooltip>
                            )}
                        </div>
                    );
                },
            },
        ],
        [handleCopyCode, handleRecheckGateway]
    );

    return (
        <div className="space-y-5">
            {/* 1. PAGE HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#f0f1f2]">
                <div>
                    <h2 className="text-[20px] font-bold text-[#131416] tracking-tight flex items-center gap-2">
                        <AccountBalanceWalletOutlinedIcon className="text-[#1d5fbf]" sx={{ fontSize: 22 }} />
                        <span>Quản lý giao dịch & đối soát</span>
                    </h2>
                    <p className="text-xs text-[#5d5f60] mt-0.5">
                        Tra cứu luồng tiền, đối soát cổng thanh toán VNPay/MoMo/ZaloPay và hoàn tiền theo thời gian thực
                    </p>
                </div>

                {/* Right Top Actions */}
                <div className="flex items-center gap-2 flex-wrap">
                    <Tooltip title="Tải lại dữ liệu giao dịch mới nhất" arrow>
                        <button
                            type="button"
                            onClick={handleRefresh}
                            className="h-8 px-3 rounded-lg border border-[#e8eaec] bg-white hover:bg-[#f5f7fb] text-[#131416] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                            <RefreshOutlinedIcon sx={{ fontSize: 15 }} className={isRefreshing ? "animate-spin" : ""} />
                            <span>Làm mới</span>
                        </button>
                    </Tooltip>

                    <button
                        type="button"
                        onClick={handleExportData}
                        className="h-8 px-3 rounded-lg border border-[#e8eaec] bg-white hover:bg-[#f5f7fb] text-[#131416] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <FileDownloadOutlinedIcon sx={{ fontSize: 15 }} />
                        <span>Xuất báo cáo</span>
                    </button>

                    <button
                        type="button"
                        onClick={handleSyncAllGateways}
                        className="h-8 px-3.5 rounded-lg bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <SyncOutlinedIcon sx={{ fontSize: 15 }} />
                        <span>Đối soát toàn bộ cổng</span>
                    </button>
                </div>
            </div>

            {/* 2. STATS KPI GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((item, idx) => (
                    <StatCard key={idx} {...item} />
                ))}
            </div>

            {/* 3. TOOLBAR CONTROLS */}
            <FilterToolbar>
                <FilterToolbarHeader>
                    <FilterTabs
                        tabs={TRANSACTION_QUICK_TABS}
                        activeTab={statusTab}
                        onChange={setStatusTab}
                    />

                    <div className="flex items-center gap-2.5 shrink-0 self-end md:self-auto">
                        <ResetFilterButton
                            hasActiveFilters={hasActiveFilters}
                            onClick={handleResetFilters}
                        />
                        <ResultCountBadge count={filteredTransactions.length} unit="giao dịch" />
                    </div>
                </FilterToolbarHeader>

                <FilterToolbarControls>
                    <SearchInput
                        value={searchQuery}
                        onChange={setSearchQuery}
                        placeholder="Tìm theo mã GD, mã tham chiếu, mã đơn, khách hàng..."
                    />

                    <FilterSelect
                        icon={<AccountBalanceWalletOutlinedIcon sx={{ fontSize: 16 }} />}
                        value={selectedGateway}
                        onChange={setSelectedGateway}
                        ariaLabel="Cổng thanh toán"
                        options={Object.values(PAYMENT_GATEWAYS)}
                        className="relative w-full md:w-56 shrink-0"
                    />

                    <FilterSelect
                        icon={<CurrencyExchangeOutlinedIcon sx={{ fontSize: 16 }} />}
                        value={selectedType}
                        onChange={setSelectedType}
                        ariaLabel="Phân loại giao dịch"
                        options={Object.values(TRANSACTION_TYPES)}
                        className="relative w-full md:w-48 shrink-0"
                    />

                    <FilterSelect
                        icon={<FilterListOutlinedIcon sx={{ fontSize: 16 }} />}
                        value={sortBy}
                        onChange={setSortBy}
                        ariaLabel="Sắp xếp giao dịch"
                        options={TRANSACTION_SORT_OPTIONS}
                        className="relative w-full md:w-48 shrink-0"
                    />
                </FilterToolbarControls>
            </FilterToolbar>

            {/* 4. DATAGRID TABLE */}
            <div className="rounded-xl bg-white border border-[#e8eaec] overflow-hidden">
                <DataGrid
                    rows={filteredTransactions}
                    columns={columns}
                    autoHeight
                    pageSizeOptions={[10, 25, 50]}
                    initialState={{
                        pagination: { paginationModel: { pageSize: 10 } },
                    }}
                    rowHeight={80}
                    disableRowSelectionOnClick
                    sx={{
                        border: "none",
                        "& .MuiDataGrid-columnHeaders": {
                            backgroundColor: "#f9fbfc",
                            borderBottom: "1px solid #e8eaec",
                            fontSize: "12px",
                            fontWeight: 600,
                            color: "#5d5f60",
                        },
                        "& .MuiDataGrid-row": {
                            borderBottom: "1px solid #f0f1f2",
                            "&:hover": {
                                backgroundColor: "#f9fbfc",
                            },
                        },
                        "& .MuiDataGrid-cell": {
                            display: "flex",
                            alignItems: "center",
                            lineHeight: "normal !important",
                            py: 0,
                            borderBottom: "1px solid #f0f1f2",
                        },
                        "& .MuiDataGrid-footerContainer": {
                            borderTop: "1px solid #e8eaec",
                            backgroundColor: "#ffffff",
                        },
                    }}
                />
            </div>

            {/* 5. MODALS */}
            <TransactionDetailModal
                open={detailModalOpen}
                onClose={() => {
                    setDetailModalOpen(false);
                    setSelectedTxn(null);
                }}
                transaction={selectedTxn}
                onRecheckGateway={handleRecheckGateway}
                onOpenRefund={(txn) => {
                    setTxnToRefund(txn);
                    setRefundModalOpen(true);
                }}
            />

            <RefundTransactionModal
                open={refundModalOpen}
                onClose={() => {
                    setRefundModalOpen(false);
                    setTxnToRefund(null);
                }}
                transaction={txnToRefund}
                onConfirmRefund={handleConfirmRefund}
            />
        </div>
    );
}
