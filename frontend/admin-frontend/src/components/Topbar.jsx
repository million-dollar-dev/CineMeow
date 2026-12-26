import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
    Tooltip,
    Menu,
    MenuItem,
    ListItemIcon,
    Divider,
} from "@mui/material";

// Redux & Hooks
import { toggle } from "../redux/slices/sidebarSlice.js";
import { openSnackbar } from "../redux/slices/snackbarSlice.js";
import { useLogout } from "../hooks/useLogout.js";
import { MOCK_ADMIN_ACCOUNTS } from "../mock/mockAccounts.js";
import AdminProfileModal from "./AccountManagement/AdminProfileModal.jsx";
import ChangePasswordModal from "./AccountManagement/ChangePasswordModal.jsx";

// Material UI Icons
import MenuOpenOutlinedIcon from "@mui/icons-material/MenuOpenOutlined";
import MenuOutlinedIcon from "@mui/icons-material/MenuOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import FastfoodOutlinedIcon from "@mui/icons-material/FastfoodOutlined";
import ManageAccountsOutlinedIcon from "@mui/icons-material/ManageAccountsOutlined";

// Dynamic Page Titles based on Route
const pageMeta = {
    "/": { title: "Trang chủ" },
    "/dashboard": { title: "Bảng điều khiển" },
    "/movies": { title: "Kho phim" },
    "/reviews": { title: "Đánh giá & Bình luận" },
    "/showtimes": { title: "Suất chiếu" },
    "/cinemas": { title: "Cụm rạp & Phòng máy" },
    "/brands": { title: "Thương hiệu rạp" },
    "/bookings": { title: "Đơn đặt vé" },
    "/transactions": { title: "Giao dịch thanh toán" },
    "/pricing": { title: "Bảng giá vé" },
    "/fnb": { title: "Bắp nước FnB" },
    "/promotion": { title: "Ưu đãi & Khuyến mãi" },
    "/accounts": { title: "Tài khoản quản trị" },
    "/notifications": { title: "Trung tâm Thông báo" },
    "/monitor/kafka": { title: "Kafka Control Room" },
    "/settings": { title: "Cấu hình hệ thống" },
};

const notificationsData = [
    {
        id: 1,
        title: "Đơn đặt vé mới #CM-8921",
        desc: "Khách hàng đặt 2 vé Avatar 3 tại CineMeow Landmark",
        time: "2 phút trước",
        unread: true,
        icon: <ConfirmationNumberOutlinedIcon sx={{ fontSize: 17, color: "#1d5fbf" }} />,
        iconBg: "bg-[#eef4fc]",
    },
    {
        id: 2,
        title: "Suất chiếu sắp bắt đầu",
        desc: "Phòng 04 - CineMeow Thảo Điền (15 phút nữa)",
        time: "10 phút trước",
        unread: true,
        icon: <AccessTimeOutlinedIcon sx={{ fontSize: 17, color: "#92400e" }} />,
        iconBg: "bg-[#fffbeb]",
    },
    {
        id: 3,
        title: "Báo cáo doanh thu đã sẵn sàng",
        desc: "Doanh thu hôm nay đạt 45.800.000đ (+12%)",
        time: "1 giờ trước",
        unread: false,
        icon: <TrendingUpOutlinedIcon sx={{ fontSize: 17, color: "#1e7b4f" }} />,
        iconBg: "bg-[#dcfae5]",
    },
    {
        id: 4,
        title: "Kho bắp nước cảnh báo",
        desc: "Combo Bắp Phô Mai tại rạp Thủ Đức sắp hết hàng",
        time: "3 giờ trước",
        unread: false,
        icon: <FastfoodOutlinedIcon sx={{ fontSize: 17, color: "#c4242a" }} />,
        iconBg: "bg-[#ffedea]",
    },
];

const Topbar = ({ onOpenMobileNav }) => {
    const dispatch = useDispatch();
    const location = useLocation();
    const navigate = useNavigate();
    const expanded = useSelector((state) => state.sidebar.expanded);
    const { logOut } = useLogout();

    const [anchorAcc, setAnchorAcc] = useState(null);
    const [anchorNotif, setAnchorNotif] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentUser, setCurrentUser] = useState(MOCK_ADMIN_ACCOUNTS[0]);
    const [profileModalOpen, setProfileModalOpen] = useState(false);
    const [changePwModalOpen, setChangePwModalOpen] = useState(false);

    const userInitials = currentUser?.fullName
        ? currentUser.fullName
              .split(" ")
              .filter(Boolean)
              .slice(-2)
              .map((w) => w[0])
              .join("")
              .toUpperCase()
        : "AD";

    // Date formatting in Vietnamese
    const today = new Date();
    const formattedDate = new Intl.DateTimeFormat("vi-VN", {
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    }).format(today);
    const displayDate = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);

    const currentMeta = pageMeta[location.pathname] || {
        title: "Quản trị CineMeow",
    };

    return (
        <header className="h-12 bg-[#f5f7fb] px-3 sm:px-4 flex items-center justify-between gap-3 shrink-0 z-20 select-none">
            {/* 1. LEFT: MOBILE DRAWER / DESKTOP TOGGLE & PAGE CONTEXT */}
            <div className="flex items-center gap-2.5 min-w-0">
                <button
                    type="button"
                    onClick={onOpenMobileNav}
                    className="md:hidden w-8 h-8 rounded-md text-[#5d5f60] hover:text-[#131416] hover:bg-[#ebedee] transition-colors flex items-center justify-center cursor-pointer shrink-0"
                    aria-label="Mở menu điều hướng"
                >
                    <MenuOutlinedIcon sx={{ fontSize: 18 }} />
                </button>

                <Tooltip title={expanded ? "Thu gọn sidebar" : "Mở rộng sidebar"} arrow disableInteractive>
                    <button
                        type="button"
                        onClick={() => dispatch(toggle())}
                        className="hidden md:inline-flex w-8 h-8 rounded-md text-[#5d5f60] hover:text-[#131416] hover:bg-[#ebedee] transition-colors items-center justify-center cursor-pointer shrink-0"
                        aria-label={expanded ? "Thu gọn sidebar" : "Mở rộng sidebar"}
                    >
                        {expanded ? (
                            <MenuOpenOutlinedIcon sx={{ fontSize: 18 }} />
                        ) : (
                            <MenuOutlinedIcon sx={{ fontSize: 18 }} />
                        )}
                    </button>
                </Tooltip>

                <span className="text-sm font-semibold text-[#131416] tracking-tight truncate">
                    {currentMeta.title}
                </span>
            </div>

            {/* 2. CENTER: SEARCH (32px height, centered on bar) */}
            <div className="hidden md:flex flex-1 justify-center max-w-[548px] mx-2">
                <div className="flex items-center gap-2 h-8 px-2.5 rounded-md bg-white border border-[#e8eaec] focus-within:border-[#1d5fbf] transition-colors w-full max-w-[440px] group">
                    <SearchOutlinedIcon sx={{ fontSize: 16 }} className="text-[#5d5f60] group-focus-within:text-[#1d5fbf] transition-colors shrink-0" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm phim, rạp, đơn vé..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-transparent border-none outline-none text-[13px] text-[#131416] placeholder:text-[#5d5f60]/70"
                    />
                    <kbd className="hidden lg:inline-flex text-[11px] font-mono bg-[#f4f6f8] border border-[#e8eaec] text-[#5d5f60] px-1.5 py-0.5 rounded shrink-0">
                        ⌘K
                    </kbd>
                </div>
            </div>

            {/* 3. RIGHT: DATE, NOTIFICATIONS, SETTINGS, USER ACCOUNT */}
            <div className="flex items-center gap-1.5 shrink-0">
                <div className="hidden xl:flex items-center gap-1.5 px-2 text-xs font-medium text-[#5d5f60] tabular-nums">
                    <CalendarTodayOutlinedIcon sx={{ fontSize: 13 }} className="text-[#5d5f60]" />
                    <span>{displayDate}</span>
                </div>

                <Tooltip title="Thông báo" arrow disableInteractive>
                    <button
                        type="button"
                        onClick={(e) => setAnchorNotif(e.currentTarget)}
                        className="w-8 h-8 rounded-md text-[#5d5f60] hover:text-[#131416] hover:bg-[#ebedee] transition-colors flex items-center justify-center relative cursor-pointer"
                        aria-label="Thông báo"
                    >
                        <NotificationsNoneOutlinedIcon sx={{ fontSize: 19 }} />
                        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#c4242a]" />
                    </button>
                </Tooltip>

                <Tooltip title="Cài đặt hệ thống" arrow disableInteractive>
                    <button
                        type="button"
                        onClick={() => navigate("/settings")}
                        className="hidden sm:flex w-8 h-8 rounded-md text-[#5d5f60] hover:text-[#131416] hover:bg-[#ebedee] transition-colors items-center justify-center cursor-pointer"
                        aria-label="Cài đặt hệ thống"
                    >
                        <SettingsOutlinedIcon sx={{ fontSize: 18 }} />
                    </button>
                </Tooltip>

                <button
                    type="button"
                    onClick={(e) => setAnchorAcc(e.currentTarget)}
                    className="h-8 flex items-center gap-2 px-1.5 rounded-md hover:bg-[#ebedee] transition-colors cursor-pointer group"
                >
                    <div className="w-6 h-6 rounded bg-[#131416] text-white font-semibold text-[11px] flex items-center justify-center shrink-0">
                        {userInitials}
                    </div>
                    <span className="hidden sm:inline text-xs font-medium text-[#131416] truncate max-w-[140px]">
                        {currentUser?.fullName || "Quản trị viên"}
                    </span>
                    <KeyboardArrowDownIcon sx={{ fontSize: 15 }} className="text-[#5d5f60] group-hover:text-[#131416] transition-colors" />
                </button>
            </div>

            {/* NOTIFICATION MENU */}
            <Menu
                anchorEl={anchorNotif}
                open={Boolean(anchorNotif)}
                onClose={() => setAnchorNotif(null)}
                transformOrigin={{ horizontal: "right", vertical: "top" }}
                anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
                slotProps={{
                    paper: {
                        elevation: 0,
                        sx: {
                            mt: 1,
                            width: 360,
                            borderRadius: "10px",
                            border: "1px solid #e8eaec",
                            overflow: "hidden",
                        },
                    },
                }}
            >
                <div className="px-4 py-2.5 flex items-center justify-between border-b border-[#f0f1f2] bg-[#f4f6f8]/60">
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#131416]">Thông báo</span>
                        <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#eef4fc] text-[#1d5fbf] tabular-nums">
                            2 mới
                        </span>
                    </div>
                    <button
                        type="button"
                        className="text-xs font-medium text-[#1d5fbf] hover:text-[#174ca0] transition-colors cursor-pointer"
                    >
                        Đánh dấu đã đọc
                    </button>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-[#f0f1f2]">
                    {notificationsData.map((item) => (
                        <div
                            key={item.id}
                            onClick={() => {
                                setAnchorNotif(null);
                                navigate("/notifications");
                            }}
                            className={`p-3 flex items-start gap-3 hover:bg-[#f4f6f8] transition-colors cursor-pointer ${
                                item.unread ? "bg-[#f9fbfc]" : ""
                            }`}
                        >
                            <div className={`w-7 h-7 rounded-md ${item.iconBg} flex items-center justify-center shrink-0 mt-0.5`}>
                                {item.icon}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-[#131416] leading-snug truncate">{item.title}</p>
                                <p className="text-xs text-[#5d5f60] leading-snug mt-0.5">{item.desc}</p>
                                <p className="text-[11px] text-[#5d5f60] mt-1">{item.time}</p>
                            </div>
                            {item.unread && <span className="w-1.5 h-1.5 rounded-full bg-[#1d5fbf] shrink-0 mt-1.5" />}
                        </div>
                    ))}
                </div>

                <div className="p-2 text-center border-t border-[#f0f1f2] bg-[#f4f6f8]/60">
                    <button
                        type="button"
                        onClick={() => {
                            setAnchorNotif(null);
                            navigate("/notifications");
                        }}
                        className="text-xs font-semibold text-[#1d5fbf] hover:text-[#174ca0] transition-colors cursor-pointer"
                    >
                        Xem tất cả thông báo
                    </button>
                </div>
            </Menu>

            {/* USER ACCOUNT MENU */}
            <Menu
                anchorEl={anchorAcc}
                open={Boolean(anchorAcc)}
                onClose={() => setAnchorAcc(null)}
                transformOrigin={{ horizontal: "right", vertical: "top" }}
                anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
                slotProps={{
                    paper: {
                        elevation: 0,
                        sx: {
                            mt: 1,
                            width: 240,
                            borderRadius: "10px",
                            border: "1px solid #e8eaec",
                            p: 0.75,
                        },
                    },
                }}
            >
                <div className="px-2.5 py-2 mb-1 rounded-md bg-[#f4f6f8]">
                    <p className="text-xs font-semibold text-[#131416] truncate">{currentUser?.fullName || "Quản trị viên CineMeow"}</p>
                    <p className="text-[11px] text-[#5d5f60] truncate">{currentUser?.email || "admin@cinemeow.vn"}</p>
                </div>

                <MenuItem
                    onClick={() => {
                        setAnchorAcc(null);
                        setProfileModalOpen(true);
                    }}
                    sx={{
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: 500,
                        color: "#131416",
                        py: 0.75,
                        "&:hover": { bgcolor: "#f4f6f8" },
                    }}
                >
                    <ListItemIcon sx={{ minWidth: 30, color: "#5d5f60" }}>
                        <PersonOutlineOutlinedIcon sx={{ fontSize: 17 }} />
                    </ListItemIcon>
                    Thông tin tài khoản
                </MenuItem>

                <MenuItem
                    onClick={() => {
                        setAnchorAcc(null);
                        setChangePwModalOpen(true);
                    }}
                    sx={{
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: 500,
                        color: "#131416",
                        py: 0.75,
                        "&:hover": { bgcolor: "#f4f6f8" },
                    }}
                >
                    <ListItemIcon sx={{ minWidth: 30, color: "#5d5f60" }}>
                        <VerifiedUserOutlinedIcon sx={{ fontSize: 17 }} />
                    </ListItemIcon>
                    Đổi mật khẩu
                </MenuItem>

                <MenuItem
                    onClick={() => {
                        setAnchorAcc(null);
                        navigate("/settings");
                    }}
                    sx={{
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: 500,
                        color: "#131416",
                        py: 0.75,
                        "&:hover": { bgcolor: "#f4f6f8" },
                    }}
                >
                    <ListItemIcon sx={{ minWidth: 30, color: "#5d5f60" }}>
                        <SettingsOutlinedIcon sx={{ fontSize: 17 }} />
                    </ListItemIcon>
                    Cài đặt hệ thống
                </MenuItem>

                <MenuItem
                    onClick={() => {
                        setAnchorAcc(null);
                        navigate("/accounts");
                    }}
                    sx={{
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: 500,
                        color: "#131416",
                        py: 0.75,
                        "&:hover": { bgcolor: "#f4f6f8" },
                    }}
                >
                    <ListItemIcon sx={{ minWidth: 30, color: "#5d5f60" }}>
                        <ManageAccountsOutlinedIcon sx={{ fontSize: 17 }} />
                    </ListItemIcon>
                    Quản lý tài khoản
                </MenuItem>

                <Divider sx={{ my: 0.75, borderColor: "#f0f1f2" }} />

                <MenuItem
                    onClick={() => {
                        setAnchorAcc(null);
                        logOut();
                    }}
                    sx={{
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: 600,
                        color: "#c4242a",
                        py: 0.75,
                        "&:hover": { bgcolor: "#ffedea", color: "#831c1e" },
                    }}
                >
                    <ListItemIcon sx={{ minWidth: 30, color: "#c4242a" }}>
                        <LogoutOutlinedIcon sx={{ fontSize: 17 }} />
                    </ListItemIcon>
                    Đăng xuất
                </MenuItem>
            </Menu>

            {/* Profile Modal */}
            <AdminProfileModal
                open={profileModalOpen}
                onClose={() => setProfileModalOpen(false)}
                user={currentUser}
                onUpdateProfile={(updatedData) => {
                    setCurrentUser((prev) => ({ ...prev, ...updatedData }));
                    dispatch(
                        openSnackbar({
                            message: "Cập nhật thông tin cá nhân thành công!",
                            type: "success",
                        })
                    );
                    setProfileModalOpen(false);
                }}
                onOpenChangePassword={() => {
                    setProfileModalOpen(false);
                    setChangePwModalOpen(true);
                }}
            />

            {/* Change Password Modal */}
            <ChangePasswordModal
                open={changePwModalOpen}
                onClose={() => setChangePwModalOpen(false)}
                user={currentUser}
                onSuccess={() => {
                    dispatch(
                        openSnackbar({
                            message: "Đổi mật khẩu tài khoản thành công!",
                            type: "success",
                        })
                    );
                    setChangePwModalOpen(false);
                }}
            />
        </header>
    );
};

export default Topbar;
