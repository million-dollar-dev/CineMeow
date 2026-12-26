import React, { useCallback, useState } from 'react';
import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar.jsx";
import Topbar from "../components/Topbar.jsx";

const ProtectedLayout = () => {
    const { accessToken } = useSelector((state) => state.auth);
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const handleCloseMobile = useCallback(() => setMobileNavOpen(false), []);

    if (!accessToken) {
        return <Navigate to="/auth" replace />;
    }

    return (
        <div className="flex min-h-dvh md:h-dvh bg-[#f5f7fb] text-[#131416] md:overflow-hidden">
            {/* Sidebar on L-frame */}
            <Sidebar
                mobileOpen={mobileNavOpen}
                onCloseMobile={handleCloseMobile}
            />

            {/* Main column: 48px Topbar on L-frame + inset white operational sheet */}
            <div className="flex flex-col flex-1 min-w-0 min-h-0">
                <Topbar onOpenMobileNav={() => setMobileNavOpen(true)} />
                <div className="flex-1 min-h-0 md:pr-2 md:pb-2 flex flex-col">
                    <main className="flex-1 min-h-0 bg-white border-t border-[#e8eaec] md:border md:border-[#e8eaec] md:rounded-2xl px-4 sm:px-6 overflow-y-auto overflow-x-hidden">
                        <Outlet />
                    </main>
                </div>
            </div>
        </div>
    );
};

export default ProtectedLayout;
