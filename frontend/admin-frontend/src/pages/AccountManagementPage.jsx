import React, { useState, useMemo, useEffect, useCallback } from "react";
import { Dialog, Tooltip } from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import { useDispatch } from "react-redux";
import dayjs from "dayjs";

// Redux
import { openSnackbar } from "../redux/slices/snackbarSlice.js";

// Constants & Mock
import {
    ACCOUNT_STORAGE_KEY,
    CUSTOMER_STORAGE_KEY,
    ADMIN_ROLES,
    ACCOUNT_STATUS_CONFIG,
    MEMBERSHIP_TIERS,
} from "../constants/accountConstants.js";
import { MOCK_ADMIN_ACCOUNTS, MOCK_CUSTOMER_ACCOUNTS } from "../mock/mockAccounts.js";

// Components
import {
    FilterToolbar,
    FilterToolbarHeader,
    FilterToolbarControls,
    FilterTabs,
    ResetFilterButton,
    ResultCountBadge,
    SearchInput,
    FilterSelect,
} from "../components/common/FilterToolbar";
import StatCard from "../components/OverviewStats/StatCard.jsx";
import StatusChip from "../components/StatusChip.jsx";
import AdminAccountModal from "../components/AccountManagement/AdminAccountModal.jsx";
import ResetPasswordModal from "../components/AccountManagement/ResetPasswordModal.jsx";
import AccountDetailModal from "../components/AccountManagement/AccountDetailModal.jsx";
import CustomerDetailModal from "../components/AccountManagement/CustomerDetailModal.jsx";

// Icons
import ManageAccountsOutlinedIcon from "@mui/icons-material/ManageAccountsOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import SupervisorAccountOutlinedIcon from "@mui/icons-material/SupervisorAccountOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import FilterListOutlinedIcon from "@mui/icons-material/FilterListOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import LockResetOutlinedIcon from "@mui/icons-material/LockResetOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import CheckOutlinedIcon from "@mui/icons-material/CheckOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import StarsOutlinedIcon from "@mui/icons-material/StarsOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";

export default function AccountManagementPage() {
    const dispatch = useDispatch();

    // 0. Primary Account Type Switcher ("ADMIN" vs "CUSTOMER")
    const [accountTypeTab, setAccountTypeTab] = useState("ADMIN");

    // 1. Admin Accounts State with LocalStorage Persistence
    const [accounts, setAccounts] = useState(() => {
        try {
            const saved = localStorage.getItem(ACCOUNT_STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch (e) {
            console.error("Failed to load accounts from storage:", e);
        }
        return MOCK_ADMIN_ACCOUNTS;
    });

    useEffect(() => {
        try {
            localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(accounts));
        } catch (e) {
            console.error("Failed to persist accounts:", e);
        }
    }, [accounts]);

    // 2. Customer Accounts State with LocalStorage Persistence
    const [customers, setCustomers] = useState(() => {
        try {
            const saved = localStorage.getItem(CUSTOMER_STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch (e) {
            console.error("Failed to load customers from storage:", e);
        }
        return MOCK_CUSTOMER_ACCOUNTS;
    });

    useEffect(() => {
        try {
            localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(customers));
        } catch (e) {
            console.error("Failed to persist customers:", e);
        }
    }, [customers]);

    // 3. Admin Modals state
    const [modalOpen, setModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState("add");
    const [selectedAccount, setSelectedAccount] = useState(null);

    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [resetPwModalOpen, setResetPwModalOpen] = useState(false);

    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [accountToDelete, setAccountToDelete] = useState(null);

    // 4. Customer Modals state
    const [customerDetailOpen, setCustomerDetailOpen] = useState(false);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [customerDeleteDialogOpen, setCustomerDeleteDialogOpen] = useState(false);
    const [customerToDelete, setCustomerToDelete] = useState(null);

    // 5. Admin Search & Filter states
    const [searchQuery, setSearchQuery] = useState("");
    const [roleFilter, setRoleFilter] = useState("ALL");
    const [statusTab, setStatusTab] = useState("ALL");
    const [sortBy, setSortBy] = useState("DEFAULT");

    // 6. Customer Search & Filter states
    const [custSearchQuery, setCustSearchQuery] = useState("");
    const [custTierFilter, setCustTierFilter] = useState("ALL");
    const [custStatusTab, setCustStatusTab] = useState("ALL");
    const [custSortBy, setCustSortBy] = useState("DEFAULT");
    const [isRefreshing, setIsRefreshing] = useState(false);

    const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
    const [custPaginationModel, setCustPaginationModel] = useState({ page: 0, pageSize: 10 });

    // 7. Admin Statistics Calculation
    const totalAccounts = accounts.length;
    const activeCount = useMemo(() => accounts.filter((a) => a.status === "ACTIVE").length, [accounts]);
    const branchManagerCount = useMemo(() => accounts.filter((a) => a.role === "CINEMA_MANAGER").length, [accounts]);

    const adminStats = useMemo(
        () => [
            {
                title: "Tổng quản trị viên",
                value: `${totalAccounts} Tài khoản`,
                subtitle: "Nhân sự vận hành hệ thống",
                icon: <SupervisorAccountOutlinedIcon fontSize="medium" />,
                bigIcon: <SupervisorAccountOutlinedIcon fontSize="inherit" />,
                bgColor: "#1976d2",
            },
            {
                title: "Đang hoạt động",
                value: `${activeCount} Đang mở`,
                subtitle: "Sẵn sàng truy cập ca trực",
                icon: <CheckCircleOutlineOutlinedIcon fontSize="medium" />,
                bigIcon: <CheckCircleOutlineOutlinedIcon fontSize="inherit" />,
                bgColor: "#2e7d32",
            },
            {
                title: "Quản lý cụm rạp",
                value: `${branchManagerCount} Chi nhánh`,
                subtitle: "Giám đốc điều phối cụm rạp",
                icon: <StorefrontOutlinedIcon fontSize="medium" />,
                bigIcon: <StorefrontOutlinedIcon fontSize="inherit" />,
                bgColor: "#0284c7",
            },
            {
                title: "Phân quyền vai trò",
                value: "5 Nhóm quyền",
                subtitle: "Super Admin, Manager, Staff...",
                icon: <AdminPanelSettingsOutlinedIcon fontSize="medium" />,
                bigIcon: <AdminPanelSettingsOutlinedIcon fontSize="inherit" />,
                bgColor: "#f57c00",
            },
        ],
        [totalAccounts, activeCount, branchManagerCount]
    );

    // 8. Customer Statistics Calculation
    const totalCustomers = customers.length;
    const activeCustomersCount = useMemo(() => customers.filter((c) => c.status === "ACTIVE").length, [customers]);
    const vipCustomersCount = useMemo(
        () => customers.filter((c) => c.membershipTier === "GOLD" || c.membershipTier === "PLATINUM").length,
        [customers]
    );
    const totalCinePoints = useMemo(
        () => customers.reduce((acc, c) => acc + (Number(c.points) || 0), 0),
        [customers]
    );

    const customerStats = useMemo(
        () => [
            {
                title: "Tổng khách hàng",
                value: `${totalCustomers} Thành viên`,
                subtitle: "Người dùng đăng ký xem phim",
                icon: <PeopleAltOutlinedIcon fontSize="medium" />,
                bigIcon: <PeopleAltOutlinedIcon fontSize="inherit" />,
                bgColor: "#1976d2",
            },
            {
                title: "Đang hoạt động",
                value: `${activeCustomersCount} Tài khoản`,
                subtitle: "Tài khoản mở đặt vé",
                icon: <CheckCircleOutlineOutlinedIcon fontSize="medium" />,
                bigIcon: <CheckCircleOutlineOutlinedIcon fontSize="inherit" />,
                bgColor: "#2e7d32",
            },
            {
                title: "Hội viên Gold & VIP",
                value: `${vipCustomersCount} Hội viên`,
                subtitle: "Khách hàng hạng cao cấp",
                icon: <WorkspacePremiumOutlinedIcon fontSize="medium" />,
                bigIcon: <WorkspacePremiumOutlinedIcon fontSize="inherit" />,
                bgColor: "#f57c00",
            },
            {
                title: "Tổng điểm CinePoints",
                value: `${totalCinePoints.toLocaleString("vi-VN")} pts`,
                subtitle: "Điểm thưởng tích lũy toàn hệ thống",
                icon: <StarsOutlinedIcon fontSize="medium" />,
                bigIcon: <StarsOutlinedIcon fontSize="inherit" />,
                bgColor: "#0284c7",
            },
        ],
        [totalCustomers, activeCustomersCount, vipCustomersCount, totalCinePoints]
    );

    // 9. Admin Filter & Sort Logic
    const filteredAccounts = useMemo(() => {
        let list = accounts.filter((item) => {
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                const matchName = item.fullName?.toLowerCase().includes(q);
                const matchUsername = item.username?.toLowerCase().includes(q);
                const matchEmail = item.email?.toLowerCase().includes(q);
                const matchPhone = item.phoneNumber?.toLowerCase().includes(q);
                if (!matchName && !matchUsername && !matchEmail && !matchPhone) return false;
            }

            if (statusTab === "ACTIVE" && item.status !== "ACTIVE") return false;
            if (statusTab === "INACTIVE" && item.status !== "INACTIVE") return false;
            if (statusTab === "SUPER_ADMIN" && item.role !== "SUPER_ADMIN") return false;
            if (statusTab === "CINEMA_MANAGER" && item.role !== "CINEMA_MANAGER") return false;

            if (roleFilter !== "ALL" && item.role !== roleFilter) return false;

            return true;
        });

        if (sortBy === "NAME_ASC") {
            list = [...list].sort((a, b) => (a.fullName || "").localeCompare(b.fullName || ""));
        } else if (sortBy === "NAME_DESC") {
            list = [...list].sort((a, b) => (b.fullName || "").localeCompare(a.fullName || ""));
        } else if (sortBy === "LOGIN_RECENT") {
            list = [...list].sort((a, b) => new Date(b.lastLogin || 0) - new Date(a.lastLogin || 0));
        } else if (sortBy === "CREATED_NEWEST") {
            list = [...list].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        }

        return list;
    }, [accounts, searchQuery, statusTab, roleFilter, sortBy]);

    // 10. Customer Filter & Sort Logic
    const filteredCustomers = useMemo(() => {
        let list = customers.filter((item) => {
            if (custSearchQuery.trim()) {
                const q = custSearchQuery.toLowerCase().trim();
                const matchName = item.fullName?.toLowerCase().includes(q);
                const matchUsername = item.username?.toLowerCase().includes(q);
                const matchEmail = item.email?.toLowerCase().includes(q);
                const matchPhone = item.phoneNumber?.toLowerCase().includes(q);
                if (!matchName && !matchUsername && !matchEmail && !matchPhone) return false;
            }

            if (custStatusTab === "ACTIVE" && item.status !== "ACTIVE") return false;
            if (custStatusTab === "INACTIVE" && item.status !== "INACTIVE") return false;
            if (custStatusTab === "SUSPENDED" && item.status !== "SUSPENDED") return false;

            if (custTierFilter !== "ALL" && item.membershipTier !== custTierFilter) return false;

            return true;
        });

        if (custSortBy === "NAME_ASC") {
            list = [...list].sort((a, b) => (a.fullName || "").localeCompare(b.fullName || ""));
        } else if (custSortBy === "NAME_DESC") {
            list = [...list].sort((a, b) => (b.fullName || "").localeCompare(a.fullName || ""));
        } else if (custSortBy === "POINTS_DESC") {
            list = [...list].sort((a, b) => (Number(b.points) || 0) - (Number(a.points) || 0));
        } else if (custSortBy === "SPENT_DESC") {
            list = [...list].sort((a, b) => (Number(b.totalSpent) || 0) - (Number(a.totalSpent) || 0));
        } else if (custSortBy === "LOGIN_RECENT") {
            list = [...list].sort((a, b) => new Date(b.lastLogin || 0) - new Date(a.lastLogin || 0));
        }

        return list;
    }, [customers, custSearchQuery, custStatusTab, custTierFilter, custSortBy]);

    const isAdminFiltered =
        searchQuery.trim() !== "" || statusTab !== "ALL" || roleFilter !== "ALL" || sortBy !== "DEFAULT";
    const isCustFiltered =
        custSearchQuery.trim() !== "" ||
        custStatusTab !== "ALL" ||
        custTierFilter !== "ALL" ||
        custSortBy !== "DEFAULT";

    const handleResetAdminFilters = () => {
        setSearchQuery("");
        setStatusTab("ALL");
        setRoleFilter("ALL");
        setSortBy("DEFAULT");
    };

    const handleResetCustFilters = () => {
        setCustSearchQuery("");
        setCustStatusTab("ALL");
        setCustTierFilter("ALL");
        setCustSortBy("DEFAULT");
    };

    // 11. Admin CRUD Handlers
    const handleRefresh = () => {
        setIsRefreshing(true);
        setAccounts(MOCK_ADMIN_ACCOUNTS);
        setCustomers(MOCK_CUSTOMER_ACCOUNTS);
        localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(MOCK_ADMIN_ACCOUNTS));
        localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(MOCK_CUSTOMER_ACCOUNTS));
        dispatch(
            openSnackbar({
                message: "Đã làm mới và đồng bộ danh sách tài khoản thành công!",
                type: "success",
            })
        );
        setTimeout(() => setIsRefreshing(false), 600);
    };

    const handleAddAccount = () => {
        setModalMode("add");
        setSelectedAccount(null);
        setModalOpen(true);
    };

    const handleEditAccount = (acc) => {
        setModalMode("edit");
        setSelectedAccount(acc);
        setModalOpen(true);
    };

    const handleViewDetail = (acc) => {
        setSelectedAccount(acc);
        setDetailModalOpen(true);
    };

    const handleOpenResetPassword = (acc) => {
        setSelectedAccount(acc);
        setResetPwModalOpen(true);
    };

    const handleToggleStatus = useCallback(
        (acc) => {
            const nextStatus = acc.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
            setAccounts((prev) =>
                prev.map((item) => (item.id === acc.id ? { ...item, status: nextStatus } : item))
            );
            dispatch(
                openSnackbar({
                    message: `Đã ${nextStatus === "ACTIVE" ? "kích hoạt" : "tạm khóa"} tài khoản quản trị @${acc.username}`,
                    type: nextStatus === "ACTIVE" ? "success" : "warning",
                })
            );
        },
        [dispatch]
    );

    const handleSaveAccount = (savedData) => {
        if (modalMode === "add") {
            setAccounts((prev) => [savedData, ...prev]);
            dispatch(
                openSnackbar({
                    message: `Tạo tài khoản quản trị @${savedData.username} thành công!`,
                    type: "success",
                })
            );
        } else {
            setAccounts((prev) =>
                prev.map((item) => (item.id === savedData.id ? savedData : item))
            );
            dispatch(
                openSnackbar({
                    message: `Cập nhật thông tin quản trị viên @${savedData.username} thành công!`,
                    type: "success",
                })
            );
        }
    };

    const handleConfirmResetPassword = (acc, newPassword) => {
        dispatch(
            openSnackbar({
                message: `Đã cấp lại mật khẩu cho @${acc.username}! Mật khẩu mới: ${newPassword}`,
                type: "success",
            })
        );
    };

    const handleDeleteAccount = (acc) => {
        setAccountToDelete(acc);
        setDeleteDialogOpen(true);
    };

    const handleConfirmDelete = () => {
        if (!accountToDelete) return;
        setAccounts((prev) => prev.filter((a) => a.id !== accountToDelete.id));
        dispatch(
            openSnackbar({
                message: `Đã xóa tài khoản @${accountToDelete.username} khỏi hệ thống!`,
                type: "success",
            })
        );
        setDeleteDialogOpen(false);
        setAccountToDelete(null);
    };

    // 12. Customer Action Handlers
    const handleViewCustomerDetail = (cust) => {
        setSelectedCustomer(cust);
        setCustomerDetailOpen(true);
    };

    const handleToggleCustomerStatus = useCallback(
        (cust) => {
            const nextStatus = cust.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
            setCustomers((prev) =>
                prev.map((item) => (item.id === cust.id ? { ...item, status: nextStatus } : item))
            );
            dispatch(
                openSnackbar({
                    message: `Đã ${nextStatus === "ACTIVE" ? "mở khóa" : "đình chỉ/khóa"} tài khoản khách hàng @${cust.username}`,
                    type: nextStatus === "ACTIVE" ? "success" : "warning",
                })
            );
        },
        [dispatch]
    );

    const handleDeleteCustomer = (cust) => {
        setCustomerToDelete(cust);
        setCustomerDeleteDialogOpen(true);
    };

    const handleConfirmDeleteCustomer = () => {
        if (!customerToDelete) return;
        setCustomers((prev) => prev.filter((c) => c.id !== customerToDelete.id));
        dispatch(
            openSnackbar({
                message: `Đã xóa tài khoản khách hàng @${customerToDelete.username}!`,
                type: "success",
            })
        );
        setCustomerDeleteDialogOpen(false);
        setCustomerToDelete(null);
    };

    // 13. DataGrid Columns Definition: ADMIN ACCOUNTS
    const adminColumns = useMemo(
        () => [
            {
                field: "fullName",
                headerName: "Quản trị viên",
                minWidth: 260,
                flex: 1.4,
                renderCell: (params) => {
                    const acc = params.row;
                    const statusConfig = ACCOUNT_STATUS_CONFIG[acc.status] || ACCOUNT_STATUS_CONFIG.ACTIVE;
                    const initials = acc.fullName
                        ? acc.fullName
                              .split(" ")
                              .filter(Boolean)
                              .slice(-2)
                              .map((w) => w[0])
                              .join("")
                              .toUpperCase()
                        : "AD";

                    return (
                        <div className="flex items-center gap-3 w-full h-full min-w-0">
                            <div className="relative w-9 h-9 rounded-lg bg-[#eef4fc] text-[#1d5fbf] border border-[#1d5fbf]/20 font-semibold text-xs flex items-center justify-center shrink-0 self-center">
                                {initials}
                                <span
                                    className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white"
                                    style={{ backgroundColor: statusConfig.dotColor }}
                                />
                            </div>

                            <div className="min-w-0 flex-1 flex flex-col justify-center overflow-hidden">
                                <div className="flex items-center gap-1.5 leading-none">
                                    <span className="text-xs font-semibold text-[#131416] truncate">
                                        {acc.fullName}
                                    </span>
                                    <code className="text-[11px] text-[#5d5f60] bg-[#f4f6f8] border border-[#e8eaec] px-1.5 py-0.5 rounded shrink-0">
                                        {acc.id}
                                    </code>
                                </div>
                                <div className="text-[11px] text-[#5d5f60] truncate mt-1 leading-tight">
                                    @{acc.username} • {acc.email}
                                </div>
                            </div>
                        </div>
                    );
                },
            },
            {
                field: "role",
                headerName: "Vai trò quản trị",
                minWidth: 200,
                flex: 1.1,
                renderCell: (params) => {
                    const roleInfo = ADMIN_ROLES[params.value] || ADMIN_ROLES.CINEMA_MANAGER;
                    return (
                        <div className="flex items-center justify-start w-full h-full">
                            <span
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border self-center shrink-0"
                                style={{
                                    backgroundColor: roleInfo.bgColor,
                                    color: roleInfo.color,
                                    borderColor: roleInfo.borderColor,
                                    height: "fit-content",
                                    maxHeight: "26px",
                                    lineHeight: "1.2",
                                    boxSizing: "border-box",
                                }}
                            >
                                <AdminPanelSettingsOutlinedIcon sx={{ fontSize: 14 }} />
                                <span>{roleInfo.shortLabel}</span>
                            </span>
                        </div>
                    );
                },
            },
            {
                field: "assignedCinema",
                headerName: "Cụm rạp phụ trách",
                minWidth: 220,
                flex: 1.2,
                renderCell: (params) => (
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#131416] h-full">
                        <StorefrontOutlinedIcon sx={{ fontSize: 15 }} className="text-[#5d5f60] shrink-0" />
                        <span className="truncate">{params.value || "Toàn quốc"}</span>
                    </div>
                ),
            },
            {
                field: "status",
                headerName: "Trạng thái",
                minWidth: 150,
                align: "center",
                headerAlign: "center",
                renderCell: (params) => (
                    <div className="flex items-center justify-center h-full">
                        <StatusChip status={params.value} configs={ACCOUNT_STATUS_CONFIG} />
                    </div>
                ),
            },
            {
                field: "lastLogin",
                headerName: "Lần đăng nhập cuối",
                minWidth: 170,
                renderCell: (params) => (
                    <div className="flex items-center gap-1.5 text-xs text-[#5d5f60] tabular-nums h-full">
                        <AccessTimeOutlinedIcon sx={{ fontSize: 14 }} className="text-[#5d5f60] shrink-0" />
                        <span>{dayjs(params.value).format("HH:mm - DD/MM/YYYY")}</span>
                    </div>
                ),
            },
            {
                field: "actions",
                headerName: "Thao tác",
                minWidth: 180,
                sortable: false,
                align: "right",
                headerAlign: "right",
                renderCell: (params) => {
                    const acc = params.row;
                    const isActive = acc.status === "ACTIVE";

                    return (
                        <div className="flex items-center justify-end gap-1 h-full w-full">
                            <Tooltip title="Xem hồ sơ chi tiết" arrow>
                                <button
                                    type="button"
                                    onClick={() => handleViewDetail(acc)}
                                    className="p-1.5 text-[#5d5f60] hover:text-[#131416] hover:bg-[#f4f6f8] rounded-md transition-colors cursor-pointer"
                                >
                                    <VisibilityOutlinedIcon sx={{ fontSize: 17 }} />
                                </button>
                            </Tooltip>

                            <Tooltip title="Chỉnh sửa thông tin" arrow>
                                <button
                                    type="button"
                                    onClick={() => handleEditAccount(acc)}
                                    className="p-1.5 text-[#5d5f60] hover:text-[#1d5fbf] hover:bg-[#eef4fc] rounded-md transition-colors cursor-pointer"
                                >
                                    <EditOutlinedIcon sx={{ fontSize: 17 }} />
                                </button>
                            </Tooltip>

                            <Tooltip title="Cấp lại mật khẩu an toàn" arrow>
                                <button
                                    type="button"
                                    onClick={() => handleOpenResetPassword(acc)}
                                    className="p-1.5 text-[#5d5f60] hover:text-[#1d5fbf] hover:bg-[#eef4fc] rounded-md transition-colors cursor-pointer"
                                >
                                    <LockResetOutlinedIcon sx={{ fontSize: 17 }} />
                                </button>
                            </Tooltip>

                            <Tooltip title={isActive ? "Tạm ngưng tài khoản" : "Kích hoạt tài khoản"} arrow>
                                <button
                                    type="button"
                                    onClick={() => handleToggleStatus(acc)}
                                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                                        isActive
                                            ? "text-[#5d5f60] hover:text-[#92400e] hover:bg-[#fffbeb]"
                                            : "text-[#5d5f60] hover:text-[#1e7b4f] hover:bg-[#dcfae5]"
                                    }`}
                                >
                                    {isActive ? (
                                        <BlockOutlinedIcon sx={{ fontSize: 17 }} />
                                    ) : (
                                        <CheckOutlinedIcon sx={{ fontSize: 17 }} />
                                    )}
                                </button>
                            </Tooltip>

                            <Tooltip
                                title={
                                    acc.role === "SUPER_ADMIN"
                                        ? "Không thể xóa Super Admin"
                                        : "Xóa tài khoản"
                                }
                                arrow
                            >
                                <span>
                                    <button
                                        type="button"
                                        disabled={acc.role === "SUPER_ADMIN"}
                                        onClick={() => handleDeleteAccount(acc)}
                                        className={`p-1.5 rounded-md transition-colors ${
                                            acc.role === "SUPER_ADMIN"
                                                ? "text-[#cdced1] cursor-not-allowed"
                                                : "text-[#5d5f60] hover:text-[#c4242a] hover:bg-[#ffedea] cursor-pointer"
                                        }`}
                                    >
                                        <DeleteOutlineOutlinedIcon sx={{ fontSize: 17 }} />
                                    </button>
                                </span>
                            </Tooltip>
                        </div>
                    );
                },
            },
        ],
        [handleToggleStatus]
    );

    // 14. DataGrid Columns Definition: CUSTOMER ACCOUNTS
    const customerColumns = useMemo(
        () => [
            {
                field: "fullName",
                headerName: "Khách hàng thành viên",
                minWidth: 250,
                flex: 1.4,
                renderCell: (params) => {
                    const cust = params.row;
                    const statusConfig = ACCOUNT_STATUS_CONFIG[cust.status] || ACCOUNT_STATUS_CONFIG.ACTIVE;
                    const initials = cust.fullName
                        ? cust.fullName
                              .split(" ")
                              .filter(Boolean)
                              .slice(-2)
                              .map((w) => w[0])
                              .join("")
                              .toUpperCase()
                        : "KH";

                    return (
                        <div className="flex items-center gap-3 w-full h-full min-w-0">
                            <div className="relative w-9 h-9 rounded-lg bg-[#eef4fc] text-[#1d5fbf] border border-[#1d5fbf]/20 font-semibold text-xs flex items-center justify-center shrink-0 self-center">
                                {initials}
                                <span
                                    className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white"
                                    style={{ backgroundColor: statusConfig.dotColor }}
                                />
                            </div>

                            <div className="min-w-0 flex-1 flex flex-col justify-center overflow-hidden">
                                <div className="flex items-center gap-1.5 leading-none">
                                    <span className="text-xs font-semibold text-[#131416] truncate">
                                        {cust.fullName}
                                    </span>
                                    <code className="text-[11px] font-medium text-[#5d5f60] bg-[#f4f6f8] border border-[#e8eaec] px-1.5 py-0.5 rounded shrink-0">
                                        {cust.id}
                                    </code>
                                </div>
                                <div className="text-[11px] text-[#5d5f60] truncate mt-1 leading-tight tabular-nums">
                                    {cust.phoneNumber} • {cust.email}
                                </div>
                            </div>
                        </div>
                    );
                },
            },
            {
                field: "membershipTier",
                headerName: "Hạng thành viên",
                minWidth: 150,
                flex: 0.9,
                renderCell: (params) => {
                    const tier = MEMBERSHIP_TIERS[params.value] || MEMBERSHIP_TIERS.STANDARD;
                    return (
                        <div className="flex items-center justify-start w-full h-full">
                            <span
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border self-center shrink-0"
                                style={{
                                    backgroundColor: tier.bgColor,
                                    color: tier.color,
                                    borderColor: tier.borderColor,
                                    height: "fit-content",
                                    maxHeight: "26px",
                                    lineHeight: "1.2",
                                    boxSizing: "border-box",
                                }}
                            >
                                <WorkspacePremiumOutlinedIcon sx={{ fontSize: 14 }} />
                                <span>{tier.label}</span>
                            </span>
                        </div>
                    );
                },
            },
            {
                field: "points",
                headerName: "Điểm CinePoints",
                minWidth: 135,
                align: "right",
                headerAlign: "right",
                renderCell: (params) => (
                    <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-[#1d5fbf] h-full w-full tabular-nums">
                        <StarsOutlinedIcon sx={{ fontSize: 15 }} className="text-[#1d5fbf] shrink-0" />
                        <span>{Number(params.value || 0).toLocaleString("vi-VN")} pts</span>
                    </div>
                ),
            },
            {
                field: "totalSpent",
                headerName: "Tổng chi tiêu",
                minWidth: 145,
                align: "right",
                headerAlign: "right",
                renderCell: (params) => (
                    <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-[#1e7b4f] h-full w-full tabular-nums">
                        <PaymentsOutlinedIcon sx={{ fontSize: 15 }} className="text-[#1e7b4f] shrink-0" />
                        <span>{Number(params.value || 0).toLocaleString("vi-VN")} ₫</span>
                    </div>
                ),
            },
            {
                field: "totalBookings",
                headerName: "Vé đã mua",
                minWidth: 110,
                align: "right",
                headerAlign: "right",
                renderCell: (params) => (
                    <div className="flex items-center justify-end gap-1 text-xs font-medium text-[#131416] h-full w-full tabular-nums">
                        <ConfirmationNumberOutlinedIcon sx={{ fontSize: 14 }} className="text-[#5d5f60] shrink-0" />
                        <span>{params.value || 0} vé</span>
                    </div>
                ),
            },
            {
                field: "status",
                headerName: "Trạng thái",
                minWidth: 130,
                align: "center",
                headerAlign: "center",
                renderCell: (params) => (
                    <div className="flex items-center justify-center h-full">
                        <StatusChip status={params.value} configs={ACCOUNT_STATUS_CONFIG} />
                    </div>
                ),
            },
            {
                field: "actions",
                headerName: "Thao tác",
                minWidth: 130,
                sortable: false,
                align: "right",
                headerAlign: "right",
                renderCell: (params) => {
                    const cust = params.row;
                    const isActive = cust.status === "ACTIVE";

                    return (
                        <div className="flex items-center justify-end gap-1 h-full w-full">
                            <Tooltip title="Xem chi tiết khách hàng" arrow>
                                <button
                                    type="button"
                                    onClick={() => handleViewCustomerDetail(cust)}
                                    className="p-1.5 text-[#5d5f60] hover:text-[#131416] hover:bg-[#f4f6f8] rounded-md transition-colors cursor-pointer"
                                >
                                    <VisibilityOutlinedIcon sx={{ fontSize: 17 }} />
                                </button>
                            </Tooltip>

                            <Tooltip title={isActive ? "Đình chỉ / Khóa tài khoản" : "Mở khóa tài khoản"} arrow>
                                <button
                                    type="button"
                                    onClick={() => handleToggleCustomerStatus(cust)}
                                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                                        isActive
                                            ? "text-[#5d5f60] hover:text-[#c4242a] hover:bg-[#ffedea]"
                                            : "text-[#5d5f60] hover:text-[#1e7b4f] hover:bg-[#dcfae5]"
                                    }`}
                                >
                                    {isActive ? (
                                        <BlockOutlinedIcon sx={{ fontSize: 17 }} />
                                    ) : (
                                        <CheckOutlinedIcon sx={{ fontSize: 17 }} />
                                    )}
                                </button>
                            </Tooltip>

                            <Tooltip title="Xóa tài khoản khách hàng" arrow>
                                <button
                                    type="button"
                                    onClick={() => handleDeleteCustomer(cust)}
                                    className="p-1.5 text-[#5d5f60] hover:text-[#c4242a] hover:bg-[#ffedea] rounded-md transition-colors cursor-pointer"
                                >
                                    <DeleteOutlineOutlinedIcon sx={{ fontSize: 17 }} />
                                </button>
                            </Tooltip>
                        </div>
                    );
                },
            },
        ],
        [handleToggleCustomerStatus]
    );

    return (
        <div className="space-y-5">
            {/* 1. PAGE HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#f0f1f2]">
                <div>
                    <h2 className="text-[20px] font-bold text-[#131416] tracking-tight flex items-center gap-2">
                        <ManageAccountsOutlinedIcon className="text-[#1d5fbf]" sx={{ fontSize: 22 }} />
                        <span>Quản lý tài khoản toàn hệ thống</span>
                    </h2>
                    <p className="text-xs text-[#5d5f60] mt-0.5">
                        Quản lý tập trung cả nhân sự quản trị hệ thống và khách hàng đăng ký thành viên CineMeow
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={handleRefresh}
                        className="h-8 px-3 rounded-lg border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <RefreshOutlinedIcon sx={{ fontSize: 15 }} className={isRefreshing ? "animate-spin" : ""} />
                        <span>Làm mới</span>
                    </button>

                    {accountTypeTab === "ADMIN" && (
                        <button
                            type="button"
                            onClick={handleAddAccount}
                            className="h-8 px-3.5 rounded-lg bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                            <AddOutlinedIcon sx={{ fontSize: 16 }} />
                            <span>Thêm quản trị viên</span>
                        </button>
                    )}
                </div>
            </div>

            {/* 2. PRIMARY TAB SEGMENT SWITCHER: ADMIN vs CUSTOMER */}
            <div className="flex items-center justify-between border-b border-[#e8eaec] pb-3">
                <div className="inline-flex p-1 rounded-lg bg-[#f4f6f8] border border-[#e8eaec]">
                    <button
                        type="button"
                        onClick={() => setAccountTypeTab("ADMIN")}
                        className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                            accountTypeTab === "ADMIN"
                                ? "bg-white text-[#1d5fbf] border border-[#e8eaec]"
                                : "text-[#5d5f60] hover:text-[#131416] border border-transparent"
                        }`}
                    >
                        <SupervisorAccountOutlinedIcon sx={{ fontSize: 17 }} />
                        <span>Tài khoản quản trị &amp; Nhân sự</span>
                        <span
                            className={`px-1.5 py-0.2 rounded text-[11px] font-semibold tabular-nums ${
                                accountTypeTab === "ADMIN"
                                    ? "bg-[#eef4fc] text-[#1d5fbf]"
                                    : "bg-[#e8eaec] text-[#5d5f60]"
                            }`}
                        >
                            {accounts.length}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setAccountTypeTab("CUSTOMER")}
                        className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                            accountTypeTab === "CUSTOMER"
                                ? "bg-white text-[#1d5fbf] border border-[#e8eaec]"
                                : "text-[#5d5f60] hover:text-[#131416] border border-transparent"
                        }`}
                    >
                        <PeopleAltOutlinedIcon sx={{ fontSize: 17 }} />
                        <span>Khách hàng thành viên</span>
                        <span
                            className={`px-1.5 py-0.2 rounded text-[11px] font-semibold tabular-nums ${
                                accountTypeTab === "CUSTOMER"
                                    ? "bg-[#eef4fc] text-[#1d5fbf]"
                                    : "bg-[#e8eaec] text-[#5d5f60]"
                            }`}
                        >
                            {customers.length}
                        </span>
                    </button>
                </div>

                <div className="text-xs text-[#5d5f60] hidden sm:block">
                    {accountTypeTab === "ADMIN"
                        ? "Đang xem: Nhân sự phân quyền vận hành hệ thống"
                        : "Đang xem: Người dùng đăng ký & tích điểm CinePoints"}
                </div>
            </div>

            {/* 3. OVERVIEW STATS CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {(accountTypeTab === "ADMIN" ? adminStats : customerStats).map((stat, idx) => (
                    <StatCard
                        key={idx}
                        title={stat.title}
                        value={stat.value}
                        subtitle={stat.subtitle}
                        icon={stat.icon}
                        bigIcon={stat.bigIcon}
                        bgColor={stat.bgColor}
                    />
                ))}
            </div>

            {/* 4. FILTER TOOLBAR */}
            {accountTypeTab === "ADMIN" ? (
                <FilterToolbar>
                    <FilterToolbarHeader>
                        <FilterTabs
                            tabs={[
                                { id: "ALL", label: "Tất cả", count: accounts.length },
                                { id: "ACTIVE", label: "Đang hoạt động", count: activeCount },
                                { id: "INACTIVE", label: "Tạm ngưng", count: accounts.length - activeCount },
                                {
                                    id: "SUPER_ADMIN",
                                    label: "Super Admin",
                                    count: accounts.filter((a) => a.role === "SUPER_ADMIN").length,
                                },
                                { id: "CINEMA_MANAGER", label: "Quản lý rạp", count: branchManagerCount },
                            ]}
                            activeTab={statusTab}
                            onChange={setStatusTab}
                        />
                        <div className="flex items-center gap-2.5 shrink-0 self-end md:self-auto">
                            <ResetFilterButton
                                hasActiveFilters={isAdminFiltered}
                                onClick={handleResetAdminFilters}
                            />
                            <ResultCountBadge count={filteredAccounts.length} unit="tài khoản" />
                        </div>
                    </FilterToolbarHeader>

                    <FilterToolbarControls>
                        <SearchInput
                            value={searchQuery}
                            onChange={setSearchQuery}
                            placeholder="Tìm quản trị viên theo họ tên, username, email hoặc SĐT..."
                        />
                        <FilterSelect
                            value={roleFilter}
                            onChange={setRoleFilter}
                            icon={<AdminPanelSettingsOutlinedIcon sx={{ fontSize: 16 }} />}
                            ariaLabel="Vai trò quản trị"
                            className="relative w-full md:w-60 shrink-0"
                        >
                            <option value="ALL">Tất cả vai trò quản trị</option>
                            {Object.values(ADMIN_ROLES).map((r) => (
                                <option key={r.code} value={r.code}>
                                    {r.label}
                                </option>
                            ))}
                        </FilterSelect>
                        <FilterSelect
                            value={sortBy}
                            onChange={setSortBy}
                            icon={<FilterListOutlinedIcon sx={{ fontSize: 16 }} />}
                            ariaLabel="Sắp xếp danh sách"
                            className="relative w-full md:w-52 shrink-0"
                        >
                            <option value="DEFAULT">Sắp xếp: Mặc định</option>
                            <option value="NAME_ASC">Họ tên: A → Z</option>
                            <option value="NAME_DESC">Họ tên: Z → A</option>
                            <option value="LOGIN_RECENT">Đăng nhập gần nhất</option>
                            <option value="CREATED_NEWEST">Tạo mới nhất</option>
                        </FilterSelect>
                    </FilterToolbarControls>
                </FilterToolbar>
            ) : (
                <FilterToolbar>
                    <FilterToolbarHeader>
                        <FilterTabs
                            tabs={[
                                { id: "ALL", label: "Tất cả khách hàng", count: customers.length },
                                { id: "ACTIVE", label: "Đang hoạt động", count: activeCustomersCount },
                                {
                                    id: "INACTIVE",
                                    label: "Tạm ngưng",
                                    count: customers.filter((c) => c.status === "INACTIVE").length,
                                },
                                {
                                    id: "SUSPENDED",
                                    label: "Đã đình chỉ / Khóa",
                                    count: customers.filter((c) => c.status === "SUSPENDED").length,
                                },
                            ]}
                            activeTab={custStatusTab}
                            onChange={setCustStatusTab}
                        />
                        <div className="flex items-center gap-2.5 shrink-0 self-end md:self-auto">
                            <ResetFilterButton
                                hasActiveFilters={isCustFiltered}
                                onClick={handleResetCustFilters}
                            />
                            <ResultCountBadge count={filteredCustomers.length} unit="khách hàng" />
                        </div>
                    </FilterToolbarHeader>

                    <FilterToolbarControls>
                        <SearchInput
                            value={custSearchQuery}
                            onChange={setCustSearchQuery}
                            placeholder="Tìm khách hàng theo họ tên, SĐT, email hoặc username..."
                        />
                        <FilterSelect
                            value={custTierFilter}
                            onChange={setCustTierFilter}
                            icon={<WorkspacePremiumOutlinedIcon sx={{ fontSize: 16 }} />}
                            ariaLabel="Hạng thành viên"
                            className="relative w-full md:w-60 shrink-0"
                        >
                            <option value="ALL">Tất cả hạng thành viên</option>
                            {Object.values(MEMBERSHIP_TIERS).map((t) => (
                                <option key={t.code} value={t.code}>
                                    {t.label}
                                </option>
                            ))}
                        </FilterSelect>
                        <FilterSelect
                            value={custSortBy}
                            onChange={setCustSortBy}
                            icon={<FilterListOutlinedIcon sx={{ fontSize: 16 }} />}
                            ariaLabel="Sắp xếp danh sách"
                            className="relative w-full md:w-52 shrink-0"
                        >
                            <option value="DEFAULT">Sắp xếp: Mặc định</option>
                            <option value="POINTS_DESC">Điểm thưởng: Cao → Thấp</option>
                            <option value="SPENT_DESC">Chi tiêu: Cao → Thấp</option>
                            <option value="NAME_ASC">Họ tên: A → Z</option>
                            <option value="LOGIN_RECENT">Đăng nhập gần nhất</option>
                        </FilterSelect>
                    </FilterToolbarControls>
                </FilterToolbar>
            )}

            {/* 5. DATAGRID TABLE */}
            <div className="bg-white rounded-xl border border-[#e8eaec] overflow-hidden">
                {accountTypeTab === "ADMIN" ? (
                    <DataGrid
                        rows={filteredAccounts}
                        columns={adminColumns}
                        paginationModel={paginationModel}
                        onPaginationModelChange={setPaginationModel}
                        pageSizeOptions={[5, 10, 20]}
                        disableRowSelectionOnClick
                        rowHeight={68}
                        autoHeight
                        sx={{
                            border: "none",
                            fontFamily: "inherit",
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
                                fontSize: "12px",
                                display: "flex",
                                alignItems: "center",
                                outline: "none !important",
                                overflow: "hidden",
                            },
                            "& .MuiDataGrid-footerContainer": {
                                borderTop: "1px solid #e8eaec",
                                fontSize: "12px",
                            },
                        }}
                    />
                ) : (
                    <DataGrid
                        rows={filteredCustomers}
                        columns={customerColumns}
                        paginationModel={custPaginationModel}
                        onPaginationModelChange={setCustPaginationModel}
                        pageSizeOptions={[5, 10, 20]}
                        disableRowSelectionOnClick
                        rowHeight={68}
                        autoHeight
                        sx={{
                            border: "none",
                            fontFamily: "inherit",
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
                                fontSize: "12px",
                                display: "flex",
                                alignItems: "center",
                                outline: "none !important",
                                overflow: "hidden",
                            },
                            "& .MuiDataGrid-footerContainer": {
                                borderTop: "1px solid #e8eaec",
                                fontSize: "12px",
                            },
                        }}
                    />
                )}
            </div>

            {/* 6. MODALS & DIALOGS */}
            <AdminAccountModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                mode={modalMode}
                accountData={selectedAccount}
                onSave={handleSaveAccount}
            />

            <ResetPasswordModal
                open={resetPwModalOpen}
                onClose={() => setResetPwModalOpen(false)}
                account={selectedAccount}
                onConfirmReset={handleConfirmResetPassword}
            />

            <AccountDetailModal
                open={detailModalOpen}
                onClose={() => setDetailModalOpen(false)}
                account={selectedAccount}
                onEdit={handleEditAccount}
                onResetPassword={handleOpenResetPassword}
            />

            <CustomerDetailModal
                open={customerDetailOpen}
                onClose={() => setCustomerDetailOpen(false)}
                customer={selectedCustomer}
                onToggleStatus={handleToggleCustomerStatus}
            />

            {/* Admin Delete Confirmation Dialog */}
            <Dialog
                open={deleteDialogOpen}
                onClose={() => setDeleteDialogOpen(false)}
                slotProps={{
                    paper: {
                        elevation: 0,
                        sx: {
                            borderRadius: "12px",
                            overflow: "hidden",
                            background: "#ffffff",
                            border: "1px solid #e8eaec",
                            maxWidth: "420px",
                            width: "100%",
                        },
                    },
                }}
            >
                <div className="px-6 py-4 border-b border-[#f0f1f2] bg-white flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#ffedea] text-[#c4242a] flex items-center justify-center shrink-0">
                        <WarningAmberOutlinedIcon sx={{ fontSize: 20 }} />
                    </div>
                    <div>
                        <h3 className="text-base font-semibold text-[#131416] leading-snug">
                            Xác nhận xóa tài khoản
                        </h3>
                        <p className="text-xs text-[#5d5f60]">
                            Hành động này không thể hoàn tác
                        </p>
                    </div>
                </div>

                <div className="px-6 py-5 bg-white">
                    <p className="text-xs text-[#5d5f60] leading-relaxed">
                        Bạn có chắc chắn muốn xóa tài khoản quản trị{" "}
                        <strong className="text-[#131416]">
                            @{accountToDelete?.username} ({accountToDelete?.fullName})
                        </strong>{" "}
                        khỏi hệ thống CineMeow không? Người này sẽ mất toàn bộ quyền truy cập.
                    </p>
                </div>

                <div className="px-6 py-3.5 border-t border-[#f0f1f2] bg-[#f4f6f8]/60 flex items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => setDeleteDialogOpen(false)}
                        className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium cursor-pointer transition-colors"
                    >
                        Hủy bỏ
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirmDelete}
                        className="h-8 px-4 rounded-md bg-[#c4242a] hover:bg-[#831c1e] text-white text-xs font-semibold cursor-pointer transition-colors"
                    >
                        Xác nhận xóa
                    </button>
                </div>
            </Dialog>

            {/* Customer Delete Confirmation Dialog */}
            <Dialog
                open={customerDeleteDialogOpen}
                onClose={() => setCustomerDeleteDialogOpen(false)}
                slotProps={{
                    paper: {
                        elevation: 0,
                        sx: {
                            borderRadius: "12px",
                            overflow: "hidden",
                            background: "#ffffff",
                            border: "1px solid #e8eaec",
                            maxWidth: "420px",
                            width: "100%",
                        },
                    },
                }}
            >
                <div className="px-6 py-4 border-b border-[#f0f1f2] bg-white flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#ffedea] text-[#c4242a] flex items-center justify-center shrink-0">
                        <WarningAmberOutlinedIcon sx={{ fontSize: 20 }} />
                    </div>
                    <div>
                        <h3 className="text-base font-semibold text-[#131416] leading-snug">
                            Xác nhận xóa khách hàng
                        </h3>
                        <p className="text-xs text-[#5d5f60]">
                            Hành động này không thể hoàn tác
                        </p>
                    </div>
                </div>

                <div className="px-6 py-5 bg-white">
                    <p className="text-xs text-[#5d5f60] leading-relaxed">
                        Bạn có chắc chắn muốn xóa tài khoản khách hàng{" "}
                        <strong className="text-[#131416]">
                            @{customerToDelete?.username} ({customerToDelete?.fullName})
                        </strong>{" "}
                        khỏi hệ thống không?
                    </p>
                </div>

                <div className="px-6 py-3.5 border-t border-[#f0f1f2] bg-[#f4f6f8]/60 flex items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => setCustomerDeleteDialogOpen(false)}
                        className="h-8 px-3.5 rounded-md border border-[#e8eaec] bg-white hover:bg-[#f4f6f8] text-[#131416] text-xs font-medium cursor-pointer transition-colors"
                    >
                        Hủy bỏ
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirmDeleteCustomer}
                        className="h-8 px-4 rounded-md bg-[#c4242a] hover:bg-[#831c1e] text-white text-xs font-semibold cursor-pointer transition-colors"
                    >
                        Xác nhận xóa
                    </button>
                </div>
            </Dialog>
        </div>
    );
}
