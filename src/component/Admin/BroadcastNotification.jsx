import React, { useState, useEffect } from "react";
import { Send, Mail, AlertCircle, CheckCircle, Bell, MessageSquare, Users, X, Calendar } from "lucide-react";
import { 
  broadcastNotification,
  broadcastOfferEmail, 
  getIncompleteProfileCount, 
  sendIncompleteProfileSms,
  getGeneralUserCount,
  sendGeneralSmsBroadcast,
  sendTestOfferEmail,
  sendTestGeneralSms,
  sendTestIncompleteSms,
  getTargetedEmailUserCount,
  getIncompleteProfileEmailCount,
  sendIncompleteProfileEmailBroadcast,
  sendTestIncompleteProfileEmail,
  getCompletedProfileEmailCount,
  sendCompletedProfileEmailBroadcast,
  sendTestCompletedProfileEmail,
  getBroadcastMailerSettings,
  saveIncompleteProfileSchedule,
  saveCompletedProfileSchedule,
  saveIncompleteProfileSmsSchedule
} from "../../utils/adminApi";
import { getCookie, getUserProfile } from "../../utils/auth";
import API_BASE_URL from "../../utils/config";

const getDefaultTestEmail = () => {
  try {
    const profile = getUserProfile();
    return getCookie("userEmail") || profile?.email || "";
  } catch (e) {
    return "";
  }
};

const getDefaultTestPhone = () => {
  try {
    const profile = getUserProfile();
    return getCookie("userPhoneNumber") || profile?.phoneNumber || localStorage.getItem("phoneNumber") || "";
  } catch (e) {
    return "";
  }
};

const StatusBanner = ({ error, success }) => {
  if (error)
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 16px", background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 10, color: "#DC2626", marginBottom: 20, fontSize: 14 }}>
        <AlertCircle size={16} style={{ flexShrink: 0 }} /> {error}
      </div>
    );
  if (success)
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 16px", background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 10, color: "#166534", marginBottom: 20, fontSize: 14 }}>
        <CheckCircle size={16} style={{ flexShrink: 0 }} /> {success}
      </div>
    );
  return null;
};

const TestModal = ({ isOpen, onClose, title, label, placeholder, value, onChange, onSubmit, loading, feedback, icon: Icon, buttonText }) => {
  if (!isOpen) return null;

  return (
    <div style={{
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: "rgba(9, 18, 46, 0.6)",
      backdropFilter: "blur(4px)",
      zIndex: 10000,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "20px"
    }}>
      <div style={{
        background: "#ffffff",
        borderRadius: "16px",
        maxWidth: "480px",
        width: "100%",
        padding: "24px",
        boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
        position: "relative"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon size={18} style={{ color: "#3B82F6" }} />
            </div>
            <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: "#09122E", fontFamily: "Basier Square, sans-serif" }}>{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: "none", border: "none", cursor: "pointer", padding: "4px", borderRadius: "50%" }}
          >
            <X size={18} color="#777E90" />
          </button>
        </div>

        {feedback?.message && (
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "10px 14px",
            background: feedback.type === "success" ? "#F0FDF4" : "#FEF2F2",
            border: feedback.type === "success" ? "1px solid #BBF7D0" : "1px solid #FECACA",
            borderRadius: 8,
            color: feedback.type === "success" ? "#166534" : "#DC2626",
            marginBottom: 16,
            fontSize: 13
          }}>
            {feedback.type === "success" ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            {feedback.message}
          </div>
        )}

        <form onSubmit={onSubmit}>
          <div className="form-groups" style={{ marginBottom: "20px" }}>
            <label style={{ fontSize: "13px", fontWeight: "600", color: "#353945", marginBottom: "6px", display: "block" }}>
              {label} <span style={{ color: "#EC7523" }}>*</span>
            </label>
            <input
              type="text"
              className="form-input"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              required
              disabled={loading}
              autoFocus
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px" }}>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                border: "1px solid #DDE2EE",
                background: "#fff",
                color: "#4B5563",
                fontSize: "13px",
                fontWeight: "600",
                cursor: "pointer"
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: "8px 20px",
                borderRadius: "8px",
                border: "none",
                background: "#3B82F6",
                color: "#fff",
                fontSize: "13px",
                fontWeight: "600",
                cursor: loading ? "not-allowed" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                opacity: loading ? 0.7 : 1
              }}
            >
              <Icon size={14} />
              {loading ? "Sending..." : buttonText}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const PasscodeModal = ({ isOpen, onClose, onConfirm, actionTitle = "Broadcast Mailer", requiredPasscode = "5533" }) => {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (passcode.trim() === String(requiredPasscode).trim()) {
      setError("");
      setPasscode("");
      onConfirm();
      onClose();
    } else {
      setError("Incorrect security passcode! Please try again.");
    }
  };

  const handleClose = () => {
    setPasscode("");
    setError("");
    onClose();
  };

  return (
    <div style={{
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: "rgba(9, 18, 46, 0.6)",
      backdropFilter: "blur(4px)",
      zIndex: 10000,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "20px"
    }}>
      <div style={{
        background: "#ffffff",
        borderRadius: "16px",
        maxWidth: "420px",
        width: "100%",
        padding: "24px",
        boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
        position: "relative"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#FEF2F2", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <AlertCircle size={18} style={{ color: "#DC2626" }} />
            </div>
            <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: "#09122E", fontFamily: "Basier Square, sans-serif" }}>Confirm Security Passcode</h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            style={{ background: "none", border: "none", cursor: "pointer", padding: "4px", borderRadius: "50%" }}
          >
            <X size={18} color="#777E90" />
          </button>
        </div>

        <p style={{ fontSize: "13px", color: "#4B5563", marginBottom: "16px", lineHeight: "1.5" }}>
          To authorize <strong>{actionTitle}</strong>, please enter the security passcode.
        </p>

        {error && (
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "10px 14px",
            background: "#FEF2F2",
            border: "1px solid #FECACA",
            borderRadius: 8,
            color: "#DC2626",
            marginBottom: 16,
            fontSize: 13
          }}>
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-groups" style={{ marginBottom: "20px" }}>
            <label style={{ fontSize: "13px", fontWeight: "600", color: "#353945", marginBottom: "6px", display: "block" }}>
              Security Passcode <span style={{ color: "#EC7523" }}>*</span>
            </label>
            <input
              type="password"
              className="form-input"
              value={passcode}
              onChange={(e) => { setPasscode(e.target.value); setError(""); }}
              placeholder="Enter security passcode"
              required
              autoFocus
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px" }}>
            <button
              type="button"
              onClick={handleClose}
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                border: "1px solid #DDE2EE",
                background: "#fff",
                color: "#4B5563",
                fontSize: "13px",
                fontWeight: "600",
                cursor: "pointer"
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                padding: "8px 20px",
                borderRadius: "8px",
                border: "none",
                background: "#DC2626",
                color: "#fff",
                fontSize: "13px",
                fontWeight: "600",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px"
              }}
            >
              Confirm & Send
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Push Notification Section ───────────────────────────────────────────────

function PushSection() {
  const [formData, setFormData] = useState({ title: "", description: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [showPasscodeModal, setShowPasscodeModal] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return setError("Please enter a notification title");
    if (!formData.description.trim()) return setError("Please enter a notification description");
    setShowPasscodeModal(true);
  };

  const executeSend = async () => {
    try {
      setSubmitting(true);
      setError(null);
      setSuccessMsg(null);
      const response = await broadcastNotification({ title: formData.title.trim(), description: formData.description.trim() });
      if (response.success) {
        setSuccessMsg(response.message || "Push notification sent to all users!");
        setFormData({ title: "", description: "" });
        setTimeout(() => setSuccessMsg(null), 5000);
      } else {
        setError(response.message || "Failed to send notification");
      }
    } catch (err) {
      setError(err.message || "Failed to send notification. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ background: "#fff", border: "1px solid #E4E6EB", borderRadius: 14, padding: "28px 32px", marginBottom: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: "#FFF4ED", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Bell size={18} style={{ color: "#EC7523" }} />
        </div>
        <div>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "#09122E", fontFamily: "Basier Square, sans-serif" }}>Push Notification</h3>
          <p style={{ margin: 0, fontSize: 13, color: "#777E90" }}>Send an in-app push notification to all users</p>
        </div>
      </div>

      <div style={{ height: 1, background: "#E4E6EB", margin: "20px 0" }} />

      <StatusBanner error={error} success={successMsg} />

      <form onSubmit={handleSubmit}>
        <div className="form-groups">
          <label>Notification Title <span style={{ color: "#EC7523" }}>*</span></label>
          <input
            type="text"
            className="form-input"
            value={formData.title}
            onChange={(e) => { setFormData({ ...formData, title: e.target.value }); setError(null); }}
            placeholder="e.g. New Feature Available!"
            disabled={submitting}
          />
        </div>
        <div className="form-groups">
          <label>Message <span style={{ color: "#EC7523" }}>*</span></label>
          <textarea
            className="form-input"
            value={formData.description}
            onChange={(e) => { setFormData({ ...formData, description: e.target.value }); setError(null); }}
            placeholder="Enter the notification message..."
            rows={4}
            disabled={submitting}
            style={{ resize: "vertical" }}
          />
        </div>
        <button type="submit" className="btn-primary" disabled={submitting}>
          <Send size={15} />
          {submitting ? "Sending..." : "Send Push Notification"}
        </button>
      </form>

      <PasscodeModal
        isOpen={showPasscodeModal}
        onClose={() => setShowPasscodeModal(false)}
        onConfirm={executeSend}
        actionTitle="Push Notification Broadcast"
      />
    </div>
  );
}

// ─── Offer Email Section ─────────────────────────────────────────────────────

const AGE_OPTIONS = Array.from({ length: 63 }, (_, i) => String(i + 18));

function AgeFilterDropdowns({ minAge, maxAge, onChangeMin, onChangeMax, disabled }) {
  return (
    <>
      <div className="form-groups" style={{ flex: 1, minWidth: 130, marginBottom: 0 }}>
        <label>Min Age (Optional)</label>
        <select
          className="form-input"
          value={minAge}
          onChange={(e) => onChangeMin(e.target.value)}
          disabled={disabled}
        >
          <option value="">Any</option>
          {AGE_OPTIONS.map((age) => (
            <option key={age} value={age}>{age} yrs</option>
          ))}
        </select>
      </div>

      <div className="form-groups" style={{ flex: 1, minWidth: 130, marginBottom: 0 }}>
        <label>Max Age (Optional)</label>
        <select
          className="form-input"
          value={maxAge}
          onChange={(e) => onChangeMax(e.target.value)}
          disabled={disabled}
        >
          <option value="">Any</option>
          {AGE_OPTIONS.map((age) => (
            <option key={age} value={age}>{age} yrs</option>
          ))}
        </select>
      </div>
    </>
  );
}

const DEFAULT_OFFER_EMAIL_TITLE = "Exclusive Offer for Connect India Members 🎉";
const DEFAULT_OFFER_EMAIL_BODY = `<h2 style="margin:0 0 12px;color:#081332;font-size:22px;font-weight:700;">Exclusive Offer Just for You! 🎉</h2>
<p style="margin:0 0 20px;color:#495057;font-size:15px;line-height:1.7;">
  We have an exciting new offer available exclusively for Connect India members. Take advantage of this limited-time benefit today!
</p>
<table width="100%" cellpadding="0" cellspacing="0" style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;margin-bottom:24px;">
  <tr>
    <td style="padding:20px 24px;">
      <p style="margin:0 0 12px;color:#081332;font-weight:600;font-size:14px;">Offer Highlights:</p>
      <ul style="margin:0;padding-left:18px;color:#475569;font-size:14px;line-height:2;">
        <li>Special member-only benefits &amp; savings</li>
        <li>Quick and easy eligibility check</li>
        <li>Valid for a limited time only</li>
      </ul>
    </td>
  </tr>
</table>
<table cellpadding="0" cellspacing="0" border="0" style="margin:24px auto 0;">
  <tr>
    <td align="center" style="border-radius:10px;background:#EC7523;">
      <a href="https://www.connect.in/offers" target="_blank" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;border-radius:10px;">
        Explore on Connect India
      </a>
    </td>
  </tr>
</table>`;

function OfferEmailSection({ savedSettings }) {
  const [formData, setFormData] = useState({
    days: "all",
    minAge: "",
    maxAge: "",
    title: DEFAULT_OFFER_EMAIL_TITLE,
    description: DEFAULT_OFFER_EMAIL_BODY,
  });
  const [useTemplate, setUseTemplate] = useState(true);

  useEffect(() => {
    if (savedSettings) {
      setFormData((prev) => ({
        days: savedSettings.days || prev.days || "all",
        minAge: savedSettings.minAge !== undefined ? String(savedSettings.minAge || "") : prev.minAge,
        maxAge: savedSettings.maxAge !== undefined ? String(savedSettings.maxAge || "") : prev.maxAge,
        title: savedSettings.title ? savedSettings.title : prev.title,
        description: savedSettings.description ? savedSettings.description : prev.description,
      }));
      if (savedSettings.useTemplate !== undefined) {
        setUseTemplate(Boolean(savedSettings.useTemplate));
      }
    }
  }, [savedSettings]);
  const [userCount, setUserCount] = useState(0);
  const [loadingCount, setLoadingCount] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Test Mail states
  const [showTestModal, setShowTestModal] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [sendingTest, setSendingTest] = useState(false);
  const [testFeedback, setTestFeedback] = useState({ type: "", message: "" });

  const handleOpenTestModal = () => {
    if (!formData.title.trim()) return setError("Please enter an offer title first to send a test mail");
    if (!formData.description.trim()) return setError("Please enter an offer description first to send a test mail");
    setTestEmail(getDefaultTestEmail());
    setTestFeedback({ type: "", message: "" });
    setShowTestModal(true);
  };

  const handleSendTestMail = async (e) => {
    e.preventDefault();
    if (!testEmail.trim()) return;
    try {
      setSendingTest(true);
      setTestFeedback({ type: "", message: "" });
      const response = await sendTestOfferEmail({
        email: testEmail.trim(),
        title: formData.title.trim(),
        description: formData.description.trim(),
        useTemplate
      });
      if (response.success) {
        setTestFeedback({ type: "success", message: "Test mail sent successfully to " + testEmail });
        setTimeout(() => setShowTestModal(false), 2000);
      } else {
        setTestFeedback({ type: "error", message: response.message || "Failed to send test mail" });
      }
    } catch (err) {
      setTestFeedback({ type: "error", message: err.message || "Failed to send test mail" });
    } finally {
      setSendingTest(false);
    }
  };

  useEffect(() => {
    const fetchCount = async () => {
      try {
        setLoadingCount(true);
        const response = await getTargetedEmailUserCount(formData.days, formData.minAge, formData.maxAge);
        if (response.success) {
          setUserCount(response.data.count);
        }
      } catch (err) {
        console.error("Error fetching offer email user count:", err);
      } finally {
        setLoadingCount(false);
      }
    };
    fetchCount();
  }, [formData.days, formData.minAge, formData.maxAge]);

  const [showPasscodeModal, setShowPasscodeModal] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.minAge && formData.maxAge && Number(formData.minAge) > Number(formData.maxAge)) {
      return setError("Min Age cannot be greater than Max Age");
    }
    if (!formData.title.trim()) return setError("Please enter an offer title");
    if (!formData.description.trim()) return setError("Please enter the offer description");
    if (userCount === 0) return setError("No users match the selected criteria");
    setShowPasscodeModal(true);
  };

  const executeSend = async () => {
    try {
      setSubmitting(true);
      setError(null);
      setSuccessMsg(null);
      const response = await broadcastOfferEmail({
        title: formData.title.trim(),
        description: formData.description.trim(),
        days: formData.days,
        minAge: formData.minAge,
        maxAge: formData.maxAge,
        useTemplate
      });
      if (response.success) {
        const { sent = 0, skipped = 0 } = response.data || {};
        setSuccessMsg(`Offer email sent to ${sent} user${sent !== 1 ? "s" : ""}${skipped > 0 ? ` (${skipped} skipped — no email on file)` : ""}.`);
        setTimeout(() => setSuccessMsg(null), 8000);
      } else {
        setError(response.message || "Failed to send offer email");
      }
    } catch (err) {
      setError(err.message || "Failed to send offer email. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ background: "#fff", border: "1px solid #E4E6EB", borderRadius: 14, padding: "28px 32px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Mail size={18} style={{ color: "#3B82F6" }} />
        </div>
        <div>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "#09122E", fontFamily: "Basier Square, sans-serif" }}>Broadcast Offer Email</h3>
          <p style={{ margin: 0, fontSize: 13, color: "#777E90" }}>Send a promotional offer email to active users based on recent activity</p>
        </div>
      </div>

      <div style={{ height: 1, background: "#E4E6EB", margin: "20px 0" }} />

      <StatusBanner error={error} success={successMsg} />

      <form onSubmit={handleSubmit}>
        <div style={{ display: "flex", gap: 16, marginBottom: 20, flexWrap: "wrap" }}>
          <div className="form-groups" style={{ flex: 1, minWidth: 170, marginBottom: 0 }}>
            <label>Active Users Window</label>
            <select
              className="form-input"
              value={formData.days}
              onChange={(e) => setFormData({ ...formData, days: e.target.value })}
              disabled={submitting}
            >
              <option value="7">Active in last 7 days</option>
              <option value="15">Active in last 15 days</option>
              <option value="30">Active in last 30 days</option>
              <option value="45">Active in last 45 days</option>
              <option value="all">All Users (Any time)</option>
            </select>
          </div>

          <AgeFilterDropdowns
            minAge={formData.minAge}
            maxAge={formData.maxAge}
            onChangeMin={(val) => setFormData({ ...formData, minAge: val })}
            onChangeMax={(val) => setFormData({ ...formData, maxAge: val })}
            disabled={submitting}
          />
          
          <div style={{ flex: 1, minWidth: 150, background: "#F8FAFC", borderRadius: 10, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, border: "1px solid #E2E8F0" }}>
            <div style={{ background: "#fff", width: 32, height: 32, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}>
              <Users size={16} style={{ color: "#64748B" }} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 11, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.5px", fontWeight: 600 }}>Target Users</p>
              <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0F172A" }}>
                {loadingCount ? "..." : userCount}
              </p>
            </div>
          </div>
        </div>

        <div className="form-groups">
          <label>Offer Title / Subject <span style={{ color: "#EC7523" }}>*</span></label>
          <input
            type="text"
            className="form-input"
            value={formData.title}
            onChange={(e) => { setFormData({ ...formData, title: e.target.value }); setError(null); }}
            placeholder="e.g. Exclusive HDFC Credit Card Offer for Connect Members"
            disabled={submitting}
          />
        </div>
        <div className="form-groups">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <label style={{ margin: 0 }}>Offer Description (HTML or Plain Text) <span style={{ color: "#EC7523" }}>*</span></label>
            <button
              type="button"
              onClick={() => {
                setFormData((prev) => ({
                  ...prev,
                  title: DEFAULT_OFFER_EMAIL_TITLE,
                  description: DEFAULT_OFFER_EMAIL_BODY,
                }));
                setError(null);
              }}
              style={{
                background: "none",
                border: "none",
                color: "#3B82F6",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
                padding: 0,
              }}
            >
              Reset to Default Template
            </button>
          </div>
          <textarea
            className="form-input"
            value={formData.description}
            onChange={(e) => { setFormData({ ...formData, description: e.target.value }); setError(null); }}
            placeholder="Describe the offer details — benefits, eligibility, how to apply..."
            rows={7}
            disabled={submitting}
            style={{ resize: "vertical", fontFamily: "monospace", fontSize: 12 }}
          />
        </div>

        <div style={{ marginBottom: 18 }}>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              fontSize: 13.5,
              fontWeight: 600,
              color: "#1E293B",
              cursor: submitting ? "not-allowed" : "pointer",
              userSelect: "none",
            }}
          >
            <input
              type="checkbox"
              checked={useTemplate}
              onChange={(e) => setUseTemplate(e.target.checked)}
              disabled={submitting}
              style={{ width: 16, height: 16, accentColor: "#EA650A", cursor: "pointer" }}
            />
            <span>Include Original Connect Template (Header, Branding &amp; Footer)</span>
          </label>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <button type="submit" className="btn-primary" disabled={submitting || userCount === 0} style={{ background: "#3B82F6" }}
            onMouseEnter={e => { if (!submitting && userCount > 0) e.currentTarget.style.background = "#2563EB"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "#3B82F6"; }}>
            <Mail size={15} />
            {submitting ? "Sending Emails..." : "Send Offer Email"}
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleOpenTestModal}
            disabled={submitting}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              borderRadius: 8,
              border: "1px solid #3B82F6",
              background: "#EFF6FF",
              color: "#3B82F6",
              fontWeight: 600,
              fontSize: 14,
              cursor: "pointer",
              transition: "all 0.2s"
            }}
            onMouseEnter={e => { e.currentTarget.style.background = "#DBEAFE"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "#EFF6FF"; }}
          >
            <Send size={15} />
            Test Mail
          </button>
        </div>
      </form>

      <TestModal
        isOpen={showTestModal}
        onClose={() => setShowTestModal(false)}
        title="Send Test Offer Mail"
        label="Test Email Address"
        placeholder="e.g. admin@connect.in"
        value={testEmail}
        onChange={setTestEmail}
        onSubmit={handleSendTestMail}
        loading={sendingTest}
        feedback={testFeedback}
        icon={Mail}
        buttonText="Send Test Email"
      />

      <PasscodeModal
        isOpen={showPasscodeModal}
        onClose={() => setShowPasscodeModal(false)}
        onConfirm={executeSend}
        actionTitle="Broadcast Offer Email"
        requiredPasscode="5533"
      />
    </div>
  );
}

const SCHEDULE_DAYS = [
  { label: "Mon", value: 1 },
  { label: "Tue", value: 2 },
  { label: "Wed", value: 3 },
  { label: "Thu", value: 4 },
  { label: "Fri", value: 5 },
  { label: "Sat", value: 6 },
  { label: "Sun", value: 0 },
];

const SCHEDULE_TIME_OPTIONS = Array.from({ length: 30 }, (_, idx) => {
  const totalMins = 8 * 60 + idx * 30; // 08:00 AM to 10:30 PM IST
  const h24 = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const value = `${String(h24).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const label = `${String(h12).padStart(2, "0")}:${String(mins).padStart(2, "0")} ${period}`;
  return { value, label };
});

function SchedulePanel({
  title = "Schedule Mailer",
  subtitle = "Choose days and time to automatically send this mailer.",
  daysOfWeek,
  onToggleDay,
  sendTime,
  onChangeTime,
}) {
  return (
    <div
      style={{
        background: "#FFFBF5",
        border: "1px solid #FED7AA",
        borderRadius: 12,
        padding: "16px 18px",
        marginBottom: 20,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        <Calendar size={17} style={{ color: "#EA650A" }} />
        <span style={{ fontSize: 14, fontWeight: 700, color: "#09122E" }}>
          {title}
        </span>
        <span style={{ fontSize: 12.5, color: "#64748B" }}>
          {subtitle}
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 320px" }}>
          <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#09122E", marginBottom: 8 }}>
            Days <span style={{ color: "#EA650A" }}>*</span>
          </label>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            {SCHEDULE_DAYS.map((d) => {
              const checked = daysOfWeek.includes(d.value);
              return (
                <label
                  key={d.value}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 13,
                    fontWeight: 500,
                    color: "#1E293B",
                    cursor: "pointer",
                    userSelect: "none",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleDay(d.value)}
                    style={{ width: 15, height: 15, accentColor: "#EA650A", cursor: "pointer" }}
                  />
                  <span>{d.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div style={{ minWidth: 160, borderLeft: "1px solid #FDE68A", paddingLeft: 16 }}>
          <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#09122E", marginBottom: 8 }}>
            Time <span style={{ color: "#EA650A" }}>*</span>
          </label>
          <select
            value={sendTime}
            onChange={(e) => onChangeTime(e.target.value)}
            style={{
              width: "100%",
              padding: "8px 12px",
              borderRadius: 8,
              border: "1px solid #CBD5E1",
              background: "#FFFFFF",
              fontSize: 13.5,
              fontWeight: 600,
              color: "#0F172A",
              cursor: "pointer",
              outline: "none",
            }}
          >
            {SCHEDULE_TIME_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

const OTP_VERIFIED_STAGE_OPTION = {
  value: "otp_verified",
  label: "Just Done OTP Verification",
  smsHint: "Users who have only completed OTP verification (Step 1) and no other stage yet",
};

// ─── Incomplete Profile Whatsapp Notification Section ───────────────────────────
function IncompleteProfileSmsSection({ savedSettings }) {
  const stageOptions = [OTP_VERIFIED_STAGE_OPTION, ...INCOMPLETE_EMAIL_STAGE_OPTIONS];
  const initialStage = stageOptions[0];
  const [formData, setFormData] = useState({ stage: initialStage.value, days: "all" });
  const [userCount, setUserCount] = useState(0);
  const [loadingCount, setLoadingCount] = useState(false);

  const [scheduleMap, setScheduleMap] = useState({});
  const [scheduleDaysOfWeek, setScheduleDaysOfWeek] = useState([]);
  const [scheduleSendTime, setScheduleSendTime] = useState("10:00");
  const [savingSchedule, setSavingSchedule] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Test Whatsapp states
  const [showTestModal, setShowTestModal] = useState(false);
  const [testPhone, setTestPhone] = useState("");
  const [sendingTest, setSendingTest] = useState(false);
  const [testFeedback, setTestFeedback] = useState({ type: "", message: "" });

  const activeStageMeta = stageOptions.find(o => o.value === formData.stage) || stageOptions[0];

  useEffect(() => {
    if (savedSettings && typeof savedSettings === "object") {
      setScheduleMap(savedSettings);
      const stageCfg = savedSettings[formData.stage];
      if (stageCfg) {
        if (stageCfg.days) setFormData((prev) => ({ ...prev, days: stageCfg.days }));
        if (stageCfg.schedule) {
          setScheduleDaysOfWeek(Array.isArray(stageCfg.schedule.daysOfWeek) ? stageCfg.schedule.daysOfWeek : []);
          setScheduleSendTime(stageCfg.schedule.sendTime || "10:00");
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedSettings]);

  const handleStageChange = (newStage) => {
    const savedStageCfg = scheduleMap?.[newStage];
    setFormData((prev) => ({
      ...prev,
      stage: newStage,
      days: savedStageCfg?.days || prev.days,
    }));
    setScheduleDaysOfWeek(Array.isArray(savedStageCfg?.schedule?.daysOfWeek) ? savedStageCfg.schedule.daysOfWeek : []);
    setScheduleSendTime(savedStageCfg?.schedule?.sendTime || "10:00");
    setError(null);
    setSuccessMsg(null);
  };

  const handleToggleScheduleDay = (dayVal) => {
    setScheduleDaysOfWeek((prev) =>
      prev.includes(dayVal) ? prev.filter((d) => d !== dayVal) : [...prev, dayVal]
    );
  };

  const handleSaveSchedule = async () => {
    try {
      setSavingSchedule(true);
      setError(null);
      setSuccessMsg(null);
      const res = await saveIncompleteProfileSmsSchedule({
        stage: formData.stage,
        days: formData.days,
        schedule: {
          isEnabled: scheduleDaysOfWeek.length > 0,
          daysOfWeek: scheduleDaysOfWeek,
          sendTime: scheduleSendTime,
        },
      });
      if (res.success) {
        if (res.data?.settings?.incompleteProfileSms) {
          setScheduleMap(res.data.settings.incompleteProfileSms);
        }
        setSuccessMsg(
          scheduleDaysOfWeek.length > 0
            ? `Notification schedule saved for "${activeStageMeta.label}".`
            : `Notification schedule cleared for "${activeStageMeta.label}".`
        );
        setTimeout(() => setSuccessMsg(null), 6000);
      } else {
        setError(res.message || "Failed to save schedule");
      }
    } catch (err) {
      setError(err.message || "Failed to save schedule");
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleOpenTestModal = () => {
    setTestPhone(getDefaultTestPhone());
    setTestFeedback({ type: "", message: "" });
    setShowTestModal(true);
  };

  const handleSendTestSms = async (e) => {
    e.preventDefault();
    if (!testPhone.trim()) return;
    try {
      setSendingTest(true);
      setTestFeedback({ type: "", message: "" });
      const response = await sendTestIncompleteSms({
        phoneNumber: testPhone.trim()
      });
      if (response.success) {
        setTestFeedback({ type: "success", message: "Test Whatsapp sent successfully to " + testPhone });
        setTimeout(() => setShowTestModal(false), 2000);
      } else {
        setTestFeedback({ type: "error", message: response.message || "Failed to send test Whatsapp" });
      }
    } catch (err) {
      setTestFeedback({ type: "error", message: err.message || "Failed to send test Whatsapp" });
    } finally {
      setSendingTest(false);
    }
  };

  useEffect(() => {
    const fetchCount = async () => {
      try {
        setLoadingCount(true);
        const response = await getIncompleteProfileCount(formData.days, formData.stage);
        if (response.success) {
          setUserCount(response.data.count);
        }
      } catch (err) {
        console.error("Error fetching incomplete profile count:", err);
      } finally {
        setLoadingCount(false);
      }
    };
    fetchCount();
  }, [formData.days, formData.stage]);

  const [showPasscodeModal, setShowPasscodeModal] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (userCount === 0) return setError("No users match the selected criteria");
    setShowPasscodeModal(true);
  };

  const executeSend = async () => {
    try {
      setSubmitting(true);
      setError(null);
      setSuccessMsg(null);
      const response = await sendIncompleteProfileSms({
        days: formData.days,
        stage: formData.stage
      });
      if (response.success) {
        setSuccessMsg(`Whatsapp notification initiated to ${response.data?.sent || userCount} users!`);
        setTimeout(() => setSuccessMsg(null), 8000);
      } else {
        setError(response.message || "Failed to send Whatsapp notification");
      }
    } catch (err) {
      setError(err.message || "Failed to send Whatsapp notification. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ background: "#fff", border: "1px solid #86EFAC", borderRadius: 14, padding: "28px 32px", marginBottom: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: "#F5F3FF", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <MessageSquare size={18} style={{ color: "#7C3AED" }} />
        </div>
        <div>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "#09122E", fontFamily: "Basier Square, sans-serif" }}>Incomplete Profile Whatsapp Notification</h3>
          <p style={{ margin: 0, fontSize: 13, color: "#777E90" }}>Send a Whatsapp reminder to users by onboarding completion stage</p>
        </div>
      </div>

      <div style={{ height: 1, background: "#E4E6EB", margin: "20px 0" }} />

      <StatusBanner error={error} success={successMsg} />

      <form onSubmit={handleSubmit}>
        <div style={{ display: "flex", gap: 20, marginBottom: 20, flexWrap: "wrap" }}>
          <div className="form-groups" style={{ flex: 2, minWidth: 220, marginBottom: 0 }}>
            <label>Target User Stage <span style={{ color: "#EC7523" }}>*</span></label>
            <select
              className="form-input"
              value={formData.stage}
              onChange={(e) => handleStageChange(e.target.value)}
              disabled={submitting}
            >
              {stageOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <p style={{ margin: "6px 0 0 0", fontSize: 12, color: "#64748B" }}>
              {activeStageMeta.smsHint || activeStageMeta.hint}
            </p>
          </div>

          <div className="form-groups" style={{ flex: 1, minWidth: 180, marginBottom: 0 }}>
            <label>Active Users Window</label>
            <select
              className="form-input"
              value={formData.days}
              onChange={(e) => setFormData({ ...formData, days: e.target.value })}
              disabled={submitting}
            >
              <option value="7">Active in last 7 days</option>
              <option value="15">Active in last 15 days</option>
              <option value="30">Active in last 30 days</option>
              <option value="45">Active in last 45 days</option>
              <option value="all">All Users (Any time)</option>
            </select>
          </div>

          <div style={{ flex: 1, minWidth: 160, background: "#F8FAFC", borderRadius: 10, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, border: "1px solid #E2E8F0" }}>
            <div style={{ background: "#fff", width: 32, height: 32, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}>
              <Users size={16} style={{ color: "#64748B" }} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 11, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.5px", fontWeight: 600 }}>Target Users</p>
              <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0F172A" }}>
                {loadingCount ? "..." : userCount}
              </p>
            </div>
          </div>
        </div>

        <SchedulePanel
          title="Schedule Notification"
          subtitle="Choose days and time to automatically send this notification."
          daysOfWeek={scheduleDaysOfWeek}
          onToggleDay={handleToggleScheduleDay}
          sendTime={scheduleSendTime}
          onChangeTime={setScheduleSendTime}
        />

        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <button
            type="submit"
            className="btn-primary"
            disabled={submitting || userCount === 0}
            style={{ background: "#BBF7D0", color: "#14532D", border: "1px solid #86EFAC" }}
            onMouseEnter={e => { if (!submitting && userCount > 0) e.currentTarget.style.background = "#86EFAC"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "#BBF7D0"; }}
          >
            <Send size={15} />
            {submitting ? "Sending Whatsapp..." : "Send Whatsapp Notification"}
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleOpenTestModal}
            disabled={submitting}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              borderRadius: 8,
              border: "1px solid #7C3AED",
              background: "#F5F3FF",
              color: "#7C3AED",
              fontWeight: 600,
              fontSize: 14,
              cursor: "pointer",
              transition: "all 0.2s"
            }}
            onMouseEnter={e => { e.currentTarget.style.background = "#EDE9FE"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "#F5F3FF"; }}
          >
            <MessageSquare size={15} />
            Test Whatsapp
          </button>

          <button
            type="button"
            onClick={handleSaveSchedule}
            disabled={savingSchedule || submitting}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 20px",
              borderRadius: 8,
              border: "none",
              background: "#7C3AED",
              color: "#FFFFFF",
              fontWeight: 600,
              fontSize: 14,
              cursor: savingSchedule ? "not-allowed" : "pointer",
              opacity: savingSchedule ? 0.75 : 1,
              transition: "background 0.2s",
            }}
            onMouseEnter={e => { if (!savingSchedule) e.currentTarget.style.background = "#6D28D9"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "#7C3AED"; }}
          >
            <Calendar size={15} />
            {savingSchedule ? "Saving..." : "Schedule"}
          </button>
        </div>
      </form>

      <TestModal
        isOpen={showTestModal}
        onClose={() => setShowTestModal(false)}
        title="Send Test Incomplete Profile Whatsapp"
        label="Test Mobile Number"
        placeholder="e.g. 9876543210"
        value={testPhone}
        onChange={setTestPhone}
        onSubmit={handleSendTestSms}
        loading={sendingTest}
        feedback={testFeedback}
        icon={MessageSquare}
        buttonText="Send Test Whatsapp"
      />

      <PasscodeModal
        isOpen={showPasscodeModal}
        onClose={() => setShowPasscodeModal(false)}
        onConfirm={executeSend}
        actionTitle={`Incomplete Profile Whatsapp Notification (${activeStageMeta.label})`}
        requiredPasscode="5533"
      />
    </div>
  );
}

// ─── General SMS Broadcast Section ───────────────────────────────────────────

function GeneralSmsSection() {
  const [formData, setFormData] = useState({ days: "all", minAge: "", maxAge: "", message: "", templateId: "" });
  const [userCount, setUserCount] = useState(0);
  const [loadingCount, setLoadingCount] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Test SMS states
  const [showTestModal, setShowTestModal] = useState(false);
  const [testPhone, setTestPhone] = useState("");
  const [sendingTest, setSendingTest] = useState(false);
  const [testFeedback, setTestFeedback] = useState({ type: "", message: "" });

  const handleOpenTestModal = () => {
    if (!formData.message.trim() && !formData.templateId.trim()) {
      return setError("Please enter an SMS message or Template ID first to send a test SMS");
    }
    setTestPhone(getDefaultTestPhone());
    setTestFeedback({ type: "", message: "" });
    setShowTestModal(true);
  };

  const handleSendTestSms = async (e) => {
    e.preventDefault();
    if (!testPhone.trim()) return;
    try {
      setSendingTest(true);
      setTestFeedback({ type: "", message: "" });
      const response = await sendTestGeneralSms({
        phoneNumber: testPhone.trim(),
        message: formData.message.trim(),
        templateId: formData.templateId.trim()
      });
      if (response.success) {
        setTestFeedback({ type: "success", message: "Test Whatsapp sent successfully to " + testPhone });
        setTimeout(() => setShowTestModal(false), 2000);
      } else {
        setTestFeedback({ type: "error", message: response.message || "Failed to send test Whatsapp" });
      }
    } catch (err) {
      setTestFeedback({ type: "error", message: err.message || "Failed to send test Whatsapp" });
    } finally {
      setSendingTest(false);
    }
  };

  useEffect(() => {
    const fetchCount = async () => {
      try {
        setLoadingCount(true);
        const response = await getGeneralUserCount(formData.days, formData.minAge, formData.maxAge);
        if (response.success) {
          setUserCount(response.data.count);
        }
      } catch (err) {
        console.error("Error fetching user count:", err);
      } finally {
        setLoadingCount(false);
      }
    };
    fetchCount();
  }, [formData.days, formData.minAge, formData.maxAge]);

  const [showPasscodeModal, setShowPasscodeModal] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.minAge && formData.maxAge && Number(formData.minAge) > Number(formData.maxAge)) {
      return setError("Min Age cannot be greater than Max Age");
    }
    if (!formData.message.trim() && !formData.templateId.trim()) {
      return setError("Please enter either an SMS message or a Template ID");
    }
    if (userCount === 0) return setError("No users match the selected criteria");
    setShowPasscodeModal(true);
  };

  const executeSend = async () => {
    try {
      setSubmitting(true);
      setError(null);
      setSuccessMsg(null);
      const response = await sendGeneralSmsBroadcast({
        days: formData.days,
        minAge: formData.minAge,
        maxAge: formData.maxAge,
        message: formData.message.trim(),
        templateId: formData.templateId.trim()
      });
      if (response.success) {
        setSuccessMsg(`SMS broadcast initiated to ${response.data.sent} users!`);
        setFormData({ ...formData, message: "", templateId: "" });
        setTimeout(() => setSuccessMsg(null), 8000);
      } else {
        setError(response.message || "Failed to send SMS broadcast");
      }
    } catch (err) {
      setError(err.message || "Failed to send SMS broadcast. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ background: "#fff", border: "1px solid #86EFAC", borderRadius: 14, padding: "28px 32px", marginBottom: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: "#FDF2F8", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <MessageSquare size={18} style={{ color: "#DB2777" }} />
        </div>
        <div>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "#09122E", fontFamily: "Basier Square, sans-serif" }}>General Whatsapp Notification</h3>
          <p style={{ margin: 0, fontSize: 13, color: "#777E90" }}>Send a Whatsapp notification to active users based on their recent activity</p>
        </div>
      </div>

      <div style={{ height: 1, background: "#E4E6EB", margin: "20px 0" }} />

      <StatusBanner error={error} success={successMsg} />

      <form onSubmit={handleSubmit}>
        <div style={{ display: "flex", gap: 16, marginBottom: 20, flexWrap: "wrap" }}>
          <div className="form-groups" style={{ flex: 1, minWidth: 170, marginBottom: 0 }}>
            <label>Active Users Window</label>
            <select
              className="form-input"
              value={formData.days}
              onChange={(e) => setFormData({ ...formData, days: e.target.value })}
              disabled={submitting}
            >
              <option value="7">Active in last 7 days</option>
              <option value="15">Active in last 15 days</option>
              <option value="30">Active in last 30 days</option>
              <option value="45">Active in last 45 days</option>
              <option value="all">All Users (Any time)</option>
            </select>
          </div>

          <AgeFilterDropdowns
            minAge={formData.minAge}
            maxAge={formData.maxAge}
            onChangeMin={(val) => setFormData({ ...formData, minAge: val })}
            onChangeMax={(val) => setFormData({ ...formData, maxAge: val })}
            disabled={submitting}
          />
          
          <div style={{ flex: 1, minWidth: 150, background: "#F8FAFC", borderRadius: 10, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, border: "1px solid #E2E8F0" }}>
            <div style={{ background: "#fff", width: 32, height: 32, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}>
              <Users size={16} style={{ color: "#64748B" }} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 11, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.5px", fontWeight: 600 }}>Target Users</p>
              <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0F172A" }}>
                {loadingCount ? "..." : userCount}
              </p>
            </div>
          </div>
        </div>

        <div className="form-groups">
          <label>Whatsapp Message</label>
          <textarea
            className="form-input"
            value={formData.message}
            onChange={(e) => { setFormData({ ...formData, message: e.target.value }); setError(null); }}
            placeholder="Enter your Whatsapp message here..."
            rows={3}
            disabled={submitting}
            style={{ resize: "vertical" }}
          />
          <p style={{ margin: "4px 0 0 0", fontSize: 11, color: "#94A3B8" }}>
            Optional if using a Template ID. Use <code>{"{{name}}"}</code> for personalization.
          </p>
        </div>

        <div className="form-groups">
          <label>Template ID (DLT)</label>
          <input
            type="text"
            className="form-input"
            value={formData.templateId}
            onChange={(e) => setFormData({ ...formData, templateId: e.target.value })}
            placeholder="e.g. 1207161850123456789"
            disabled={submitting}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <button
            type="submit"
            className="btn-primary"
            disabled={submitting || userCount === 0}
            style={{ background: "#BBF7D0", color: "#14532D", border: "1px solid #86EFAC" }}
            onMouseEnter={e => { if (!submitting && userCount > 0) e.currentTarget.style.background = "#86EFAC"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "#BBF7D0"; }}
          >
            <Send size={15} />
            {submitting ? "Sending Whatsapp..." : "Send Whatsapp Notification"}
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleOpenTestModal}
            disabled={submitting}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              borderRadius: 8,
              border: "1px solid #DB2777",
              background: "#FDF2F8",
              color: "#DB2777",
              fontWeight: 600,
              fontSize: 14,
              cursor: "pointer",
              transition: "all 0.2s"
            }}
            onMouseEnter={e => { e.currentTarget.style.background = "#FCE7F3"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "#FDF2F8"; }}
          >
            <MessageSquare size={15} />
            Test Whatsapp
          </button>
        </div>
      </form>

      <TestModal
        isOpen={showTestModal}
        onClose={() => setShowTestModal(false)}
        title="Send Test General Whatsapp"
        label="Test Mobile Number"
        placeholder="e.g. 9876543210"
        value={testPhone}
        onChange={setTestPhone}
        onSubmit={handleSendTestSms}
        loading={sendingTest}
        feedback={testFeedback}
        icon={MessageSquare}
        buttonText="Send Test Whatsapp"
      />

      <PasscodeModal
        isOpen={showPasscodeModal}
        onClose={() => setShowPasscodeModal(false)}
        onConfirm={executeSend}
        actionTitle="General Whatsapp Notification"
      />
    </div>
  );
}

// ─── Incomplete Profile Email Section ─────────────────────────────────────────

const INCOMPLETE_EMAIL_STAGE_OPTIONS = [
  {
    value: "email_verified",
    label: "Just Done Email Verification",
    hint: "Verified email users (Step 2) who haven't completed their basic profile (Step 3) yet — matches Admin Dashboard",
    defaultSubject: "Welcome! Complete Your Basic Profile on Connect India 🚀",
    defaultBody: `<h2 style="margin:0 0 8px;color:#081332;font-size:22px;font-weight:700;">Your email is verified! 🎉</h2>
<p style="margin:0 0 20px;color:#495057;font-size:15px;line-height:1.7;">
  Thanks for verifying your email on Connect India. You're just one quick step away — add your basic profile details so professionals and businesses in your city can start discovering you.
</p>
<table width="100%" cellpadding="0" cellspacing="0" style="background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;margin-bottom:24px;">
  <tr>
    <td style="padding:20px 24px;">
      <p style="margin:0 0 12px;color:#081332;font-weight:600;font-size:14px;">Quick steps to set up your basic profile:</p>
      <ul style="margin:0;padding-left:18px;color:#6b7280;font-size:14px;line-height:2;">
        <li>Add your Full Name or Business Name</li>
        <li>Choose your City &amp; Pincode</li>
        <li>Select your Industry &amp; Current Role</li>
      </ul>
    </td>
  </tr>
</table>`
  },
  {
    value: "basic_profile",
    label: "Just Done Basic Profile",
    hint: "Verified users who completed basic profile but haven't finished their full profile",
    smsHint: "Users who completed basic profile (Step 3) but haven't finished their full profile (Step 4)",
    defaultSubject: "Great Start, {name}! Finish Your Connect India Profile ✨",
    defaultBody: `<h2 style="margin:0 0 8px;color:#081332;font-size:22px;font-weight:700;">You're almost there, {name}! ✨</h2>
<p style="margin:0 0 20px;color:#495057;font-size:15px;line-height:1.7;">
  Great job completing your basic profile on Connect India! Take a moment to finish the remaining details and unlock 3x higher visibility, tailored network matches, and Ask &amp; Share recommendations.
</p>
<table width="100%" cellpadding="0" cellspacing="0" style="background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;margin-bottom:24px;">
  <tr>
    <td style="padding:20px 24px;">
      <p style="margin:0 0 12px;color:#081332;font-weight:600;font-size:14px;">Complete these final details:</p>
      <ul style="margin:0;padding-left:18px;color:#6b7280;font-size:14px;line-height:2;">
        <li>Upload a professional Profile Photo</li>
        <li>Add your Position &amp; Company details</li>
        <li>Select your Hobbies, Interests &amp; Skills</li>
      </ul>
    </td>
  </tr>
</table>`
  },
  {
    value: "incomplete_profile",
    label: "Incomplete Profile (All)",
    hint: "All verified users whose full profile is currently incomplete",
    smsHint: "All users whose full profile (Step 4) is currently incomplete",
    defaultSubject: "Action Required: Complete your Connect India profile! 🚀",
    defaultBody: `<h2 style="margin:0 0 8px;color:#081332;font-size:22px;font-weight:700;">Complete your profile, {name}! 🚀</h2>
<p style="margin:0 0 20px;color:#495057;font-size:15px;line-height:1.7;">
  We noticed that your profile is incomplete. Completing your profile helps you gain 3x more professional visibility, connect with people in your industry, and get discovered by top companies.
</p>
<table width="100%" cellpadding="0" cellspacing="0" style="background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;margin-bottom:24px;">
  <tr>
    <td style="padding:20px 24px;">
      <p style="margin:0 0 12px;color:#081332;font-weight:600;font-size:14px;">Here is what's missing on your profile:</p>
      <ul style="margin:0;padding-left:18px;color:#6b7280;font-size:14px;line-height:2;">
        <li>Add a professional Profile Image</li>
        <li>Select your City &amp; Industry</li>
        <li>Add your current Position &amp; Company</li>
        <li>Specify your Hobbies, Interests, &amp; Skills</li>
      </ul>
    </td>
  </tr>
</table>`
  }
];

function IncompleteProfileEmailSection({ savedSettings }) {
  const initialStage = INCOMPLETE_EMAIL_STAGE_OPTIONS[0];
  const [stage, setStage] = useState(initialStage.value);
  const [days, setDays] = useState("all");
  const [subject, setSubject] = useState(initialStage.defaultSubject);
  const [htmlContent, setHtmlContent] = useState(initialStage.defaultBody);
  const [userCount, setUserCount] = useState(0);
  const [loadingCount, setLoadingCount] = useState(false);

  const [scheduleMap, setScheduleMap] = useState({});
  const [scheduleDaysOfWeek, setScheduleDaysOfWeek] = useState([]);
  const [scheduleSendTime, setScheduleSendTime] = useState("10:00");
  const [savingSchedule, setSavingSchedule] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const [showPasscodeModal, setShowPasscodeModal] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [sendingTest, setSendingTest] = useState(false);
  const [testFeedback, setTestFeedback] = useState({ type: "", message: "" });

  const activeStageMeta = INCOMPLETE_EMAIL_STAGE_OPTIONS.find(o => o.value === stage) || INCOMPLETE_EMAIL_STAGE_OPTIONS[0];

  useEffect(() => {
    if (savedSettings && typeof savedSettings === "object") {
      setScheduleMap(savedSettings);
      const stageCfg = savedSettings[stage];
      if (stageCfg) {
        if (stageCfg.subject) setSubject(stageCfg.subject);
        if (stageCfg.htmlContent) setHtmlContent(stageCfg.htmlContent);
        if (stageCfg.days) setDays(stageCfg.days);
        if (stageCfg.schedule) {
          setScheduleDaysOfWeek(Array.isArray(stageCfg.schedule.daysOfWeek) ? stageCfg.schedule.daysOfWeek : []);
          setScheduleSendTime(stageCfg.schedule.sendTime || "10:00");
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedSettings]);

  useEffect(() => {
    const fetchCount = async () => {
      try {
        setLoadingCount(true);
        const response = await getIncompleteProfileEmailCount(stage, days);
        if (response.success) {
          setUserCount(response.data.count);
        }
      } catch (err) {
        console.error("Error fetching incomplete profile email count:", err);
      } finally {
        setLoadingCount(false);
      }
    };
    fetchCount();
  }, [stage, days]);

  const handleStageChange = (newStage) => {
    setStage(newStage);
    setError(null);
    setSuccessMsg(null);
    const savedStageCfg = scheduleMap?.[newStage];
    const matched = INCOMPLETE_EMAIL_STAGE_OPTIONS.find(o => o.value === newStage);
    setSubject(savedStageCfg?.subject || matched?.defaultSubject || "");
    setHtmlContent(savedStageCfg?.htmlContent || matched?.defaultBody || "");
    setDays(savedStageCfg?.days || "all");
    setScheduleDaysOfWeek(Array.isArray(savedStageCfg?.schedule?.daysOfWeek) ? savedStageCfg.schedule.daysOfWeek : []);
    setScheduleSendTime(savedStageCfg?.schedule?.sendTime || "10:00");
  };

  const handleToggleScheduleDay = (dayVal) => {
    setScheduleDaysOfWeek((prev) =>
      prev.includes(dayVal) ? prev.filter((d) => d !== dayVal) : [...prev, dayVal]
    );
  };

  const handleSaveSchedule = async () => {
    if (!subject.trim()) return setError("Please enter an email subject before scheduling");
    if (!htmlContent.trim()) return setError("Please enter the email content before scheduling");

    try {
      setSavingSchedule(true);
      setError(null);
      setSuccessMsg(null);
      const isEnabled = scheduleDaysOfWeek.length > 0;
      const res = await saveIncompleteProfileSchedule({
        stage,
        days,
        subject: subject.trim(),
        htmlContent: htmlContent.trim(),
        schedule: {
          isEnabled,
          daysOfWeek: scheduleDaysOfWeek,
          sendTime: scheduleSendTime,
        },
      });
      if (res.success) {
        if (res.data?.settings?.incompleteProfile) {
          setScheduleMap(res.data.settings.incompleteProfile);
        }
        setSuccessMsg(
          isEnabled
            ? `Schedule & template saved for "${activeStageMeta.label}".`
            : `Schedule cleared and template saved for "${activeStageMeta.label}".`
        );
        setTimeout(() => setSuccessMsg(null), 6000);
      } else {
        setError(res.message || "Failed to save schedule");
      }
    } catch (err) {
      setError(err.message || "Failed to save schedule");
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleOpenTestModal = () => {
    if (!subject.trim()) return setError("Please enter an email subject first to send a test mail");
    if (!htmlContent.trim()) return setError("Please enter the email message content first to send a test mail");
    setTestEmail(getDefaultTestEmail());
    setTestFeedback({ type: "", message: "" });
    setShowTestModal(true);
  };

  const handleSendTestMail = async (e) => {
    e.preventDefault();
    if (!testEmail.trim()) return;
    try {
      setSendingTest(true);
      setTestFeedback({ type: "", message: "" });
      const response = await sendTestIncompleteProfileEmail({
        email: testEmail.trim(),
        stage,
        subject: subject.trim(),
        htmlContent: htmlContent.trim()
      });
      if (response.success) {
        setTestFeedback({ type: "success", message: "Test email sent successfully to " + testEmail });
        setTimeout(() => setShowTestModal(false), 2000);
      } else {
        setTestFeedback({ type: "error", message: response.message || "Failed to send test email" });
      }
    } catch (err) {
      setTestFeedback({ type: "error", message: err.message || "Failed to send test email" });
    } finally {
      setSendingTest(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!subject.trim()) return setError("Please enter an email subject");
    if (!htmlContent.trim()) return setError("Please enter the email message content");
    if (userCount === 0) return setError("No users match the selected criteria");
    setShowPasscodeModal(true);
  };

  const executeSend = async () => {
    try {
      setSubmitting(true);
      setError(null);
      setSuccessMsg(null);
      const response = await sendIncompleteProfileEmailBroadcast({
        stage,
        days,
        subject: subject.trim(),
        htmlContent: htmlContent.trim()
      });
      if (response.success) {
        const { sent = 0, skipped = 0 } = response.data || {};
        setSuccessMsg(`Incomplete profile mailer sent to ${sent} user${sent !== 1 ? "s" : ""}${skipped > 0 ? ` (${skipped} skipped)` : ""}.`);
        setTimeout(() => setSuccessMsg(null), 8000);
      } else {
        setError(response.message || "Failed to send incomplete profile email broadcast");
      }
    } catch (err) {
      setError(err.message || "Failed to send email broadcast. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ background: "#fff", border: "1px solid #E4E6EB", borderRadius: 14, padding: "28px 32px", marginBottom: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: "#FFF7ED", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Mail size={18} style={{ color: "#EA650A" }} />
        </div>
        <div>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "#09122E", fontFamily: "Basier Square, sans-serif" }}>Incomplete Profile Mailer</h3>
          <p style={{ margin: 0, fontSize: 13, color: "#777E90" }}>Send targeted reminder emails by onboarding completion stage</p>
        </div>
      </div>

      <div style={{ height: 1, background: "#E4E6EB", margin: "20px 0" }} />

      <StatusBanner error={error} success={successMsg} />

      <form onSubmit={handleSubmit}>
        <div style={{ display: "flex", gap: 20, marginBottom: 16, flexWrap: "wrap" }}>
          <div className="form-groups" style={{ flex: 2, minWidth: 220, marginBottom: 0 }}>
            <label>Target User Stage <span style={{ color: "#EC7523" }}>*</span></label>
            <select
              className="form-input"
              value={stage}
              onChange={(e) => handleStageChange(e.target.value)}
              disabled={submitting}
            >
              {INCOMPLETE_EMAIL_STAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <p style={{ margin: "6px 0 0 0", fontSize: 12, color: "#64748B" }}>
              {activeStageMeta.hint}
            </p>
          </div>

          <div className="form-groups" style={{ flex: 1, minWidth: 180, marginBottom: 0 }}>
            <label>Active Users Window</label>
            <select
              className="form-input"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              disabled={submitting}
            >
              <option value="7">Active in last 7 days</option>
              <option value="15">Active in last 15 days</option>
              <option value="30">Active in last 30 days</option>
              <option value="45">Active in last 45 days</option>
              <option value="all">All Users (Any time)</option>
            </select>
          </div>

          <div style={{ flex: 1, minWidth: 160, background: "#F8FAFC", borderRadius: 10, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, border: "1px solid #E2E8F0" }}>
            <div style={{ background: "#fff", width: 32, height: 32, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}>
              <Users size={16} style={{ color: "#64748B" }} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 11, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.5px", fontWeight: 600 }}>Target Users</p>
              <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0F172A" }}>
                {loadingCount ? "..." : userCount}
              </p>
            </div>
          </div>
        </div>

        <div className="form-groups">
          <label>Email Subject <span style={{ color: "#EC7523" }}>*</span></label>
          <input
            type="text"
            className="form-input"
            value={subject}
            onChange={(e) => { setSubject(e.target.value); setError(null); }}
            placeholder="Enter email subject..."
            disabled={submitting}
          />
        </div>

        <div className="form-groups">
          <label>Email Content (HTML) <span style={{ color: "#EC7523" }}>*</span></label>
          <textarea
            className="form-input"
            value={htmlContent}
            onChange={(e) => { setHtmlContent(e.target.value); setError(null); }}
            placeholder="Enter email message..."
            rows={7}
            disabled={submitting}
            style={{ resize: "vertical", fontFamily: "monospace", fontSize: 12 }}
          />
          <p style={{ margin: "4px 0 0 0", fontSize: 11, color: "#94A3B8" }}>
            Supported Placeholders: <code>{"{name}"}</code> (auto-wrapped in branded Connect India template with stage CTA button).
          </p>
        </div>

        {/* Schedule Mailer Panel matching Broadcast Mailer Scheduling Panel */}
        <SchedulePanel
          title="Schedule Mailer"
          subtitle="Choose days and time to automatically send this mailer."
          daysOfWeek={scheduleDaysOfWeek}
          onToggleDay={handleToggleScheduleDay}
          sendTime={scheduleSendTime}
          onChangeTime={setScheduleSendTime}
        />

        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <button
            type="submit"
            className="btn-primary"
            disabled={submitting || userCount === 0}
            style={{ background: "#EA650A" }}
            onMouseEnter={e => { if (!submitting && userCount > 0) e.currentTarget.style.background = "#D45606"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "#EA650A"; }}
          >
            <Mail size={15} />
            {submitting ? "Sending Emails..." : "Send Incomplete Profile Mailer"}
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleOpenTestModal}
            disabled={submitting}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              borderRadius: 8,
              border: "1px solid #EA650A",
              background: "#FFF7ED",
              color: "#EA650A",
              fontWeight: 600,
              fontSize: 14,
              cursor: "pointer",
              transition: "all 0.2s"
            }}
            onMouseEnter={e => { e.currentTarget.style.background = "#FFEDD5"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "#FFF7ED"; }}
          >
            <Send size={15} />
            Test Mail
          </button>

          <button
            type="button"
            onClick={handleSaveSchedule}
            disabled={savingSchedule || submitting}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 20px",
              borderRadius: 8,
              border: "none",
              background: "#7C3AED",
              color: "#FFFFFF",
              fontWeight: 600,
              fontSize: 14,
              cursor: savingSchedule ? "not-allowed" : "pointer",
              opacity: savingSchedule ? 0.75 : 1,
              transition: "background 0.2s",
            }}
            onMouseEnter={e => { if (!savingSchedule) e.currentTarget.style.background = "#6D28D9"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "#7C3AED"; }}
          >
            <Calendar size={15} />
            {savingSchedule ? "Saving..." : "Schedule"}
          </button>
        </div>
      </form>

      <TestModal
        isOpen={showTestModal}
        onClose={() => setShowTestModal(false)}
        title={`Send Test Mail (${activeStageMeta.label})`}
        label="Test Email Address"
        placeholder="e.g. admin@connect.in"
        value={testEmail}
        onChange={setTestEmail}
        onSubmit={handleSendTestMail}
        loading={sendingTest}
        feedback={testFeedback}
        icon={Mail}
        buttonText="Send Test Email"
      />

      <PasscodeModal
        isOpen={showPasscodeModal}
        onClose={() => setShowPasscodeModal(false)}
        onConfirm={executeSend}
        actionTitle={`Incomplete Profile Email (${activeStageMeta.label})`}
        requiredPasscode="5533"
      />
    </div>
  );
}

// ─── Completed Profile Email Section (Auto Connect Template) ──────────────────

const DEFAULT_COMPLETED_PROFILE_SUBJECT = "Hi {name}, turn on Auto Connect to grow your network effortlessly! 🤝";
const DEFAULT_COMPLETED_PROFILE_BODY = `<h2 style="margin:0 0 8px;color:#081332;font-size:22px;font-weight:700;">Never miss a relevant connection, {name}! ✨</h2>
<p style="margin:0 0 18px;color:#495057;font-size:15px;line-height:1.7;">
  Your Connect India profile is complete — now let our <strong>Ask AI</strong> engine work for you automatically.
</p>
<table width="100%" cellpadding="0" cellspacing="0" style="background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;margin-bottom:22px;">
  <tr>
    <td style="padding:20px 24px;">
      <p style="margin:0 0 10px;color:#081332;font-weight:700;font-size:14px;">Why enable Auto Connect with Matches?</p>
      <ul style="margin:0;padding-left:18px;color:#4b5563;font-size:14px;line-height:1.9;">
        <li>Search once for the professionals or businesses you want to meet (e.g., <em>"Startup founders in Chennai"</em>).</li>
        <li>Toggle <strong>Auto Connect with Matches</strong> ON.</li>
        <li>We automatically send connection requests to current and future matching members for you!</li>
      </ul>
    </td>
  </tr>
</table>
<p style="margin:0;color:#495057;font-size:14px;line-height:1.6;">
  Head over to the <strong>Ask AI</strong> tab today and enable <strong>Auto Connect</strong> in one click.
</p>`;

function CompletedProfileEmailSection({ savedSettings }) {
  const [days, setDays] = useState("all");
  const [subject, setSubject] = useState(DEFAULT_COMPLETED_PROFILE_SUBJECT);
  const [htmlContent, setHtmlContent] = useState(DEFAULT_COMPLETED_PROFILE_BODY);
  const [scheduleDaysOfWeek, setScheduleDaysOfWeek] = useState([]);
  const [scheduleSendTime, setScheduleSendTime] = useState("10:00");
  const [savingSchedule, setSavingSchedule] = useState(false);

  useEffect(() => {
    if (savedSettings) {
      if (savedSettings.subject) setSubject(savedSettings.subject);
      if (savedSettings.htmlContent) setHtmlContent(savedSettings.htmlContent);
      if (savedSettings.days) setDays(savedSettings.days);
      if (savedSettings.schedule) {
        setScheduleDaysOfWeek(Array.isArray(savedSettings.schedule.daysOfWeek) ? savedSettings.schedule.daysOfWeek : []);
        setScheduleSendTime(savedSettings.schedule.sendTime || "10:00");
      }
    }
  }, [savedSettings]);

  const handleToggleScheduleDay = (dayVal) => {
    setScheduleDaysOfWeek((prev) =>
      prev.includes(dayVal) ? prev.filter((d) => d !== dayVal) : [...prev, dayVal]
    );
  };

  const handleSaveSchedule = async () => {
    if (!subject.trim()) return setError("Please enter an email subject before saving schedule");
    if (!htmlContent.trim()) return setError("Please enter the email message content before saving schedule");
    try {
      setSavingSchedule(true);
      setError(null);
      setSuccessMsg(null);
      const res = await saveCompletedProfileSchedule({
        days,
        subject: subject.trim(),
        htmlContent: htmlContent.trim(),
        schedule: {
          isEnabled: scheduleDaysOfWeek.length > 0,
          daysOfWeek: scheduleDaysOfWeek,
          sendTime: scheduleSendTime,
        },
      });
      if (res.success) {
        setSuccessMsg(
          scheduleDaysOfWeek.length > 0
            ? "Schedule & template saved for Completed Profile Mailer."
            : "Schedule cleared and template saved for Completed Profile Mailer."
        );
        setTimeout(() => setSuccessMsg(null), 6000);
      } else {
        setError(res.message || "Failed to save schedule");
      }
    } catch (err) {
      setError(err.message || "Failed to save schedule");
    } finally {
      setSavingSchedule(false);
    }
  };
  const [userCount, setUserCount] = useState(0);
  const [loadingCount, setLoadingCount] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const [showPasscodeModal, setShowPasscodeModal] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [sendingTest, setSendingTest] = useState(false);
  const [testFeedback, setTestFeedback] = useState({ type: "", message: "" });

  useEffect(() => {
    const fetchCount = async () => {
      try {
        setLoadingCount(true);
        const response = await getCompletedProfileEmailCount(days);
        if (response.success) {
          setUserCount(response.data.count);
        }
      } catch (err) {
        console.error("Error fetching completed profile email count:", err);
      } finally {
        setLoadingCount(false);
      }
    };
    fetchCount();
  }, [days]);

  const handleOpenTestModal = () => {
    if (!subject.trim()) return setError("Please enter an email subject first to send a test mail");
    if (!htmlContent.trim()) return setError("Please enter the email message content first to send a test mail");
    setTestEmail(getDefaultTestEmail());
    setTestFeedback({ type: "", message: "" });
    setShowTestModal(true);
  };

  const handleSendTestMail = async (e) => {
    e.preventDefault();
    if (!testEmail.trim()) return;
    try {
      setSendingTest(true);
      setTestFeedback({ type: "", message: "" });
      const response = await sendTestCompletedProfileEmail({
        email: testEmail.trim(),
        subject: subject.trim(),
        htmlContent: htmlContent.trim(),
      });
      if (response.success) {
        setTestFeedback({ type: "success", message: "Test email sent successfully to " + testEmail });
        setTimeout(() => setShowTestModal(false), 2000);
      } else {
        setTestFeedback({ type: "error", message: response.message || "Failed to send test email" });
      }
    } catch (err) {
      setTestFeedback({ type: "error", message: err.message || "Failed to send test email" });
    } finally {
      setSendingTest(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!subject.trim()) return setError("Please enter an email subject");
    if (!htmlContent.trim()) return setError("Please enter the email message content");
    if (userCount === 0) return setError("No completed profile users match the selected criteria");
    setShowPasscodeModal(true);
  };

  const executeSend = async () => {
    try {
      setSubmitting(true);
      setError(null);
      setSuccessMsg(null);
      const response = await sendCompletedProfileEmailBroadcast({
        days,
        subject: subject.trim(),
        htmlContent: htmlContent.trim(),
      });
      if (response.success) {
        const { sent = 0, skipped = 0 } = response.data || {};
        setSuccessMsg(`Completed profile mailer sent to ${sent} user${sent !== 1 ? "s" : ""}${skipped > 0 ? ` (${skipped} skipped)` : ""}.`);
        setTimeout(() => setSuccessMsg(null), 8000);
      } else {
        setError(response.message || "Failed to send completed profile email broadcast");
      }
    } catch (err) {
      setError(err.message || "Failed to send email broadcast. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ background: "#fff", border: "1px solid #E4E6EB", borderRadius: 14, padding: "28px 32px", marginBottom: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: "#ECFDF5", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Mail size={18} style={{ color: "#10B981" }} />
        </div>
        <div>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "#09122E", fontFamily: "Basier Square, sans-serif" }}>
            Completed Profile Email (Auto Connect)
          </h3>
          <p style={{ margin: 0, fontSize: 13, color: "#777E90" }}>
            Send email exclusively to users with completed profiles &amp; verified emails (pre-filled with Auto Connect template)
          </p>
        </div>
      </div>

      <div style={{ height: 1, background: "#E4E6EB", margin: "20px 0" }} />

      <StatusBanner error={error} success={successMsg} />

      <form onSubmit={handleSubmit}>
        <div style={{ display: "flex", gap: 16, marginBottom: 20, flexWrap: "wrap" }}>
          <div className="form-groups" style={{ flex: 1, minWidth: 200, marginBottom: 0 }}>
            <label>Active Users Window</label>
            <select
              className="form-input"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              disabled={submitting}
            >
              <option value="all">All Completed Profiles (Any time)</option>
              <option value="7">Active in last 7 days</option>
              <option value="15">Active in last 15 days</option>
              <option value="30">Active in last 30 days</option>
              <option value="45">Active in last 45 days</option>
            </select>
          </div>

          <div style={{ flex: 1, minWidth: 180, background: "#F8FAFC", borderRadius: 10, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, border: "1px solid #E2E8F0" }}>
            <div style={{ background: "#fff", width: 32, height: 32, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}>
              <Users size={16} style={{ color: "#10B981" }} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 11, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.5px", fontWeight: 600 }}>Target Users</p>
              <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0F172A" }}>
                {loadingCount ? "..." : userCount}
              </p>
            </div>
          </div>
        </div>

        <div className="form-groups">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <label style={{ margin: 0 }}>Email Subject <span style={{ color: "#EC7523" }}>*</span></label>
            <button
              type="button"
              onClick={() => {
                setSubject(DEFAULT_COMPLETED_PROFILE_SUBJECT);
                setHtmlContent(DEFAULT_COMPLETED_PROFILE_BODY);
              }}
              style={{
                background: "none",
                border: "none",
                color: "#EA650A",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
                padding: 0,
              }}
            >
              Reset to Auto Connect Template
            </button>
          </div>
          <input
            type="text"
            className="form-input"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Enter email subject..."
            disabled={submitting}
            required
          />
          <small style={{ color: "#777E90", fontSize: 12, marginTop: 4, display: "block" }}>
            You can use <code>{"{name}"}</code> or <code>{"{fullName}"}</code> to personalize the subject.
          </small>
        </div>

        <div className="form-groups">
          <label>Email Content (HTML or Plain Text) <span style={{ color: "#EC7523" }}>*</span></label>
          <textarea
            className="form-input"
            value={htmlContent}
            onChange={(e) => setHtmlContent(e.target.value)}
            placeholder="Enter HTML or text message..."
            disabled={submitting}
            rows={8}
            required
            style={{ fontFamily: "monospace", fontSize: 12.5, lineHeight: 1.5, resize: "vertical" }}
          />
        </div>

        <SchedulePanel
          title="Schedule Mailer"
          subtitle="Choose days and time to automatically send this mailer."
          daysOfWeek={scheduleDaysOfWeek}
          onToggleDay={handleToggleScheduleDay}
          sendTime={scheduleSendTime}
          onChangeTime={setScheduleSendTime}
        />

        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 24, flexWrap: "wrap" }}>
          <button
            type="submit"
            className="btn-primary"
            disabled={submitting || loadingCount || userCount === 0}
            style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 24px", borderRadius: 10, fontSize: 14, fontWeight: 500, opacity: (submitting || loadingCount || userCount === 0) ? 0.6 : 1 }}
          >
            <Send size={16} />
            {submitting ? "Sending..." : `Send to ${userCount} Completed Profile${userCount !== 1 ? "s" : ""}`}
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleOpenTestModal}
            disabled={submitting}
            style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 20px", borderRadius: 10, fontSize: 14, fontWeight: 500, background: "#f8fafc", border: "1px solid #cbd5e1", color: "#334155", cursor: "pointer" }}
          >
            <Mail size={16} />
            Send Test Mail
          </button>

          <button
            type="button"
            onClick={handleSaveSchedule}
            disabled={savingSchedule || submitting}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 20px",
              borderRadius: 10,
              border: "none",
              background: "#7C3AED",
              color: "#FFFFFF",
              fontWeight: 600,
              fontSize: 14,
              cursor: savingSchedule ? "not-allowed" : "pointer",
              opacity: savingSchedule ? 0.75 : 1,
              transition: "background 0.2s",
            }}
            onMouseEnter={e => { if (!savingSchedule) e.currentTarget.style.background = "#6D28D9"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "#7C3AED"; }}
          >
            <Calendar size={16} />
            {savingSchedule ? "Saving..." : "Schedule"}
          </button>
        </div>
      </form>

      {showTestModal && (
        <div
          onClick={() => !sendingTest && setShowTestModal(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: "#fff", borderRadius: 14, width: "90%", maxWidth: 440, padding: 24, boxShadow: "0 10px 30px rgba(0,0,0,0.2)" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h4 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "#0F172A" }}>Send Test Completed Profile Email</h4>
              <button type="button" onClick={() => !sendingTest && setShowTestModal(false)} style={{ border: "none", background: "none", cursor: "pointer", color: "#64748B" }}>
                <X size={18} />
              </button>
            </div>
            <StatusBanner error={testFeedback.type === "error" ? testFeedback.message : null} success={testFeedback.type === "success" ? testFeedback.message : null} />
            <form onSubmit={handleSendTestMail}>
              <div className="form-groups">
                <label>Test Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="Enter email address..."
                  required
                  disabled={sendingTest}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
                <button type="button" onClick={() => setShowTestModal(false)} disabled={sendingTest} style={{ padding: "8px 16px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={sendingTest} style={{ padding: "8px 18px", borderRadius: 8 }}>
                  {sendingTest ? "Sending..." : "Send Test"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PasscodeModal
        isOpen={showPasscodeModal}
        onClose={() => setShowPasscodeModal(false)}
        onConfirm={executeSend}
        actionTitle="Completed Profile Email (Auto Connect)"
        requiredPasscode="5533"
      />
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function BroadcastNotification() {
  const [mailerSettings, setMailerSettings] = useState(null);

  useEffect(() => {
    getBroadcastMailerSettings()
      .then((res) => {
        if (res?.success && res.data?.settings) {
          setMailerSettings(res.data.settings);
        }
      })
      .catch((err) => {
        console.error("Error loading broadcast mailer settings:", err);
      });
  }, []);

  return (
    <div className="admin-section">
      <div className="admin-section-header" style={{ marginBottom: 28 }}>
        <div className="section-title-group">
          <h2 className="section-title">Broadcast & Mailers</h2>
        </div>
      </div>

      <div style={{ maxWidth: 720 }}>
        <CompletedProfileEmailSection savedSettings={mailerSettings?.completedProfile} />
        <IncompleteProfileEmailSection savedSettings={mailerSettings?.incompleteProfile} />
        <GeneralSmsSection />
        <IncompleteProfileSmsSection savedSettings={mailerSettings?.incompleteProfileSms} />
        <PushSection />
        <OfferEmailSection savedSettings={mailerSettings?.offerEmail} />
      </div>
    </div>
  );
}
