import React, { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import Profileverification from "./pages/Profileverification";
import Search from "./pages/Search";
import UserProfile from "./pages/UserProfile";
import Offer from "./pages/Offer";
import Profile from "./pages/Profile";
import EditProfile from "./pages/EditProfile";
import Connection from "./pages/Connection";
import Like from "./pages/Like";
import Chat from "./pages/Chat";
import Share from "./pages/Share";
import DeleteAccount from "./pages/DeleteAccount";
import Register from "./pages/Register";
import OtpVerification from "./pages/OtpVerification";
import EmailVerification from "./pages/EmailVerification";
import Admin from "./pages/Admin";
import Features from "./pages/Features";
import Resources from "./pages/Resources";
import DownloadApp from "./pages/DownloadApp";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfUse from "./pages/TermsOfUse";
import AboutUs from "./pages/AboutUs";
import CookiePolicy from "./pages/CookiePolicy";
import Inquiry from "./pages/Inquiry";
import MemberDirectory from "./pages/MemberDirectory";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminProtectedRoute from "./components/AdminProtectedRoute";
import PublicRoute from "./components/PublicRoute";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { hasToken, getProfileStatus, useSessionGuard, peekLoginRedirect, consumeLoginRedirect, saveLoginRedirect } from "./utils/auth";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// Root route component - shows Register if not authenticated, Home if authenticated
const RootRoute = () => {
  const location = useLocation();
  const isAuthenticated = hasToken();
  const isProfileComplete = isAuthenticated ? getProfileStatus() : false;

  useEffect(() => {
    if (!isAuthenticated || !isProfileComplete) {
      const queryRedirect = peekLoginRedirect(location.state?.from, location.search);
      if (queryRedirect) {
        saveLoginRedirect(queryRedirect);
      }
    }
  }, [isAuthenticated, isProfileComplete, location.state, location.search]);

  // If not authenticated, show Register
  if (!isAuthenticated) {
    return <Register />;
  }

  // If authenticated but profile not complete, show profile completion
  if (!isProfileComplete) {
    return <Profileverification />;
  }

  // If landing on /login while authenticated with a pending target URL, go there
  if (location.pathname.toLowerCase() === "/login") {
    const targetUrl = consumeLoginRedirect(location.state?.from, "/?tab=ask-ai", location.search);
    return <Navigate to={targetUrl} replace />;
  }

  // If authenticated and profile complete, show Home
  return <Home />;
};

// Component to dynamically track traffic sources from URL query parameters (even on redirects)
const TrafficSourceTracker = () => {
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const source = params.get("source") || params.get("utm_source");
    if (source) {
      localStorage.setItem("trafficSource", source);
    }
  }, [location]);

  return null;
};

function App() {
  // Polls /api/auth/status every 30 s — auto-logouts disabled/deleted accounts
  useSessionGuard();
  return (
    <GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID || "891198943361-e6pu3ag403m4s97gvbiuasgljgfbvcda.apps.googleusercontent.com"}>
      <Router>
        <TrafficSourceTracker />
        <Routes>
          {/* Root route - Shows Register if not authenticated, Home if authenticated */}
          <Route
            path="/"
            element={<RootRoute />}
          />

          {/* /login routes - Show Register/Login form while preserving redirect state */}
          <Route
            path="/Login"
            element={<RootRoute />}
          />
          <Route
            path="/login"
            element={<RootRoute />}
          />

          {/* Public Routes - Redirect to home if already authenticated */}
          <Route
            path="/Register"
            element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            }
          />
          <Route
            path="/register/business"
            element={
              <PublicRoute>
                <Register isBusiness />
              </PublicRoute>
            }
          />
          <Route
            path="/business-registration"
            element={
              <PublicRoute>
                <Register isBusiness />
              </PublicRoute>
            }
          />
          <Route path="/otp-verification" element={<OtpVerification />} />
          <Route path="/email-verification" element={<EmailVerification />} />
          <Route
            path="/profile-complete"
            element={<Profileverification />}
          />

          {/* Protected Routes - Require authToken and isProfileComplete === "true" */}
          <Route
            path="/search"
            element={
              <ProtectedRoute>
                <Search />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/editProfile"
            element={
              <ProtectedRoute>
                <EditProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/connections"
            element={
              <ProtectedRoute>
                <Connection />
              </ProtectedRoute>
            }
          />
          <Route
            path="/likes"
            element={
              <ProtectedRoute>
                <Like />
              </ProtectedRoute>
            }
          />
          <Route
            path="/chat"
            element={
              <ProtectedRoute>
                <Chat />
              </ProtectedRoute>
            }
          />
          <Route
            path="/delete-account"
            element={
              <ProtectedRoute>
                <DeleteAccount />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <AdminProtectedRoute>
                <Admin />
              </AdminProtectedRoute>
            }
          />
          {/* Public Routes - Accessible without authentication */}
          <Route
            path="/offers"
            element={<Offer />}
          />
          <Route
            path="/offer"
            element={<Navigate to="/offers" replace />}
          />
          <Route
            path="/ask-share"
            element={<Navigate to="/share" replace />}
          />
          <Route
            path="/ask-share/:id"
            element={<Share />}
          />
          <Route
            path="/ask"
            element={<Navigate to="/share" replace />}
          />
          <Route
            path="/ask/:id"
            element={<Share />}
          />
          <Route
            path="/share"
            element={<Share />}
          />
          <Route
            path="/share/:id"
            element={<Share />}
          />
          <Route
            path="/question/:id"
            element={<Share />}
          />
          <Route
            path="/features"
            element={<Features />}
          />
          <Route
            path="/resources"
            element={<Resources />}
          />
          <Route
            path="/download-app"
            element={<DownloadApp />}
          />
          <Route
            path="/inquiry"
            element={<Inquiry />}
          />
          <Route
            path="/privacy-policy"
            element={<PrivacyPolicy />}
          />
          <Route
            path="/terms-of-use"
            element={<TermsOfUse />}
          />
          <Route
            path="/about-us"
            element={<AboutUs />}
          />
          <Route
            path="/directory"
            element={<MemberDirectory />}
          />
          <Route
            path="/members"
            element={<MemberDirectory />}
          />
          <Route
            path="/profile/:id"
            element={<UserProfile />}
          />
          <Route
            path="/userprofile"
            element={<UserProfile />}
          />
          <Route
            path="/cookie-policy"
            element={<CookiePolicy />}
          />
          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
        <ToastContainer
          position="top-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="light"
        />
      </Router>
    </GoogleOAuthProvider>
  );
}

export default App;
