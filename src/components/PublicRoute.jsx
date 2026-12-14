import React, { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { isAuthenticated, hasToken, getProfileStatus, consumeLoginRedirect, peekLoginRedirect } from "../utils/auth";

const PublicRoute = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // If user is already authenticated and profile is complete, redirect to intended URL or home
    if (isAuthenticated()) {
      const targetUrl = consumeLoginRedirect(location.state?.from, "/", location.search);
      navigate(targetUrl, { replace: true });
    } else if (hasToken() && !getProfileStatus()) {
      // User has token but profile not complete - redirect to profile completion
      const pendingRedirect = peekLoginRedirect(location.state?.from, location.search);
      navigate("/profile-complete", { replace: true, state: pendingRedirect ? { from: pendingRedirect } : undefined });
    }
  }, [navigate, location]);

  // If authenticated and profile complete, don't render children (will redirect)
  if (isAuthenticated()) {
    return null;
  }

  // If has token but profile not complete, redirect to profile completion
  if (hasToken() && !getProfileStatus()) {
    return null;
  }

  // User is not authenticated, allow access to public routes
  return children;
};

export default PublicRoute;

