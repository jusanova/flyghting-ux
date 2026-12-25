import { Route, Routes } from "react-router-dom";

import { AuthProvider } from "./auth/AuthContext";
import RequireAuth from "./auth/RequireAuth";
import { ConsentProvider } from "./consent/ConsentContext";
import CookieBanner from "./consent/CookieBanner";
import Layout from "./components/Layout";
import AccountPage from "./pages/AccountPage";
import AdminPage from "./pages/AdminPage";
import BookingPage from "./pages/BookingPage";
import DestinationsPage from "./pages/DestinationsPage";
import FlightResultPage from "./pages/FlightResultPage";
import FlightSearchPage from "./pages/FlightSearchPage";
import MyBookingsPage from "./pages/MyBookingsPage";
import NotFoundPage from "./pages/NotFoundPage";
import PrivacyPage from "./pages/PrivacyPage";
import RoutePage from "./pages/RoutePage";
import Seo from "./seo/Seo";

function App() {
  return (
    <AuthProvider>
      <ConsentProvider>
        <Seo />
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<FlightSearchPage />} />
            <Route path="/flights" element={<DestinationsPage />} />
            <Route path="/flights/:slug" element={<RoutePage />} />
            <Route path="/search/:origin/:destination/:departure/:returnDate?" element={<FlightResultPage />} />
            <Route path="/login" element={<AccountPage key="login" mode="login" />} />
            <Route path="/register" element={<AccountPage key="register" mode="register" />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route element={<RequireAuth />}>
              <Route path="/bookings" element={<MyBookingsPage />} />
              <Route path="/bookings/:bookingId" element={<BookingPage />} />
            </Route>
            <Route element={<RequireAuth role="ADMIN" />}>
              <Route path="/admin" element={<AdminPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
        <CookieBanner />
      </ConsentProvider>
    </AuthProvider>
  );
}

export default App;
