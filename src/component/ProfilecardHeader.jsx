import React, { useRef, useState, useEffect } from "react";
import { getAvatar, resolveImageUrl } from "../utils/avatarHelper";
import editIcon from "../../src/assets/image/edit (1).png";
import passwordIcon from "../../src/assets/image/passwordIcon.png";
import { useNavigate } from "react-router-dom";
import { getCookie } from "../utils/auth";
import API_BASE_URL from "../utils/config";

export default function ProfilecardHeader({ showChangePassword = true, profileData = null, onImageChange = null, showImageUpload = false, onCoverImageChange = null, onProfileUpdate = null }) {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const coverInputRef = useRef(null);

  const [showEmailPrefsModal, setShowEmailPrefsModal] = useState(false);
  const [emailPrefs, setEmailPrefs] = useState({
    askShareNotifications: true,
    recommendedOffers: true,
    peopleNearYou: true
  });
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsSuccessMsg, setPrefsSuccessMsg] = useState("");
  const [prefsErrorMsg, setPrefsErrorMsg] = useState("");

  useEffect(() => {
    if (profileData?.emailPreferences) {
      setEmailPrefs({
        askShareNotifications: profileData.emailPreferences.askShareNotifications !== false,
        recommendedOffers: profileData.emailPreferences.recommendedOffers !== false,
        peopleNearYou: profileData.emailPreferences.peopleNearYou !== false
      });
    }
  }, [profileData]);

  const isBusiness = profileData?.isBusinessProfile === true;
  const businessPlaceholderLogo = "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=200&auto=format&fit=crop";
  const defaultAvatar = isBusiness ? businessPlaceholderLogo : getAvatar(profileData?.gender, profileData?.dateOfBirth || profileData?.age || profileData?.birthDate);

  const displayName = isBusiness ? (profileData?.businessName || "Business User") : (profileData?.fullName || "User");
  const isVerifiedBusiness = isBusiness && profileData?.businessApprovalStatus === 'approved';
  const displayImage = isBusiness ? (resolveImageUrl(profileData?.businessLogo) || businessPlaceholderLogo) : (resolveImageUrl(profileData?.profileImage) || defaultAvatar);
  const displayCover = isBusiness ? (resolveImageUrl(profileData?.businessCoverImage || profileData?.coverImage)) : resolveImageUrl(profileData?.coverImage);

  const [validatedCover, setValidatedCover] = useState(null);

  useEffect(() => {
    if (displayCover) {
      const img = new Image();
      img.src = displayCover;
      img.onload = () => {
        setValidatedCover(displayCover);
      };
      img.onerror = () => {
        setValidatedCover(null);
      };
    } else {
      setValidatedCover(null);
    }
  }, [displayCover]);

  const handleImageClick = () => {
    if (fileInputRef.current && showImageUpload) {
      fileInputRef.current.click();
    }
  };

  const handleSavePreferences = async () => {
    try {
      setSavingPrefs(true);
      setPrefsErrorMsg("");
      setPrefsSuccessMsg("");

      const token = getCookie("authToken");
      const response = await fetch(`${API_BASE_URL}/api/user/email-preferences`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : ""
        },
        body: JSON.stringify(emailPrefs)
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to update email preferences");
      }

      setPrefsSuccessMsg("Email preferences updated successfully!");
      if (onProfileUpdate) {
        onProfileUpdate({
          ...profileData,
          emailPreferences: data.data?.emailPreferences || emailPrefs
        });
      }
      setTimeout(() => {
        setShowEmailPrefsModal(false);
        setPrefsSuccessMsg("");
      }, 1200);
    } catch (err) {
      setPrefsErrorMsg(err.message || "Failed to save preferences");
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <div className="dating-profile-header">
      <div
        className="dating-profile-header-background"
        style={validatedCover ? { backgroundImage: `url(${validatedCover})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}}
      ></div>
      <div className="dating-profile-header-content">
        <div className="dating-profile-header-avatar-wrapper">
          <div style={{ position: "relative", display: "inline-block" }}>
            <img
              src={displayImage}
              alt="Profile"
              className="dating-profile-header-avatar"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = defaultAvatar;
              }}
              style={{ objectFit: isBusiness ? 'contain' : 'cover', backgroundColor: isBusiness ? '#fff' : 'transparent', border: isBusiness ? '1px solid #e5e7eb' : 'none' }}
            />
            {showImageUpload && onImageChange && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={onImageChange}
                  style={{ display: "none" }}
                />
                <button
                  onClick={handleImageClick}
                  style={{
                    position: "absolute",
                    bottom: "0",
                    right: "0",
                    width: "36px",
                    height: "36px",
                    borderRadius: "50%",
                    backgroundColor: "#EA650A",
                    border: "3px solid white",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                    padding: 0
                  }}
                  title="Change profile picture"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M3 9C3 7.89543 3.89543 7 5 7H9L11 5H13L15 7H19C20.1046 7 21 7.89543 21 9V19C21 20.1046 20.1046 21 19 21H5C3.89543 21 3 20.1046 3 19V9Z"
                      stroke="white"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="12" cy="13" r="3" stroke="white" strokeWidth="2" />
                  </svg>
                </button>
              </>
            )}
          </div>
          <h2 style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            {displayName}
            {isVerifiedBusiness && (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#10B981" title="Verified">
                <path d="M12 2l2.4 2.4 3.4-.6.8 3.3 3 1.7-1.2 3.2 1.2 3.2-3 1.7-.8 3.3-3.4-.6L12 22l-2.4-2.4-3.4.6-.8-3.3-3-1.7 1.2-3.2-1.2-3.2 3-1.7.8-3.3 3.4.6z" />
                <path d="M9 12l2 2 4-4" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </svg>
            )}
          </h2>
        </div>
        <div className="dating-profile-header-actions">
          <button className="dating-profile-edit-btn" onClick={() => navigate('/editProfile')}>
            <img src={editIcon} alt="Edit"></img> Edit Profile
          </button>
          <button
            className="dating-profile-edit-btn"
            onClick={() => {
              setPrefsErrorMsg("");
              setPrefsSuccessMsg("");
              setShowEmailPrefsModal(true);
            }}
            style={{ marginLeft: "10px" }}
            title="Manage Email Preferences"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
              <polyline points="22,6 12,13 2,6"></polyline>
            </svg>
            Email Preferences
          </button>
          <button
            className="dating-profile-edit-btn"
            onClick={() => navigate('/userprofile', { state: { userId: profileData?.originalid || profileData?._id } })}
            style={{ marginLeft: "10px" }}
          >
            Preview Profile
          </button>
          {onCoverImageChange && (
            <div style={{ display: "inline-block" }}>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                onChange={onCoverImageChange}
                style={{ display: "none" }}
              />
              <button
                className="dating-profile-edit-btn"
                onClick={() => coverInputRef.current?.click()}
                style={{ marginLeft: "10px" }}
              >
                Cover Image
              </button>
            </div>
          )}
          {/* {showChangePassword && (
            <button className="dating-profile-password-btn">
              <img src={passwordIcon} alt="Password" /> Change Password
            </button>
          )} */}
        </div>
      </div>

      {showEmailPrefsModal && (
        <div
          className="delete-modal-overlay"
          onClick={() => !savingPrefs && setShowEmailPrefsModal(false)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1100
          }}
        >
          <div
            className="delete-modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: "white",
              borderRadius: "16px",
              padding: "28px",
              maxWidth: "480px",
              width: "90%",
              boxShadow: "0 10px 30px rgba(0, 0, 0, 0.2)",
              position: "relative"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h2
                style={{
                  fontSize: "20px",
                  fontWeight: "700",
                  color: "#16171B",
                  margin: 0,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px"
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#EA650A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                  <polyline points="22,6 12,13 2,6"></polyline>
                </svg>
                Email Preferences
              </h2>
              <button
                onClick={() => !savingPrefs && setShowEmailPrefsModal(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "18px",
                  color: "#9CA3AF",
                  padding: "4px"
                }}
              >
                ✕
              </button>
            </div>

            <p
              style={{
                fontSize: "14px",
                color: "#6B7280",
                lineHeight: "1.5",
                marginBottom: "20px"
              }}
            >
              Choose which emails you would like to receive. Uncheck to opt out of scheduled notifications.
            </p>

            {prefsErrorMsg && (
              <div
                style={{
                  backgroundColor: "#FEE2E2",
                  color: "#DC2626",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  marginBottom: "16px",
                  fontSize: "13px"
                }}
              >
                {prefsErrorMsg}
              </div>
            )}

            {prefsSuccessMsg && (
              <div
                style={{
                  backgroundColor: "#ECFDF5",
                  color: "#059669",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  marginBottom: "16px",
                  fontSize: "13px",
                  fontWeight: "500"
                }}
              >
                ✓ {prefsSuccessMsg}
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginBottom: "24px" }}>
              {/* Option 1: Ask-Share Notifications */}
              <label
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "12px",
                  padding: "12px",
                  borderRadius: "10px",
                  backgroundColor: "#F9FAFB",
                  border: "1px solid #E5E7EB",
                  cursor: "pointer",
                  transition: "background-color 0.2s ease"
                }}
              >
                <input
                  type="checkbox"
                  checked={emailPrefs.askShareNotifications}
                  onChange={(e) =>
                    setEmailPrefs(prev => ({ ...prev, askShareNotifications: e.target.checked }))
                  }
                  style={{
                    width: "18px",
                    height: "18px",
                    accentColor: "#EA650A",
                    cursor: "pointer",
                    marginTop: "2px"
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#1F2937" }}>
                    Ask-Share Notifications
                  </div>
                  <div style={{ fontSize: "12px", color: "#6B7280", marginTop: "2px" }}>
                    Receive periodic email updates and alerts about new posts and community queries.
                  </div>
                </div>
              </label>

              {/* Option 2: Recommended Offers Notifications */}
              <label
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "12px",
                  padding: "12px",
                  borderRadius: "10px",
                  backgroundColor: "#F9FAFB",
                  border: "1px solid #E5E7EB",
                  cursor: "pointer",
                  transition: "background-color 0.2s ease"
                }}
              >
                <input
                  type="checkbox"
                  checked={emailPrefs.recommendedOffers}
                  onChange={(e) =>
                    setEmailPrefs(prev => ({ ...prev, recommendedOffers: e.target.checked }))
                  }
                  style={{
                    width: "18px",
                    height: "18px",
                    accentColor: "#EA650A",
                    cursor: "pointer",
                    marginTop: "2px"
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#1F2937" }}>
                    Recommended Offers Notifications
                  </div>
                  <div style={{ fontSize: "12px", color: "#6B7280", marginTop: "2px" }}>
                    Receive daily exclusive offers and discounts handpicked for you.
                  </div>
                </div>
              </label>

              {/* Option 3: People Near You Notifications */}
              <label
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "12px",
                  padding: "12px",
                  borderRadius: "10px",
                  backgroundColor: "#F9FAFB",
                  border: "1px solid #E5E7EB",
                  cursor: "pointer",
                  transition: "background-color 0.2s ease"
                }}
              >
                <input
                  type="checkbox"
                  checked={emailPrefs.peopleNearYou}
                  onChange={(e) =>
                    setEmailPrefs(prev => ({ ...prev, peopleNearYou: e.target.checked }))
                  }
                  style={{
                    width: "18px",
                    height: "18px",
                    accentColor: "#EA650A",
                    cursor: "pointer",
                    marginTop: "2px"
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#1F2937" }}>
                    People Near You Notifications
                  </div>
                  <div style={{ fontSize: "12px", color: "#6B7280", marginTop: "2px" }}>
                    Receive weekly snapshots of matching professionals in your city and industry.
                  </div>
                </div>
              </label>
            </div>

            <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => setShowEmailPrefsModal(false)}
                disabled={savingPrefs}
                style={{
                  padding: "9px 18px",
                  borderRadius: "8px",
                  border: "1px solid #D1D5DB",
                  backgroundColor: "#FFFFFF",
                  color: "#374151",
                  fontSize: "14px",
                  fontWeight: "500",
                  cursor: "pointer"
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePreferences}
                disabled={savingPrefs}
                style={{
                  padding: "9px 22px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: "#EA650A",
                  color: "#FFFFFF",
                  fontSize: "14px",
                  fontWeight: "600",
                  cursor: savingPrefs ? "not-allowed" : "pointer",
                  opacity: savingPrefs ? 0.7 : 1
                }}
              >
                {savingPrefs ? "Saving..." : "Save Preferences"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
