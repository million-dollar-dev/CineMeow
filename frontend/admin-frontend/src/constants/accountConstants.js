// CineMeow Admin Account Management Constants & Permissions

export const ACCOUNT_STORAGE_KEY = "cinemeow_admin_accounts";

export const ADMIN_ROLES = {
    SUPER_ADMIN: {
        code: "SUPER_ADMIN",
        label: "Tổng Quản Trị (Super Admin)",
        shortLabel: "Super Admin",
        color: "#1d5fbf",
        bgColor: "#eef4fc",
        borderColor: "#c7dcf7",
        description: "Toàn quyền quản trị hệ thống, tài khoản, cấu hình app và doanh thu toàn quốc.",
        permissions: ["ALL"],
    },
    CINEMA_MANAGER: {
        code: "CINEMA_MANAGER",
        label: "Quản Lý Cụm Rạp (Branch Manager)",
        shortLabel: "Quản Lý Rạp",
        color: "#075985",
        bgColor: "#f0f9ff",
        borderColor: "#bae6fd",
        description: "Quản lý suất chiếu, phòng máy, nhân viên quầy và hoạt động tại chi nhánh được phân công.",
        permissions: ["SHOWTIME_MANAGE", "CINEMA_MANAGE", "STAFF_VIEW", "REPORT_BRANCH"],
    },
    OPERATOR: {
        code: "OPERATOR",
        label: "Nhân Viên Vận Hành (Ticket & FnB Staff)",
        shortLabel: "Vận Hành / Bán Vé",
        color: "#04250e",
        bgColor: "#dcfae5",
        borderColor: "#a7f3d0",
        description: "Kiểm soát vé mã QR tại sảnh, bán vé tại quầy và xuất combo bắp nước F&B.",
        permissions: ["TICKET_SCAN", "POS_ORDER", "FNB_FULFILL"],
    },
    MARKETING_SPECIALIST: {
        code: "MARKETING_SPECIALIST",
        label: "Chuyên Viên Marketing & Ưu Đãi",
        shortLabel: "Marketing",
        color: "#92400e",
        bgColor: "#fffbeb",
        borderColor: "#fde68a",
        description: "Quản lý danh mục phim, chương trình khuyến mãi, voucher và nội dung thông báo.",
        permissions: ["PROMOTION_MANAGE", "MOVIE_VIEW", "BANNER_MANAGE"],
    },
    FINANCE_AUDITOR: {
        code: "FINANCE_AUDITOR",
        label: "Kiểm Toán & Kế Toán (Auditor)",
        shortLabel: "Tài Chính",
        color: "#353736",
        bgColor: "#f4f6f8",
        borderColor: "#e8eaec",
        description: "Tra cứu hóa đơn điện tử, đối soát doanh thu cổng thanh toán VNPay, MoMo, ZaloPay.",
        permissions: ["BILLING_VIEW", "INVOICE_AUDIT", "REPORT_FINANCE"],
    },
};

export const ACCOUNT_STATUS_CONFIG = {
    ACTIVE: {
        label: "Đang hoạt động",
        color: "success",
        bgColor: "#dcfae5",
        textColor: "#04250e",
        borderColor: "#a7f3d0",
        dotColor: "#1e7b4f",
    },
    INACTIVE: {
        label: "Tạm ngưng",
        color: "warning",
        bgColor: "#fffbeb",
        textColor: "#92400e",
        borderColor: "#fde68a",
        dotColor: "#a86f0c",
    },
    SUSPENDED: {
        label: "Đã đình chỉ",
        color: "error",
        bgColor: "#ffedea",
        textColor: "#831c1e",
        borderColor: "#fecdd3",
        dotColor: "#c4242a",
    },
};

export const CINEMA_BRANCH_OPTIONS = [
    { id: "ALL", name: "Toàn bộ hệ thống (Toàn quốc)" },
    { id: "CNM_LANDMARK", name: "CineMeow Landmark 81 (TP.HCM)" },
    { id: "CNM_THAODIEN", name: "CineMeow Thảo Điền (TP.HCM)" },
    { id: "CNM_TAYHO", name: "CineMeow Tây Hồ (Hà Nội)" },
    { id: "CNM_BAOTANG", name: "CineMeow Tràng Tiền (Hà Nội)" },
    { id: "CNM_DRAGON", name: "CineMeow Sông Hàn (Đà Nẵng)" },
];

export const CUSTOMER_STORAGE_KEY = "cinemeow_customer_accounts";

export const MEMBERSHIP_TIERS = {
    STANDARD: {
        code: "STANDARD",
        label: "Thành viên Thường",
        shortLabel: "Standard",
        color: "#353736",
        bgColor: "#f4f6f8",
        borderColor: "#e8eaec",
        badge: "Standard",
        discount: "0%",
    },
    SILVER: {
        code: "SILVER",
        label: "Hội viên Bạc (Silver)",
        shortLabel: "Silver",
        color: "#075985",
        bgColor: "#f0f9ff",
        borderColor: "#bae6fd",
        badge: "Silver",
        discount: "5%",
    },
    GOLD: {
        code: "GOLD",
        label: "Hội viên Vàng (Gold)",
        shortLabel: "Gold",
        color: "#92400e",
        bgColor: "#fffbeb",
        borderColor: "#fde68a",
        badge: "Gold VIP",
        discount: "10%",
    },
    PLATINUM: {
        code: "PLATINUM",
        label: "Hội viên Kim Cương (Platinum)",
        shortLabel: "Platinum",
        color: "#1d5fbf",
        bgColor: "#eef4fc",
        borderColor: "#c7dcf7",
        badge: "Platinum VIP",
        discount: "15%",
    },
};
