import React, { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Tooltip, IconButton, Menu, MenuItem, ListItemIcon } from "@mui/material";

// Redux
import { toggle } from "../redux/slices/sidebarSlice.js";
import { useLogout } from "../hooks/useLogout.js";

// Material UI Icons
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import MovieOutlinedIcon from "@mui/icons-material/MovieOutlined";
import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import CameraOutdoorOutlinedIcon from "@mui/icons-material/CameraOutdoorOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import FastfoodOutlinedIcon from "@mui/icons-material/FastfoodOutlined";
import LoyaltyOutlinedIcon from "@mui/icons-material/LoyaltyOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import MenuOpenOutlinedIcon from "@mui/icons-material/MenuOpenOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import ManageAccountsOutlinedIcon from "@mui/icons-material/ManageAccountsOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import MonitorHeartOutlinedIcon from "@mui/icons-material/MonitorHeartOutlined";
import HubOutlinedIcon from "@mui/icons-material/HubOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";

const menuGroups = [
    {
        title: "Tổng quan",
        items: [
            {
                label: "Bảng điều khiển",
                path: "/dashboard",
                Icon: DashboardOutlinedIcon,
            },
        ],
    },
    {
        title: "Vận hành điện ảnh",
        items: [
            {
                label: "Kho phim",
                path: "/movies",
                Icon: MovieOutlinedIcon,
            },
            {
                label: "Đánh giá & Bình luận",
                path: "/reviews",
                Icon: RateReviewOutlinedIcon,
            },
            {
                label: "Suất chiếu",
                path: "/showtimes",
                Icon: CalendarMonthOutlinedIcon,
            },
            {
                label: "Cụm rạp & Phòng",
                path: "/cinemas",
                Icon: CameraOutdoorOutlinedIcon,
            },
            {
                label: "Thương hiệu rạp",
                path: "/brands",
                Icon: StorefrontOutlinedIcon,
            },
        ],
    },
    {
        title: "Bán vé & Dịch vụ",
        items: [
            {
                label: "Đơn đặt vé",
                path: "/bookings",
                Icon: ReceiptLongOutlinedIcon,
            },
            {
                label: "Giao dịch thanh toán",
                path: "/transactions",
                Icon: AccountBalanceWalletOutlinedIcon,
            },
            {
                label: "Bảng giá vé",
                path: "/pricing",
                Icon: ConfirmationNumberOutlinedIcon,
            },
            {
                label: "Bắp nước FnB",
                path: "/fnb",
                Icon: FastfoodOutlinedIcon,
            },
            {
                label: "Ưu đãi & Khuyến mãi",
                path: "/promotion",
                Icon: LoyaltyOutlinedIcon,
            },
        ],
    },
    {
        title: "Hệ thống",
        items: [
            {
                label: "Tài khoản quản trị",
                path: "/accounts",
                Icon: ManageAccountsOutlinedIcon,
            },
            {
                label: "Thông báo hệ thống",
                path: "/notifications",
                Icon: NotificationsNoneOutlinedIcon,
            },
            {
                label: "Monitor",
                key: "monitor",
                basePath: "/monitor",
                Icon: MonitorHeartOutlinedIcon,
                children: [
                    {
                        label: "Kafka Control Room",
                        path: "/monitor/kafka",
                        Icon: HubOutlinedIcon,
                    },
                ],
            },
            {
                label: "Cấu hình hệ thống",
                path: "/settings",
                Icon: SettingsOutlinedIcon,
            },
        ],
    },
];

// Tooltip style token for collapsed icons
const tooltipSlotProps = {
    tooltip: {
        sx: {
            bgcolor: "#131416",
            color: "#ffffff",
            fontSize: "12px",
            fontWeight: 500,
            borderRadius: "6px",
            px: 1.5,
            py: 0.75,
            "& .MuiTooltip-arrow": {
                color: "#131416",
            },
        },
    },
};

const Sidebar = ({ mobileOpen = false, onCloseMobile }) => {
    const dispatch = useDispatch();
    const location = useLocation();
    const navigate = useNavigate();
    const expanded = useSelector((state) => state.sidebar.expanded);
    const { logOut } = useLogout();
    const [openMenus, setOpenMenus] = useState(() => ({
        monitor: location.pathname.startsWith("/monitor"),
    }));
    const [collapsedMenuAnchor, setCollapsedMenuAnchor] = useState(null);
    const [collapsedMenuItem, setCollapsedMenuItem] = useState(null);

    const isExpanded = mobileOpen || expanded;

    useEffect(() => {
        if (location.pathname.startsWith("/monitor")) {
            setOpenMenus((prev) => ({ ...prev, monitor: true }));
        }
    }, [location.pathname]);

    useEffect(() => {
        onCloseMobile?.();
    }, [location.pathname, onCloseMobile]);

    const toggleSubmenu = (key) => {
        setOpenMenus((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const handleOpenCollapsedMenu = (event, item) => {
        setCollapsedMenuAnchor(event.currentTarget);
        setCollapsedMenuItem(item);
    };

    const handleCloseCollapsedMenu = () => {
        setCollapsedMenuAnchor(null);
        setCollapsedMenuItem(null);
    };

    const handleNavClick = () => {
        if (mobileOpen && onCloseMobile) {
            onCloseMobile();
        }
    };

    return (
        <>
            {mobileOpen && (
                <div
                    onClick={onCloseMobile}
                    className="fixed inset-0 z-40 bg-[#131416]/25 md:hidden"
                    aria-hidden="true"
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-50 md:static md:z-20 shrink-0 bg-[#f5f7fb] flex flex-col select-none transition-[width,transform] duration-200 ease-out md:h-dvh ${
                    mobileOpen ? "translate-x-0 w-[240px] border-r border-[#e8eaec]" : "-translate-x-full md:translate-x-0"
                } ${expanded ? "md:w-[228px]" : "md:w-16"}`}
            >
                {/* 1. TOP HEADER: LOGO & COLLAPSE TOGGLE (48px, shares L-frame with Topbar, no dividing rule) */}
                <div
                    className={`h-12 shrink-0 flex items-center ${
                        isExpanded ? "px-3 justify-between" : "justify-center"
                    }`}
                >
                    {isExpanded ? (
                        <>
                            <NavLink
                                to="/dashboard"
                                onClick={handleNavClick}
                                className="flex items-center gap-2 min-w-0 group"
                            >
                                <div className="w-7 h-7 rounded-md bg-[#1d5fbf] flex items-center justify-center text-white p-1.5 shrink-0">
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        viewBox="0 0 640 640"
                                        className="w-full h-full fill-current"
                                    >
                                        <path d="M96 160C149 160 192 203 192 256L192 341.8C221.7 297.1 269.8 265.6 325.4 257.8C351 317.8 410.6 359.9 480 359.9C490.9 359.9 501.6 358.8 512 356.8L512 544C512 561.7 497.7 576 480 576C462.3 576 448 561.7 448 544L448 403.2L312 512L368 512C385.7 512 400 526.3 400 544C400 561.7 385.7 576 368 576L224 576C171 576 128 533 128 480L128 256C128 239.4 115.4 225.8 99.3 224.2L92.7 223.9C76.6 222.2 64 208.6 64 192C64 174.3 78.3 160 96 160zM565.8 67.2C576.2 58.5 592 65.9 592 79.5L592 192C592 253.9 541.9 304 480 304C418.1 304 368 253.9 368 192L368 79.5C368 65.9 383.8 58.5 394.2 67.2L448 112L512 112L565.8 67.2zM432 172C421 172 412 181 412 192C412 203 421 212 432 212C443 212 452 203 452 192C452 181 443 172 432 172zM528 172C517 172 508 181 508 192C508 203 517 212 528 212C539 212 548 203 548 192C548 181 539 172 528 172z" />
                                    </svg>
                                </div>

                                <div className="flex items-baseline gap-1.5 truncate">
                                    <span className="font-semibold text-[15px] text-[#131416] tracking-tight">
                                        CineMeow
                                    </span>
                                    <span className="text-[11px] font-medium text-[#5d5f60]">
                                        Admin
                                    </span>
                                </div>
                            </NavLink>

                            <Tooltip title={mobileOpen ? "Đóng menu" : "Thu gọn menu"} placement="bottom" arrow disableInteractive slotProps={tooltipSlotProps}>
                                <IconButton
                                    size="small"
                                    onClick={() => (mobileOpen && onCloseMobile ? onCloseMobile() : dispatch(toggle()))}
                                    sx={{
                                        color: "#5d5f60",
                                        borderRadius: "6px",
                                        "&:hover": { color: "#131416", bgcolor: "#ebedee" },
                                    }}
                                >
                                    <MenuOpenOutlinedIcon sx={{ fontSize: 18 }} />
                                </IconButton>
                            </Tooltip>
                        </>
                    ) : (
                        <Tooltip title="Mở rộng menu (CineMeow Admin)" placement="right" arrow disableInteractive slotProps={tooltipSlotProps}>
                            <button
                                type="button"
                                onClick={() => dispatch(toggle())}
                                className="w-9 h-9 rounded-md bg-[#1d5fbf] flex items-center justify-center text-white p-2 cursor-pointer hover:bg-[#174ca0] transition-colors"
                                aria-label="Mở rộng menu"
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 640 640"
                                    className="w-5 h-5 fill-current"
                                >
                                    <path d="M96 160C149 160 192 203 192 256L192 341.8C221.7 297.1 269.8 265.6 325.4 257.8C351 317.8 410.6 359.9 480 359.9C490.9 359.9 501.6 358.8 512 356.8L512 544C512 561.7 497.7 576 480 576C462.3 576 448 561.7 448 544L448 403.2L312 512L368 512C385.7 512 400 526.3 400 544C400 561.7 385.7 576 368 576L224 576C171 576 128 533 128 480L128 256C128 239.4 115.4 225.8 99.3 224.2L92.7 223.9C76.6 222.2 64 208.6 64 192C64 174.3 78.3 160 96 160zM565.8 67.2C576.2 58.5 592 65.9 592 79.5L592 192C592 253.9 541.9 304 480 304C418.1 304 368 253.9 368 192L368 79.5C368 65.9 383.8 58.5 394.2 67.2L448 112L512 112L565.8 67.2zM432 172C421 172 412 181 412 192C412 203 421 212 432 212C443 212 452 203 452 192C452 181 443 172 432 172zM528 172C517 172 508 181 508 192C508 203 517 212 528 212C539 212 548 203 548 192C548 181 539 172 528 172z" />
                                </svg>
                            </button>
                        </Tooltip>
                    )}
                </div>

                {/* 2. NAVIGATION MENU LIST (Quiet chrome: neutral fills, active 2px bar) */}
                <nav
                    className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-3 ${
                        isExpanded ? "px-2.5 space-y-4" : "w-full flex flex-col items-center space-y-1.5 px-2"
                    }`}
                >
                    {menuGroups.map((group, gIdx) => (
                        <div key={gIdx} className={isExpanded ? "space-y-0.5" : "w-full flex flex-col items-center space-y-1"}>
                            {isExpanded ? (
                                <div className="px-2.5 pb-1 text-xs font-medium text-[#5d5f60]">
                                    {group.title}
                                </div>
                            ) : (
                                gIdx > 0 && <div className="w-6 h-px bg-[#e8eaec] my-1.5" />
                            )}

                            {group.items.map((item, iIdx) => {
                                const { Icon } = item;
                                const hasChildren = Array.isArray(item.children) && item.children.length > 0;

                                if (hasChildren) {
                                    const isGroupActive = item.basePath
                                        ? location.pathname.startsWith(item.basePath)
                                        : item.children.some((sub) => location.pathname === sub.path);
                                    const isSubOpen = Boolean(openMenus[item.key]);

                                    return (
                                        <React.Fragment key={iIdx}>
                                            {isExpanded ? (
                                                <div className="space-y-0.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleSubmenu(item.key)}
                                                        className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] transition-colors duration-150 cursor-pointer ${
                                                            isGroupActive
                                                                ? "bg-[#ebedee]/75 text-[#131416] font-semibold"
                                                                : "text-[#5d5f60] font-normal hover:text-[#131416] hover:bg-[#ebedee]/60"
                                                        }`}
                                                    >
                                                        <Icon
                                                            sx={{ fontSize: 18 }}
                                                            className={isGroupActive ? "text-[#1d5fbf] shrink-0" : "text-[#5d5f60] shrink-0"}
                                                        />
                                                        <span className="truncate">{item.label}</span>
                                                        <KeyboardArrowDownIcon
                                                            sx={{ fontSize: 16 }}
                                                            className={`ml-auto text-[#5d5f60] transition-transform duration-150 ${
                                                                isSubOpen ? "rotate-180 text-[#131416]" : ""
                                                            }`}
                                                        />
                                                    </button>

                                                    {isSubOpen && (
                                                        <div className="ml-4 pl-2.5 border-l border-[#e8eaec] space-y-0.5">
                                                            {item.children.map((sub) => {
                                                                const SubIcon = sub.Icon;
                                                                return (
                                                                    <NavLink
                                                                        key={sub.path}
                                                                        to={sub.path}
                                                                        end
                                                                        onClick={handleNavClick}
                                                                        className={({ isActive }) =>
                                                                            `relative flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[13px] transition-colors duration-150 ${
                                                                                isActive
                                                                                    ? "bg-[#ebedee] text-[#131416] font-semibold"
                                                                                    : "text-[#5d5f60] font-normal hover:text-[#131416] hover:bg-[#ebedee]/60"
                                                                            }`
                                                                        }
                                                                    >
                                                                        {({ isActive }) => (
                                                                            <>
                                                                                {isActive && (
                                                                                    <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-[#1d5fbf]" />
                                                                                )}
                                                                                <SubIcon
                                                                                    sx={{ fontSize: 16 }}
                                                                                    className={isActive ? "text-[#1d5fbf] shrink-0" : "text-[#5d5f60] shrink-0"}
                                                                                />
                                                                                <span className="truncate">{sub.label}</span>
                                                                            </>
                                                                        )}
                                                                    </NavLink>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <Tooltip
                                                    title={item.label}
                                                    placement="right"
                                                    arrow
                                                    disableInteractive
                                                    slotProps={tooltipSlotProps}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={(e) => handleOpenCollapsedMenu(e, item)}
                                                        className={`w-10 h-10 rounded-md flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                                                            isGroupActive
                                                                ? "bg-[#ebedee] text-[#1d5fbf]"
                                                                : "text-[#5d5f60] hover:text-[#131416] hover:bg-[#ebedee]/60"
                                                        }`}
                                                        aria-label={item.label}
                                                    >
                                                        <Icon sx={{ fontSize: 20 }} />
                                                    </button>
                                                </Tooltip>
                                            )}
                                        </React.Fragment>
                                    );
                                }

                                return (
                                    <React.Fragment key={iIdx}>
                                        {isExpanded ? (
                                            <NavLink
                                                to={item.path}
                                                end
                                                onClick={handleNavClick}
                                                className={({ isActive }) =>
                                                    `relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] transition-colors duration-150 group ${
                                                        isActive
                                                            ? "bg-[#ebedee] text-[#131416] font-semibold"
                                                            : "text-[#5d5f60] font-normal hover:text-[#131416] hover:bg-[#ebedee]/60"
                                                    }`
                                                }
                                            >
                                                {({ isActive }) => (
                                                    <>
                                                        {isActive && (
                                                            <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-[#1d5fbf]" />
                                                        )}
                                                        <Icon
                                                            sx={{ fontSize: 18 }}
                                                            className={
                                                                isActive
                                                                    ? "text-[#1d5fbf] shrink-0"
                                                                    : "text-[#5d5f60] group-hover:text-[#131416] shrink-0"
                                                            }
                                                        />
                                                        <span className="truncate">{item.label}</span>
                                                    </>
                                                )}
                                            </NavLink>
                                        ) : (
                                            <Tooltip
                                                title={item.label}
                                                placement="right"
                                                arrow
                                                disableInteractive
                                                slotProps={tooltipSlotProps}
                                            >
                                                <NavLink
                                                    to={item.path}
                                                    end
                                                    className={({ isActive }) =>
                                                        `w-10 h-10 rounded-md flex items-center justify-center transition-colors duration-150 ${
                                                            isActive
                                                                ? "bg-[#ebedee] text-[#1d5fbf]"
                                                                : "text-[#5d5f60] hover:text-[#131416] hover:bg-[#ebedee]/60"
                                                        }`
                                                    }
                                                >
                                                    <Icon sx={{ fontSize: 20 }} />
                                                </NavLink>
                                            </Tooltip>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </div>
                    ))}
                </nav>

                {/* Collapsed Submenu Popover */}
                <Menu
                    anchorEl={collapsedMenuAnchor}
                    open={Boolean(collapsedMenuAnchor)}
                    onClose={handleCloseCollapsedMenu}
                    anchorOrigin={{ vertical: "center", horizontal: "right" }}
                    transformOrigin={{ vertical: "center", horizontal: "left" }}
                    slotProps={{
                        paper: {
                            elevation: 0,
                            sx: {
                                ml: 1,
                                minWidth: 200,
                                borderRadius: "8px",
                                border: "1px solid #e8eaec",
                                p: 0.5,
                            },
                        },
                    }}
                >
                    {collapsedMenuItem && (
                        <div className="px-2.5 py-1 text-xs font-medium text-[#5d5f60]">
                            {collapsedMenuItem.label}
                        </div>
                    )}
                    {collapsedMenuItem?.children?.map((sub) => {
                        const SubIcon = sub.Icon;
                        const active = location.pathname === sub.path;
                        return (
                            <MenuItem
                                key={sub.path}
                                onClick={() => {
                                    navigate(sub.path);
                                    handleCloseCollapsedMenu();
                                }}
                                sx={{
                                    borderRadius: "6px",
                                    fontSize: "13px",
                                    fontWeight: active ? 600 : 500,
                                    py: 0.75,
                                    color: "#131416",
                                    bgcolor: active ? "#ebedee" : "transparent",
                                    "&:hover": { bgcolor: "#f4f6f8" },
                                }}
                            >
                                <ListItemIcon sx={{ minWidth: 28, color: active ? "#1d5fbf" : "#5d5f60" }}>
                                    <SubIcon sx={{ fontSize: 17 }} />
                                </ListItemIcon>
                                {sub.label}
                            </MenuItem>
                        );
                    })}
                </Menu>

                {/* 3. BOTTOM: QUIET ACCOUNT FOOTER */}
                <div className="p-2.5 shrink-0">
                    {isExpanded ? (
                        <div className="flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-[#ebedee]/60 transition-colors">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-7 h-7 rounded-md bg-[#131416] text-white font-semibold text-xs flex items-center justify-center shrink-0">
                                    AD
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs font-semibold text-[#131416] truncate">Quản trị viên</p>
                                    <p className="text-[11px] text-[#5d5f60] truncate">cinemeow.vn</p>
                                </div>
                            </div>

                            <Tooltip title="Đăng xuất" placement="top" arrow disableInteractive slotProps={tooltipSlotProps}>
                                <IconButton
                                    size="small"
                                    onClick={logOut}
                                    sx={{
                                        color: "#5d5f60",
                                        borderRadius: "6px",
                                        "&:hover": { color: "#c4242a", bgcolor: "#ffedea" },
                                    }}
                                >
                                    <LogoutOutlinedIcon sx={{ fontSize: 17 }} />
                                </IconButton>
                            </Tooltip>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center">
                            <Tooltip title="Đăng xuất" placement="right" arrow disableInteractive slotProps={tooltipSlotProps}>
                                <IconButton
                                    onClick={logOut}
                                    sx={{
                                        color: "#5d5f60",
                                        borderRadius: "6px",
                                        width: 40,
                                        height: 40,
                                        "&:hover": { color: "#c4242a", bgcolor: "#ffedea" },
                                    }}
                                >
                                    <LogoutOutlinedIcon sx={{ fontSize: 19 }} />
                                </IconButton>
                            </Tooltip>
                        </div>
                    )}
                </div>
            </aside>
        </>
    );
};

export default Sidebar;
