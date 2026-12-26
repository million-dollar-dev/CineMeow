import {createRoot} from 'react-dom/client'
import './index.css'
import {createBrowserRouter, RouterProvider, Navigate} from "react-router-dom";
import RootLayout from "./pages/RootLayout.jsx";
import HomePage from "./pages/HomePage.jsx";
import {ThemeProvider} from "@mui/material";
import theme from "./configs/muiConfig.js";
import AuthPage from "./pages/AuthPage.jsx";
import {Provider} from "react-redux";
import {store} from "./redux/store.js";
import {PersistGate} from "redux-persist/integration/react";
import {persistor} from "./redux/store.js";
import ProtectedLayout from "./pages/ProtectedLayout.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import MovieManagementPage from "./pages/MovieManagementPage.jsx";
import ReviewManagementPage from "./pages/ReviewManagementPage.jsx";
import BrandManagementPage from "./pages/BrandManagementPage.jsx";
import CinemaManagementPage from "./pages/CinemaManagementPage.jsx";
import ShowtimePage from "./pages/ShowtimePage.jsx";
import FnBManagementPage from "./pages/FnBManagementPage.jsx";
import PricingManagementPage from "./pages/PricingManagementPage.jsx";
import PromotionManagementPage from "./pages/PromotionManagementPage.jsx";
import SettingsPage from "./pages/SettingsPage.jsx";
import AccountManagementPage from "./pages/AccountManagementPage.jsx";
import NotificationManagementPage from "./pages/NotificationManagementPage.jsx";
import KafkaControlRoomPage from "./pages/KafkaControlRoomPage.jsx";
import BookingManagementPage from "./pages/BookingManagementPage.jsx";
import TransactionManagementPage from "./pages/TransactionManagementPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import ServiceUnavailablePage from "./pages/ServiceUnavailablePage.jsx";

const router = createBrowserRouter([
    {
        element: <RootLayout/>,
        errorElement: <NotFoundPage />,
        children: [
            {
                element: <ProtectedLayout/>,
                children: [
                    {
                        path: "/",
                        element: <Navigate to="/dashboard" replace />
                    },
                    {
                        path: "/dashboard",
                        element: <DashboardPage/>
                    },
                    {
                        path: "/movies",
                        element: <MovieManagementPage/>
                    },
                    {
                        path: "/reviews",
                        element: <ReviewManagementPage/>
                    },
                    {
                        path: "/brands",
                        element: <BrandManagementPage/>
                    },
                    {
                        path: "/cinemas",
                        element: <CinemaManagementPage/>
                    },
                    {
                        path: "/showtimes",
                        element: <ShowtimePage/>
                    },
                    {
                        path: "/fnb",
                        element: <FnBManagementPage />
                    },
                    {
                        path: "/bookings",
                        element: <BookingManagementPage />
                    },
                    {
                        path: "/transactions",
                        element: <TransactionManagementPage />
                    },
                    {
                        path: "/pricing",
                        element: <PricingManagementPage />
                    },
                    {
                        path: "/promotion",
                        element: <PromotionManagementPage />
                    },
                    {
                        path: "/settings",
                        element: <SettingsPage />
                    },
                    {
                        path: "/accounts",
                        element: <AccountManagementPage />
                    },
                    {
                        path: "/notifications",
                        element: <NotificationManagementPage />
                    },
                    {
                        path: "/monitor/kafka",
                        element: <KafkaControlRoomPage />
                    },
                ]
            },
            {
                path: "/auth",
                element: <AuthPage/>
            },
            {
                path: "/login",
                element: <AuthPage/>
            },
            {
                path: "/503",
                element: <ServiceUnavailablePage />
            },
            {
                path: "/service-unavailable",
                element: <ServiceUnavailablePage />
            },
            {
                path: "*",
                element: <NotFoundPage />
            }
        ]
    }
]);

createRoot(document.getElementById('root')).render(
    <PersistGate persistor={persistor} loading={<p>Loading...</p>}>
        <Provider store={store}>
            <ThemeProvider theme={theme}>
                <RouterProvider router={router}/>
            </ThemeProvider>
        </Provider>
    </PersistGate>
)
