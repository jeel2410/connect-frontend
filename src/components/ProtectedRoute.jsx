import React, { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { hasToken, getProfileStatus, saveLoginRedirect } from "../utils/auth";

const ProtectedRoute = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const intendedUrl = `${location.pathname}${location.search}${location.hash}`;

  useEffect(() => {
    // Check if user has token
    if (!hasToken()) {
      // Preserve requested URL so post-OTP / post-login returns here
      const saved = saveLoginRedirect(intendedUrl);
      navigate("/login", { replace: true, state: saved ? { from: saved } : undefined });
      return;
    }

    // User has token - check if profile is complete
    const isProfileComplete = getProfileStatus();
    if (!isProfileComplete) {
      const saved = saveLoginRedirect(intendedUrl);
      navigate("/profile-complete", { replace: true, state: saved ? { from: saved } : undefined });
      return;
    }

    // User is authenticated and profile is complete - allow access
  }, [navigate, intendedUrl]);

  // Check authentication status
  if (!hasToken()) {
    return null; // Will redirect to root
  }

  const isProfileComplete = getProfileStatus();
  if (!isProfileComplete) {
    return null; // Will redirect to profile completion
  }

  // User is authenticated and profile is complete, render children
  return children;
};

export default ProtectedRoute;

