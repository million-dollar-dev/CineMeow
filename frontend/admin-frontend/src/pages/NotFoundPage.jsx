import React from 'react';
import { useNavigate } from 'react-router-dom';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';

const NotFoundPage = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-[#f5f7fb] text-[#131416] flex flex-col justify-between py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden font-sans">
            {/* Header Brand Bar */}
            <div className="max-w-4xl mx-auto w-full flex items-center justify-between relative z-10">
                <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#1d5fbf] flex items-center justify-center text-white font-bold text-sm">
                        CM
                    </div>
                    <span className="font-bold text-[#131416] tracking-tight text-base">
                        CineMeow{' '}
                        <span className="text-[#1d5fbf] font-semibold text-xs ml-1 px-2 py-0.5 rounded-md bg-[#eef4fc] border border-[#1d5fbf]/20">
                            Portal
                        </span>
                    </span>
                </div>
            </div>

            {/* Main Center Content Box */}
            <div className="max-w-xl mx-auto w-full my-auto text-center relative z-10 py-8">
                {/* Status Badge */}
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#eef4fc] border border-[#1d5fbf]/20 text-[#1d5fbf] text-xs font-semibold mb-6">
                    <span className="w-2 h-2 rounded-full bg-[#1d5fbf]" />
                    <span>Lỗi 404 • Không tìm thấy trang</span>
                </div>

                {/* 3D Blueprint Isometric Geometry Vector */}
                <div className="relative w-64 h-44 mx-auto my-4 flex items-center justify-center select-none">
                    <svg viewBox="0 0 200 160" className="w-full h-full">
                        {/* Floor Reference Rings */}
                        <ellipse cx="100" cy="130" rx="75" ry="22" fill="none" stroke="#e8eaec" strokeWidth="1.5" strokeDasharray="4 3" />
                        <ellipse cx="100" cy="130" rx="45" ry="13" fill="none" stroke="#cdced1" strokeWidth="1" />

                        {/* Isometric Cube (Solid Base) */}
                        <g transform="translate(100, 95)">
                            <polygon points="0,-25 45,0 0,25 -45,0" fill="#f4f6f8" stroke="#9aa0a6" strokeWidth="1.5" />
                            <polygon points="-45,0 0,25 0,65 -45,40" fill="#e8eaec" stroke="#9aa0a6" strokeWidth="1.5" />
                            <polygon points="0,25 45,0 45,40 0,65" fill="#d5d8dc" stroke="#9aa0a6" strokeWidth="1.5" />
                        </g>

                        {/* Floating Isometric Upper Cube */}
                        <g transform="translate(100, 48)">
                            <polygon points="0,-25 45,0 0,25 -45,0" fill="#eef4fc" stroke="#1d5fbf" strokeWidth="1.75" />
                            <polygon points="-45,0 0,25 0,25 -45,0" fill="#dce9fa" stroke="#1d5fbf" strokeWidth="1.75" />
                            <polygon points="0,25 45,0 45,0 0,25" fill="#c7dcf7" stroke="#1d5fbf" strokeWidth="1.75" />
                            <text x="0" y="7" textAnchor="middle" fill="#1d5fbf" fontSize="18" fontWeight="800" fontFamily="system-ui, -apple-system, sans-serif">
                                404
                            </text>
                            <line x1="0" y1="25" x2="0" y2="47" stroke="#6f9ee0" strokeWidth="1.5" strokeDasharray="3 2" />
                            <line x1="-45" y1="0" x2="-45" y2="22" stroke="#6f9ee0" strokeWidth="1.5" strokeDasharray="3 2" />
                            <line x1="45" y1="0" x2="45" y2="22" stroke="#6f9ee0" strokeWidth="1.5" strokeDasharray="3 2" />
                        </g>
                    </svg>
                </div>

                {/* Primary Heading & Description */}
                <h1 className="text-2xl sm:text-3xl font-bold text-[#131416] tracking-tight mt-2 mb-2">
                    Không Tìm Thấy Trang
                </h1>

                <p className="text-[#5d5f60] text-sm max-w-md mx-auto leading-relaxed mb-8">
                    Đường dẫn bạn yêu cầu không tồn tại, đã bị xóa hoặc tài khoản của bạn chưa có quyền truy cập vào mục này.
                </p>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="h-9 px-4 rounded-lg bg-white hover:bg-[#f4f6f8] text-[#131416] font-semibold text-xs sm:text-sm border border-[#e8eaec] flex items-center gap-2 transition-colors cursor-pointer"
                    >
                        <ArrowBackRoundedIcon sx={{ fontSize: 17 }} />
                        <span>Quay lại</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => navigate('/dashboard')}
                        className="h-9 px-5 rounded-lg bg-[#1d5fbf] hover:bg-[#174ca0] text-white font-semibold text-xs sm:text-sm flex items-center gap-2 transition-colors cursor-pointer"
                    >
                        <HomeRoundedIcon sx={{ fontSize: 17 }} />
                        <span>Về Bảng Điều Khiển</span>
                    </button>
                </div>
            </div>

            {/* Bottom Footer Note */}
            <div className="text-center text-xs text-[#5d5f60] relative z-10">
                <span>© {new Date().getFullYear()} CineMeow Management System</span>
            </div>
        </div>
    );
};

export default NotFoundPage;
