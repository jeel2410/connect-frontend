import React, { useState, useEffect } from "react";
import {
  Search,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  Mail,
  Send,
  Calendar,
  MessageSquare,
  Zap,
  CheckCheck,
  BarChart3,
  Gauge,
  Users
} from "lucide-react";
import {
  getScheduledMailerStats,
  getScheduledMailerLogs,
  sendTestScheduledMailer,
  getScheduledMailerSettings,
  updateScheduledMailerSettings,
  triggerProcessQueue,
  getScheduledMailerTargetCount
} from "../../utils/adminApi";
import { getCookie, getUserProfile } from "../../utils/auth";

const DAYS_OF_WEEK = [
  { label: "Sun", value: 0 },
  { label: "Mon", value: 1 },
  { label: "Tue", value: 2 },
  { label: "Wed", value: 3 },
  { label: "Thu", value: 4 },
  { label: "Fri", value: 5 },
  { label: "Sat", value: 6 }
];

const getDefaultTestEmail = () => {
  try {
    const profile = getUserProfile();
    return getCookie("userEmail") || profile?.email || "";
  } catch (e) {
    return "";
  }
};

const ACTIVE_DAYS_OPTIONS = [
  { value: "7", label: "Active in last 7 days" },
  { value: "15", label: "Active in last 15 days" },
  { value: "30", label: "Active in last 30 days" },
  { value: "45", label: "Active in last 45 days" },
  { value: "all", label: "All Users (Any time)" },
];

const ScheduledMailers = ({ onOpenAnalytics }) => {
  const [totalVerifiedEmails, setTotalVerifiedEmails] = useState(0);
  const [stats, setStats] = useState({
    INCOMPLETE_PROFILE: { pending: 0, sent: 0, failed: 0, uniqueOpens: 0 },
    CITY_INDUSTRY_SNAPSHOT: { pending: 0, sent: 0, failed: 0, uniqueOpens: 0 },
    OFFER_OF_THE_DAY: { pending: 0, sent: 0, failed: 0, uniqueOpens: 0 },
    ASK_SHARE: { pending: 0, sent: 0, failed: 0, uniqueOpens: 0 }
  });

  const [settings, setSettings] = useState({
    INCOMPLETE_PROFILE: { isEnabled: true, daysOfWeek: [0], sendTime: "09:00", specificDate: "", subject: "", body: "" },
    CITY_INDUSTRY_SNAPSHOT: { isEnabled: true, onlyActiveUsers: false, activeDays: "all", daysOfWeek: [0], sendTime: "10:00", specificDate: "", subject: "", body: "" },
    OFFER_OF_THE_DAY: { isEnabled: true, onlyActiveUsers: false, activeDays: "all", daysOfWeek: [0, 1, 2, 3, 4, 5, 6], sendTime: "12:00", specificDate: "", subject: "", body: "" },
    ASK_SHARE: { isEnabled: true, onlyActiveUsers: false, activeDays: "all", daysOfWeek: [3], sendTime: "10:00", specificDate: "", subject: "", body: "" }
  });
  const [scheduleInputs, setScheduleInputs] = useState({
    INCOMPLETE_PROFILE: { daysOfWeek: [0], sendTime: "09:00", specificDate: "" },
    CITY_INDUSTRY_SNAPSHOT: { daysOfWeek: [0], sendTime: "10:00", specificDate: "" },
    OFFER_OF_THE_DAY: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6], sendTime: "12:00", specificDate: "" },
    ASK_SHARE: { daysOfWeek: [3], sendTime: "10:00", specificDate: "" }
  });
  const [subjectInputs, setSubjectInputs] = useState({
    INCOMPLETE_PROFILE: "",
    CITY_INDUSTRY_SNAPSHOT: "",
    OFFER_OF_THE_DAY: "",
    ASK_SHARE: ""
  });
  const [bodyInputs, setBodyInputs] = useState({
    INCOMPLETE_PROFILE: "",
    CITY_INDUSTRY_SNAPSHOT: "",
    OFFER_OF_THE_DAY: "",
    ASK_SHARE: ""
  });
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [savingType, setSavingType] = useState("");
  const [saveFeedback, setSaveFeedback] = useState({ type: "", message: "", cardType: "" });
  const [emailsPerMinuteInput, setEmailsPerMinuteInput] = useState(200);
  const [savingSpeed, setSavingSpeed] = useState(false);
  const [speedFeedback, setSpeedFeedback] = useState({ type: "", message: "" });
  const [targetCounts, setTargetCounts] = useState({
    CITY_INDUSTRY_SNAPSHOT: null,
    OFFER_OF_THE_DAY: null,
    ASK_SHARE: null
  });
  const [loadingCounts, setLoadingCounts] = useState({
    CITY_INDUSTRY_SNAPSHOT: false,
    OFFER_OF_THE_DAY: false,
    ASK_SHARE: false
  });

  const fetchTargetCountForType = async (type, onlyActiveUsers, activeDays) => {
    try {
      setLoadingCounts(prev => ({ ...prev, [type]: true }));
      const res = await getScheduledMailerTargetCount({ type, onlyActiveUsers, activeDays });
      if (res.success && typeof res.data?.count === "number") {
        setTargetCounts(prev => ({ ...prev, [type]: res.data.count }));
      }
    } catch (err) {
      console.error(`Error fetching target count for ${type}:`, err);
    } finally {
      setLoadingCounts(prev => ({ ...prev, [type]: false }));
    }
  };

  const fetchSettings = async () => {
    try {
      setLoadingSettings(true);
      const response = await getScheduledMailerSettings();
      if (response.success && response.data?.settings) {
        setSettings(response.data.settings);
        setEmailsPerMinuteInput(response.data.settings.emailsPerMinute || 200);
        setScheduleInputs({
          INCOMPLETE_PROFILE: {
            daysOfWeek: response.data.settings.INCOMPLETE_PROFILE?.daysOfWeek || [0],
            sendTime: response.data.settings.INCOMPLETE_PROFILE?.sendTime || "09:00",
            specificDate: response.data.settings.INCOMPLETE_PROFILE?.specificDate || ""
          },
          CITY_INDUSTRY_SNAPSHOT: {
            daysOfWeek: response.data.settings.CITY_INDUSTRY_SNAPSHOT?.daysOfWeek || [0],
            sendTime: response.data.settings.CITY_INDUSTRY_SNAPSHOT?.sendTime || "10:00",
            specificDate: response.data.settings.CITY_INDUSTRY_SNAPSHOT?.specificDate || ""
          },
          OFFER_OF_THE_DAY: {
            daysOfWeek: response.data.settings.OFFER_OF_THE_DAY?.daysOfWeek || [0, 1, 2, 3, 4, 5, 6],
            sendTime: response.data.settings.OFFER_OF_THE_DAY?.sendTime || "12:00",
            specificDate: response.data.settings.OFFER_OF_THE_DAY?.specificDate || ""
          },
          ASK_SHARE: {
            daysOfWeek: response.data.settings.ASK_SHARE?.daysOfWeek || [3],
            sendTime: response.data.settings.ASK_SHARE?.sendTime || "10:00",
            specificDate: response.data.settings.ASK_SHARE?.specificDate || ""
          }
        });
        setSubjectInputs({
          INCOMPLETE_PROFILE: response.data.settings.INCOMPLETE_PROFILE?.subject || "",
          CITY_INDUSTRY_SNAPSHOT: response.data.settings.CITY_INDUSTRY_SNAPSHOT?.subject || "",
          OFFER_OF_THE_DAY: response.data.settings.OFFER_OF_THE_DAY?.subject || "",
          ASK_SHARE: response.data.settings.ASK_SHARE?.subject || ""
        });
        setBodyInputs({
          INCOMPLETE_PROFILE: response.data.settings.INCOMPLETE_PROFILE?.body || "",
          CITY_INDUSTRY_SNAPSHOT: response.data.settings.CITY_INDUSTRY_SNAPSHOT?.body || "",
          OFFER_OF_THE_DAY: response.data.settings.OFFER_OF_THE_DAY?.body || "",
          ASK_SHARE: response.data.settings.ASK_SHARE?.body || ""
        });

        ["CITY_INDUSTRY_SNAPSHOT", "OFFER_OF_THE_DAY", "ASK_SHARE"].forEach((t) => {
          const cfg = response.data.settings[t] || {};
          const isOnlyActive = Boolean(cfg.onlyActiveUsers);
          const days = isOnlyActive && (!cfg.activeDays || cfg.activeDays === "all") ? "30" : (cfg.activeDays || "all");
          fetchTargetCountForType(t, isOnlyActive, days);
        });
      }
    } catch (err) {
      console.error("Error fetching settings:", err);
    } finally {
      setLoadingSettings(false);
    }
  };

  const handleSaveSpeed = async (e) => {
    if (e) e.preventDefault();
    const parsed = parseInt(emailsPerMinuteInput, 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 5000) {
      setSpeedFeedback({ type: "error", message: "Please enter a valid speed between 1 and 5,000 emails/min." });
      return;
    }
    try {
      setSavingSpeed(true);
      setSpeedFeedback({ type: "", message: "" });
      const response = await updateScheduledMailerSettings({
        ...settings,
        emailsPerMinute: parsed,
      });
      if (response.success && response.data?.settings) {
        setSettings(response.data.settings);
        setEmailsPerMinuteInput(response.data.settings.emailsPerMinute || parsed);
        setSpeedFeedback({ type: "success", message: `Sending speed saved: ${response.data.settings.emailsPerMinute || parsed} emails/minute.` });
        setTimeout(() => setSpeedFeedback({ type: "", message: "" }), 3500);
      } else {
        setSpeedFeedback({ type: "error", message: response.message || "Failed to update sending speed" });
      }
    } catch (err) {
      setSpeedFeedback({ type: "error", message: err.message || "Failed to update sending speed" });
    } finally {
      setSavingSpeed(false);
    }
  };

  const buildUpdatedTypeSettings = (type, overrides = {}) => {
    const currentSched = scheduleInputs[type] || {};
    return {
      ...settings,
      [type]: {
        ...settings[type],
        isEnabled: settings[type]?.isEnabled ?? true,
        daysOfWeek: currentSched.daysOfWeek || [0],
        sendTime: currentSched.sendTime || "09:00",
        specificDate: currentSched.specificDate || null,
        subject: subjectInputs[type],
        body: bodyInputs[type],
        ...overrides,
      }
    };
  };

  const handleSaveSettings = async (type) => {
    try {
      setSavingType(type);
      setSaveFeedback({ type: "", message: "", cardType: "" });
      const updatedSettings = buildUpdatedTypeSettings(type);
      const response = await updateScheduledMailerSettings(updatedSettings);
      if (response.success && response.data?.settings) {
        setSettings(response.data.settings);
        setEmailsPerMinuteInput(response.data.settings.emailsPerMinute || 200);
        setSaveFeedback({ type: "success", message: "Saved successfully!", cardType: type });
        setTimeout(() => {
          setSaveFeedback({ type: "", message: "", cardType: "" });
        }, 3000);
      } else {
        setSaveFeedback({ type: "error", message: response.message || "Failed to save settings", cardType: type });
      }
    } catch (err) {
      setSaveFeedback({ type: "error", message: err.message || "An unexpected error occurred", cardType: type });
    } finally {
      setSavingType("");
    }
  };

  const handleToggleChange = async (type, isEnabled) => {
    try {
      setSaveFeedback({ type: "", message: "", cardType: "" });
      setSettings(prev => ({
        ...prev,
        [type]: {
          ...prev[type],
          isEnabled
        }
      }));
      const updatedSettings = buildUpdatedTypeSettings(type, { isEnabled });
      await updateScheduledMailerSettings(updatedSettings);
      setSaveFeedback({ type: "success", message: `${formatType(type)} mailer is now ${isEnabled ? "enabled" : "disabled"}.`, cardType: type });
      setTimeout(() => {
        setSaveFeedback({ type: "", message: "", cardType: "" });
      }, 3000);
    } catch (err) {
      console.error("Error toggling status:", err);
      setSettings(prev => ({
        ...prev,
        [type]: {
          ...prev[type],
          isEnabled: !isEnabled
        }
      }));
      setSaveFeedback({ type: "error", message: "Failed to update status: " + err.message, cardType: type });
    }
  };

  const handleActiveUsersSettingChange = async (type, patch, successMsg) => {
    const prevTypeSettings = settings[type];
    try {
      setSaveFeedback({ type: "", message: "", cardType: "" });
      setSettings(prev => ({
        ...prev,
        [type]: {
          ...prev[type],
          ...patch
        }
      }));
      const updatedSettings = buildUpdatedTypeSettings(type, patch);
      await updateScheduledMailerSettings(updatedSettings);
      fetchTargetCountForType(type, Boolean(patch.onlyActiveUsers), patch.activeDays);
      setSaveFeedback({ type: "success", message: successMsg, cardType: type });
      setTimeout(() => {
        setSaveFeedback({ type: "", message: "", cardType: "" });
      }, 3000);
    } catch (err) {
      console.error("Error updating active-users filter:", err);
      setSettings(prev => ({
        ...prev,
        [type]: prevTypeSettings
      }));
      setSaveFeedback({ type: "error", message: "Failed to update active-user filter: " + err.message, cardType: type });
    }
  };

  const renderActiveUsersFilter = (type) => {
    const onlyActive = Boolean(settings[type]?.onlyActiveUsers);
    const rawActiveDays = settings[type]?.activeDays || "all";
    const activeDays = onlyActive && rawActiveDays === "all" ? "30" : rawActiveDays;
    const dropdownOptions = onlyActive
      ? ACTIVE_DAYS_OPTIONS.filter((opt) => opt.value !== "all")
      : ACTIVE_DAYS_OPTIONS;
    const countVal = targetCounts[type];
    const isCountLoading = Boolean(loadingCounts[type]);

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: "13px", fontWeight: "600", color: "#374151" }}>Only active users</span>
          <label className="switch" style={{ position: "relative", display: "inline-block", width: "40px", height: "20px" }}>
            <input
              type="checkbox"
              checked={onlyActive}
              onChange={(e) => {
                const nextOnlyActive = e.target.checked;
                const nextActiveDays = nextOnlyActive
                  ? (rawActiveDays === "all" ? "30" : rawActiveDays)
                  : rawActiveDays;
                handleActiveUsersSettingChange(
                  type,
                  { onlyActiveUsers: nextOnlyActive, activeDays: nextActiveDays },
                  `${formatType(type)}: Only active users ${nextOnlyActive ? "enabled" : "disabled"}.`
                );
              }}
              style={{ opacity: 0, width: 0, height: 0 }}
            />
            <span className="slider round" style={{ position: "absolute", cursor: "pointer", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: onlyActive ? "#EA650A" : "#ccc", transition: ".4s", borderRadius: "20px" }}>
              <span style={{ position: "absolute", content: "''", height: "14px", width: "14px", left: onlyActive ? "22px" : "3px", bottom: "3px", backgroundColor: "white", transition: ".4s", borderRadius: "50%" }}></span>
            </span>
          </label>
        </div>
        <select
          value={activeDays}
          disabled={!onlyActive}
          title={!onlyActive ? "Enable 'Only active users' to filter by activity window" : "Select active-user window"}
          onChange={(e) =>
            handleActiveUsersSettingChange(
              type,
              { onlyActiveUsers: onlyActive, activeDays: e.target.value },
              `${formatType(type)} audience updated.`
            )
          }
          style={{
            width: "100%",
            padding: "7px 10px",
            borderRadius: "8px",
            border: "1px solid #CBD5E1",
            backgroundColor: onlyActive ? "#FFFFFF" : "#F1F5F9",
            fontSize: "12.5px",
            color: "#1E293B",
            fontWeight: "500",
            opacity: onlyActive ? 1 : 0.65,
            cursor: onlyActive ? "pointer" : "not-allowed",
          }}
        >
          {dropdownOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: onlyActive ? "#FFF7ED" : "#F8FAFC",
            border: `1px solid ${onlyActive ? "#FED7AA" : "#E2E8F0"}`,
            borderRadius: "8px",
            padding: "7px 10px",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: "600", color: onlyActive ? "#9A3412" : "#475569" }}>
            <Users size={14} />
            {onlyActive ? "Active Users" : "Target Users (All)"}
          </span>
          <span style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>
            {isCountLoading ? "..." : (countVal !== null ? countVal.toLocaleString() : "—")}
          </span>
        </div>
      </div>
    );
  };

  const handleDayToggle = (type, dayIndex) => {
    setScheduleInputs(prev => {
      const currentDays = prev[type]?.daysOfWeek || [];
      const updatedDays = currentDays.includes(dayIndex)
        ? currentDays.filter(d => d !== dayIndex)
        : [...currentDays, dayIndex].sort((a, b) => a - b);
      return {
        ...prev,
        [type]: {
          ...prev[type],
          daysOfWeek: updatedDays
        }
      };
    });
  };

  const handleTimeChange = (type, val) => {
    setScheduleInputs(prev => ({
      ...prev,
      [type]: {
        ...prev[type],
        sendTime: val
      }
    }));
  };

  const handleDateChange = (type, val) => {
    setScheduleInputs(prev => ({
      ...prev,
      [type]: {
        ...prev[type],
        specificDate: val
      }
    }));
  };

  const handleSubjectInputChange = (type, val) => {
    setSubjectInputs(prev => ({
      ...prev,
      [type]: val
    }));
  };

  const handleBodyInputChange = (type, val) => {
    setBodyInputs(prev => ({
      ...prev,
      [type]: val
    }));
  };
  const [logs, setLogs] = useState([]);
  const [loadingStats, setLoadingStats] = useState(false);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [error, setError] = useState(null);

  // Test Mail states
  const [showTestMailModal, setShowTestMailModal] = useState(false);
  const [testMailType, setTestMailType] = useState("");
  const [testEmail, setTestEmail] = useState("");
  const [sendingTestMail, setSendingTestMail] = useState(false);
  const [testMailFeedback, setTestMailFeedback] = useState({ type: "", message: "" });

  const handleTestMailClick = (type) => {
    setTestMailType(type);
    setTestEmail(getDefaultTestEmail());
    setTestMailFeedback({ type: "", message: "" });
    setShowTestMailModal(true);
  };

  const handleSendTestMail = async (e) => {
    e.preventDefault();
    if (!testEmail || !testMailType) return;
    try {
      setSendingTestMail(true);
      setTestMailFeedback({ type: "", message: "" });
      const response = await sendTestScheduledMailer(testMailType, testEmail, {
        subject: subjectInputs[testMailType],
        body: bodyInputs[testMailType],
      });
      if (response.success) {
        setTestMailFeedback({ type: "success", message: "Test mail sent successfully to " + testEmail });
        setTimeout(() => {
          setShowTestMailModal(false);
        }, 2000);
      } else {
        setTestMailFeedback({ type: "error", message: response.message || "Failed to send test mail" });
      }
    } catch (err) {
      setTestMailFeedback({ type: "error", message: err.message || "An unexpected error occurred" });
    } finally {
      setSendingTestMail(false);
    }
  };

  // Filters and pagination
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 10
  });

  const limit = 10;

  const fetchStats = async () => {
    try {
      setLoadingStats(true);
      const response = await getScheduledMailerStats();
      if (response.success && response.data) {
        setStats(response.data.stats);
        if (response.data.totalVerifiedEmails !== undefined) {
          setTotalVerifiedEmails(response.data.totalVerifiedEmails);
        }
      }
    } catch (err) {
      console.error("Error fetching stats:", err);
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchLogs = async () => {
    try {
      setLoadingLogs(true);
      setError(null);
      const response = await getScheduledMailerLogs(currentPage, limit, search, typeFilter);
      if (response.success && response.data) {
        setLogs(response.data.logs || []);
        setPagination(response.data.pagination || {
          currentPage: 1,
          totalPages: 1,
          totalItems: 0,
          itemsPerPage: limit
        });
      }
    } catch (err) {
      setError(err.message || "Failed to fetch scheduled mailer logs");
      console.error("Error fetching logs:", err);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchSettings();
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [currentPage, typeFilter]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      if (currentPage === 1) {
        fetchLogs();
      } else {
        setCurrentPage(1);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  const formatType = (type) => {
    switch (type) {
      case "INCOMPLETE_PROFILE":
        return "Incomplete Profile";
      case "CITY_INDUSTRY_SNAPSHOT":
        return "Network Snapshot";
      case "OFFER_OF_THE_DAY":
        return "Offer of the Day";
      case "ASK_SHARE":
        return "Ask & Share";
      default:
        return type;
    }
  };

  const getTypeBadgeClass = (type) => {
    switch (type) {
      case "INCOMPLETE_PROFILE":
        return "badge-incomplete";
      case "CITY_INDUSTRY_SNAPSHOT":
        return "badge-snapshot";
      case "OFFER_OF_THE_DAY":
        return "badge-offer";
      case "ASK_SHARE":
        return "badge-ask-share";
      default:
        return "";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "sent":
        return <CheckCircle size={16} style={{ color: "#10b981", marginRight: "4px" }} />;
      case "failed":
        return <AlertCircle size={16} style={{ color: "#ef4444", marginRight: "4px" }} />;
      default:
        return <Clock size={16} style={{ color: "#f59e0b", marginRight: "4px" }} />;
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case "sent":
        return "badge-status-sent";
      case "failed":
        return "badge-status-failed";
      default:
        return "badge-status-pending";
    }
  };

  const totalPages = pagination.totalPages;

  const [runningCron, setRunningCron] = useState(false);
  const [cronFeedback, setCronFeedback] = useState({ type: "", message: "" });

  const handleProcessQueueNow = async () => {
    try {
      setRunningCron(true);
      setCronFeedback({ type: "", message: "" });
      const response = await triggerProcessQueue();
      if (response.success) {
        setCronFeedback({ type: "success", message: `Mail queue processing complete! (Sent: ${response.data?.sent || 0}, Skipped: ${response.data?.skipped || 0}, Failed: ${response.data?.failed || 0})` });
        fetchStats();
        fetchLogs();
      } else {
        setCronFeedback({ type: "error", message: response.message || "Failed to process queue" });
      }
    } catch (err) {
      setCronFeedback({ type: "error", message: err.message || "Failed to process queue" });
    } finally {
      setRunningCron(false);
    }
  };

  return (
    <div className="admin-section">
      {/* Top Banner Mentioning Total Verified Emails & Manual Queue Controls */}
      <div style={{ background: "white", padding: "20px 24px", borderRadius: "16px", border: "1px solid #E4E6EB", marginBottom: "24px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
          <div>
            <h2 style={{ fontSize: "20px", fontWeight: "700", color: "#081332", margin: 0 }}>Scheduled Emails</h2>
            <p style={{ fontSize: "13px", color: "#777E90", margin: "4px 0 0 0" }}>Automated scheduled mailer templates, dispatch configurations, and send queues.</p>
          </div>
          <div style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            background: "#ECFDF5",
            border: "1px solid #A7F3D0",
            padding: "8px 16px",
            borderRadius: "12px"
          }}>
            <CheckCheck size={20} color="#059669" />
            <div>
              <span style={{ fontSize: "11px", fontWeight: "600", color: "#047857", textTransform: "uppercase", letterSpacing: "0.5px", display: "block" }}>
                Total Verified Emails
              </span>
              <span style={{ fontSize: "18px", fontWeight: "700", color: "#065F46" }}>
                {loadingStats ? "..." : totalVerifiedEmails.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => onOpenAnalytics && onOpenAnalytics()}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 18px",
              backgroundColor: "#EFF6FF",
              color: "#1D4ED8",
              border: "1px solid #BFDBFE",
              borderRadius: "10px",
              fontWeight: "600",
              fontSize: "14px",
              cursor: "pointer"
            }}
          >
            <BarChart3 size={16} />
            Mailer Analytics
          </button>
          <button
            onClick={handleProcessQueueNow}
            disabled={runningCron}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 18px",
              backgroundColor: "#081332",
              color: "white",
              border: "none",
              borderRadius: "10px",
              fontWeight: "600",
              fontSize: "14px",
              cursor: runningCron ? "not-allowed" : "pointer",
              opacity: runningCron ? 0.7 : 1
            }}
          >
            <Zap size={16} fill="white" />
            {runningCron ? "Processing..." : "Process Mail Queue Now"}
          </button>
        </div>
      </div>

      {/* Sending Speed Control Bar */}
      <form
        onSubmit={handleSaveSpeed}
        style={{
          background: "#FFFFFF",
          padding: "14px 20px",
          borderRadius: "14px",
          border: "1px solid #E4E6EB",
          marginBottom: "20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{
            width: "36px",
            height: "36px",
            borderRadius: "10px",
            background: "#FFF7ED",
            color: "#EA650A",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}>
            <Gauge size={18} />
          </div>
          <div>
            <div style={{ fontSize: "14px", fontWeight: "700", color: "#081332" }}>
              Queue Sending Speed
            </div>
            <div style={{ fontSize: "12px", color: "#64748B" }}>
              Maximum pending emails sent per minute by the background queue (1 – 5,000). Currently set to <strong>{settings.emailsPerMinute || 200} emails/min</strong>.
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          {[50, 100, 200, 500].map((preset) => {
            const active = Number(emailsPerMinuteInput) === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => setEmailsPerMinuteInput(preset)}
                style={{
                  padding: "6px 10px",
                  borderRadius: "8px",
                  border: `1px solid ${active ? "#EA650A" : "#E2E8F0"}`,
                  background: active ? "#FFF7ED" : "#F8FAFC",
                  color: active ? "#EA650A" : "#475569",
                  fontSize: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                {preset}/min
              </button>
            );
          })}
          <input
            type="number"
            min={1}
            max={5000}
            value={emailsPerMinuteInput}
            onChange={(e) => setEmailsPerMinuteInput(e.target.value)}
            style={{
              width: "88px",
              height: "36px",
              padding: "0 10px",
              borderRadius: "8px",
              border: "1px solid #CBD5E1",
              fontSize: "13px",
              fontWeight: "700",
              color: "#09122E",
              textAlign: "center",
            }}
          />
          <span style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>emails/min</span>
          <button
            type="submit"
            disabled={savingSpeed}
            style={{
              height: "36px",
              padding: "0 16px",
              borderRadius: "8px",
              border: "none",
              background: "#EA650A",
              color: "#FFFFFF",
              fontSize: "13px",
              fontWeight: "600",
              cursor: savingSpeed ? "not-allowed" : "pointer",
              opacity: savingSpeed ? 0.7 : 1,
            }}
          >
            {savingSpeed ? "Saving..." : "Save Speed"}
          </button>
        </div>

        {speedFeedback.message && (
          <div style={{
            width: "100%",
            padding: "8px 12px",
            borderRadius: "8px",
            fontSize: "12px",
            fontWeight: "600",
            background: speedFeedback.type === "success" ? "#ECFDF5" : "#FEF2F2",
            color: speedFeedback.type === "success" ? "#065F46" : "#991B1B",
            border: `1px solid ${speedFeedback.type === "success" ? "#A7F3D0" : "#FCA5A5"}`,
          }}>
            {speedFeedback.message}
          </div>
        )}
      </form>

      {cronFeedback.message && (
        <div style={{
          padding: "12px 20px",
          borderRadius: "10px",
          marginBottom: "20px",
          fontSize: "14px",
          fontWeight: "500",
          backgroundColor: cronFeedback.type === "success" ? "#ECFDF5" : "#FEF2F2",
          color: cronFeedback.type === "success" ? "#065F46" : "#991B1B",
          border: `1px solid ${cronFeedback.type === "success" ? "#A7F3D0" : "#FCA5A5"}`
        }}>
          {cronFeedback.message}
        </div>
      )}

      {/* Metrics Cards */}
      <div className="mailer-stats-grid">
        {/* Card 2 */}
        <div className="mailer-stat-card">
          <div className="stat-card-header">
            <div className="stat-icon-wrapper snapshot-icon">
              <Calendar size={22} />
            </div>
            <div>
              <h3>Network Snapshot Mailers</h3>
              <p>Weekly batch split into 7 days</p>
              <span style={{ fontSize: "11px", color: "#777E90", display: "block", marginTop: "2px" }}>
                Runs: <strong>Sundays at 9:00 PM</strong> | Sends: <strong>Daily at 10:00 AM</strong>
              </span>
            </div>
          </div>
          <div className="stat-card-details">
            <div className="stat-detail-item">
              <span className="label">Pending</span>
              <span className="value pending-color">
                {loadingStats ? "..." : stats.CITY_INDUSTRY_SNAPSHOT.pending}
              </span>
            </div>
            <div className="stat-detail-item">
              <span className="label">Sent</span>
              <span className="value sent-color">
                {loadingStats ? "..." : stats.CITY_INDUSTRY_SNAPSHOT.sent}
              </span>
            </div>
            <div className="stat-detail-item">
              <span className="label">Failed</span>
              <span className="value failed-color">
                {loadingStats ? "..." : stats.CITY_INDUSTRY_SNAPSHOT.failed}
              </span>
            </div>
            <div className="stat-detail-item">
              <span className="label">Unique Opens</span>
              <span className="value opened-color">
                {loadingStats ? "..." : (stats.CITY_INDUSTRY_SNAPSHOT.uniqueOpens || 0)}
              </span>
            </div>
          </div>

          <div className="mailer-config-section" style={{ borderTop: "1px solid #E4E6EB", paddingTop: "16px", marginTop: "4px", display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: "13px", fontWeight: "600", color: "#374151" }}>Enable Automatic Cron</span>
              <label className="switch" style={{ position: "relative", display: "inline-block", width: "40px", height: "20px" }}>
                <input 
                  type="checkbox" 
                  checked={settings.CITY_INDUSTRY_SNAPSHOT?.isEnabled ?? true} 
                  onChange={(e) => handleToggleChange("CITY_INDUSTRY_SNAPSHOT", e.target.checked)}
                  style={{ opacity: 0, width: 0, height: 0 }}
                />
                <span className="slider round" style={{ position: "absolute", cursor: "pointer", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: (settings.CITY_INDUSTRY_SNAPSHOT?.isEnabled ?? true) ? "#EA650A" : "#ccc", transition: ".4s", borderRadius: "20px" }}>
                  <span style={{ position: "absolute", content: "''", height: "14px", width: "14px", left: (settings.CITY_INDUSTRY_SNAPSHOT?.isEnabled ?? true) ? "22px" : "3px", bottom: "3px", backgroundColor: "white", transition: ".4s", borderRadius: "50%" }}></span>
                </span>
              </label>
            </div>

            {renderActiveUsersFilter("CITY_INDUSTRY_SNAPSHOT")}

            {/* Schedule Timing & Days Selector */}
            <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "10px", padding: "10px 12px", display: "flex", flexDirection: "column", gap: "10px" }}>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "600", color: "#64748B", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
                  Active Days of Week
                </label>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {DAYS_OF_WEEK.map(d => {
                    const isSelected = (scheduleInputs.CITY_INDUSTRY_SNAPSHOT?.daysOfWeek || []).includes(d.value);
                    return (
                      <button
                        key={d.value}
                        type="button"
                        onClick={() => handleDayToggle("CITY_INDUSTRY_SNAPSHOT", d.value)}
                        style={{
                          border: isSelected ? "1px solid #EA650A" : "1px solid #CBD5E1",
                          background: isSelected ? "#EA650A" : "#FFFFFF",
                          color: isSelected ? "#FFFFFF" : "#475569",
                          borderRadius: "6px",
                          padding: "4px 8px",
                          fontSize: "11px",
                          fontWeight: "600",
                          cursor: "pointer",
                          transition: "all 0.15s ease"
                        }}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                <div>
                  <label style={{ fontSize: "11px", fontWeight: "600", color: "#64748B", textTransform: "uppercase", display: "block", marginBottom: "4px" }}>
                    Send Time
                  </label>
                  <input
                    type="time"
                    value={scheduleInputs.CITY_INDUSTRY_SNAPSHOT?.sendTime || "10:00"}
                    onChange={(e) => handleTimeChange("CITY_INDUSTRY_SNAPSHOT", e.target.value)}
                    style={{ width: "100%", padding: "6px 8px", borderRadius: "6px", border: "1px solid #CBD5E1", fontSize: "12px", background: "white", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: "11px", fontWeight: "600", color: "#64748B", textTransform: "uppercase", display: "block", marginBottom: "4px" }}>
                    Specific Date (Opt.)
                  </label>
                  <input
                    type="date"
                    value={scheduleInputs.CITY_INDUSTRY_SNAPSHOT?.specificDate || ""}
                    onChange={(e) => handleDateChange("CITY_INDUSTRY_SNAPSHOT", e.target.value)}
                    style={{ width: "100%", padding: "6px 8px", borderRadius: "6px", border: "1px solid #CBD5E1", fontSize: "12px", background: "white", boxSizing: "border-box" }}
                  />
                </div>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", fontWeight: "600", color: "#777E90", textTransform: "uppercase" }}>Email Subject</label>
              <input 
                type="text" 
                value={subjectInputs.CITY_INDUSTRY_SNAPSHOT || ""} 
                onChange={(e) => handleSubjectInputChange("CITY_INDUSTRY_SNAPSHOT", e.target.value)}
                style={{ padding: "6px 12px", borderRadius: "8px", border: "1px solid #E4E6EB", fontSize: "13px" }}
                placeholder="Enter email subject line..."
              />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", fontWeight: "600", color: "#777E90", textTransform: "uppercase" }}>Email HTML Body</label>
              <textarea 
                value={bodyInputs.CITY_INDUSTRY_SNAPSHOT || ""} 
                onChange={(e) => handleBodyInputChange("CITY_INDUSTRY_SNAPSHOT", e.target.value)}
                style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #E4E6EB", fontSize: "12px", fontFamily: "monospace", minHeight: "100px", resize: "vertical" }}
                placeholder="Enter HTML email body..."
              />
              <span style={{ fontSize: "10px", color: "#777E90" }}>Supported Placeholders: <strong>{"{name}"}</strong>, <strong>{"{matches}"}</strong>, <strong>{"{industry}"}</strong>, <strong>{"{city}"}</strong></span>
            </div>
            <button 
              onClick={() => handleSaveSettings("CITY_INDUSTRY_SNAPSHOT")}
              disabled={savingType === "CITY_INDUSTRY_SNAPSHOT"}
              style={{ width: "100%", padding: "8px 12px", backgroundColor: "#EA650A", color: "white", border: "none", borderRadius: "8px", fontSize: "13px", fontWeight: "600", cursor: "pointer", display: "flex", justifyContent: "center", alignItems: "center" }}
            >
              {savingType === "CITY_INDUSTRY_SNAPSHOT" ? "Saving..." : "Save Settings"}
            </button>
            {saveFeedback.cardType === "CITY_INDUSTRY_SNAPSHOT" && (
              <div style={{ fontSize: "12px", fontWeight: "500", color: saveFeedback.type === "success" ? "#10b981" : "#ef4444", textAlign: "center", marginTop: "2px" }}>
                {saveFeedback.message}
              </div>
            )}
          </div>

          <button 
            className="test-mail-btn"
            onClick={() => handleTestMailClick("CITY_INDUSTRY_SNAPSHOT")}
          >
            <Mail size={14} />
            Test Mail
          </button>
        </div>

        {/* Card 3 */}
        <div className="mailer-stat-card">
          <div className="stat-card-header">
            <div className="stat-icon-wrapper offer-icon">
              <Send size={22} />
            </div>
            <div>
              <h3>Offer of the Day Mailers</h3>
              <p>Daily batch distributed hourly</p>
              <span style={{ fontSize: "11px", color: "#777E90", display: "block", marginTop: "2px" }}>
                Runs: <strong>Daily at 12:00 PM</strong> | Sends: <strong>Hourly</strong>
              </span>
            </div>
          </div>
          <div className="stat-card-details">
            <div className="stat-detail-item">
              <span className="label">Pending</span>
              <span className="value pending-color">
                {loadingStats ? "..." : stats.OFFER_OF_THE_DAY.pending}
              </span>
            </div>
            <div className="stat-detail-item">
              <span className="label">Sent</span>
              <span className="value sent-color">
                {loadingStats ? "..." : stats.OFFER_OF_THE_DAY.sent}
              </span>
            </div>
            <div className="stat-detail-item">
              <span className="label">Failed</span>
              <span className="value failed-color">
                {loadingStats ? "..." : stats.OFFER_OF_THE_DAY.failed}
              </span>
            </div>
            <div className="stat-detail-item">
              <span className="label">Unique Opens</span>
              <span className="value opened-color">
                {loadingStats ? "..." : (stats.OFFER_OF_THE_DAY.uniqueOpens || 0)}
              </span>
            </div>
          </div>

          <div className="mailer-config-section" style={{ borderTop: "1px solid #E4E6EB", paddingTop: "16px", marginTop: "4px", display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: "13px", fontWeight: "600", color: "#374151" }}>Enable Automatic Cron</span>
              <label className="switch" style={{ position: "relative", display: "inline-block", width: "40px", height: "20px" }}>
                <input 
                  type="checkbox" 
                  checked={settings.OFFER_OF_THE_DAY?.isEnabled ?? true} 
                  onChange={(e) => handleToggleChange("OFFER_OF_THE_DAY", e.target.checked)}
                  style={{ opacity: 0, width: 0, height: 0 }}
                />
                <span className="slider round" style={{ position: "absolute", cursor: "pointer", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: (settings.OFFER_OF_THE_DAY?.isEnabled ?? true) ? "#EA650A" : "#ccc", transition: ".4s", borderRadius: "20px" }}>
                  <span style={{ position: "absolute", content: "''", height: "14px", width: "14px", left: (settings.OFFER_OF_THE_DAY?.isEnabled ?? true) ? "22px" : "3px", bottom: "3px", backgroundColor: "white", transition: ".4s", borderRadius: "50%" }}></span>
                </span>
              </label>
            </div>

            {renderActiveUsersFilter("OFFER_OF_THE_DAY")}

            {/* Schedule Timing & Days Selector */}
            <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "10px", padding: "10px 12px", display: "flex", flexDirection: "column", gap: "10px" }}>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "600", color: "#64748B", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
                  Active Days of Week
                </label>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {DAYS_OF_WEEK.map(d => {
                    const isSelected = (scheduleInputs.OFFER_OF_THE_DAY?.daysOfWeek || []).includes(d.value);
                    return (
                      <button
                        key={d.value}
                        type="button"
                        onClick={() => handleDayToggle("OFFER_OF_THE_DAY", d.value)}
                        style={{
                          border: isSelected ? "1px solid #EA650A" : "1px solid #CBD5E1",
                          background: isSelected ? "#EA650A" : "#FFFFFF",
                          color: isSelected ? "#FFFFFF" : "#475569",
                          borderRadius: "6px",
                          padding: "4px 8px",
                          fontSize: "11px",
                          fontWeight: "600",
                          cursor: "pointer",
                          transition: "all 0.15s ease"
                        }}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                <div>
                  <label style={{ fontSize: "11px", fontWeight: "600", color: "#64748B", textTransform: "uppercase", display: "block", marginBottom: "4px" }}>
                    Send Time
                  </label>
                  <input
                    type="time"
                    value={scheduleInputs.OFFER_OF_THE_DAY?.sendTime || "12:00"}
                    onChange={(e) => handleTimeChange("OFFER_OF_THE_DAY", e.target.value)}
                    style={{ width: "100%", padding: "6px 8px", borderRadius: "6px", border: "1px solid #CBD5E1", fontSize: "12px", background: "white", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: "11px", fontWeight: "600", color: "#64748B", textTransform: "uppercase", display: "block", marginBottom: "4px" }}>
                    Specific Date (Opt.)
                  </label>
                  <input
                    type="date"
                    value={scheduleInputs.OFFER_OF_THE_DAY?.specificDate || ""}
                    onChange={(e) => handleDateChange("OFFER_OF_THE_DAY", e.target.value)}
                    style={{ width: "100%", padding: "6px 8px", borderRadius: "6px", border: "1px solid #CBD5E1", fontSize: "12px", background: "white", boxSizing: "border-box" }}
                  />
                </div>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", fontWeight: "600", color: "#777E90", textTransform: "uppercase" }}>Email Subject</label>
              <input 
                type="text" 
                value={subjectInputs.OFFER_OF_THE_DAY || ""} 
                onChange={(e) => handleSubjectInputChange("OFFER_OF_THE_DAY", e.target.value)}
                style={{ padding: "6px 12px", borderRadius: "8px", border: "1px solid #E4E6EB", fontSize: "13px" }}
                placeholder="Enter email subject line..."
              />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", fontWeight: "600", color: "#777E90", textTransform: "uppercase" }}>Email HTML Body</label>
              <textarea 
                value={bodyInputs.OFFER_OF_THE_DAY || ""} 
                onChange={(e) => handleBodyInputChange("OFFER_OF_THE_DAY", e.target.value)}
                style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #E4E6EB", fontSize: "12px", fontFamily: "monospace", minHeight: "100px", resize: "vertical" }}
                placeholder="Enter HTML email body..."
              />
              <span style={{ fontSize: "10px", color: "#777E90" }}>Placeholders: <strong>{"{name}"}</strong>, <strong>{"{offerName}"}</strong>, <strong>{"{offerDescription}"}</strong>, <strong>{"{offerLogo}"}</strong>, <strong>{"{offerImage}"}</strong>, <strong>{"{offerImageUrl}"}</strong>, <strong>{"{offerUrl}"}</strong>, <strong>{"{offerFeatures}"}</strong></span>
            </div>
            <button 
              onClick={() => handleSaveSettings("OFFER_OF_THE_DAY")}
              disabled={savingType === "OFFER_OF_THE_DAY"}
              style={{ width: "100%", padding: "8px 12px", backgroundColor: "#EA650A", color: "white", border: "none", borderRadius: "8px", fontSize: "13px", fontWeight: "600", cursor: "pointer", display: "flex", justifyContent: "center", alignItems: "center" }}
            >
              {savingType === "OFFER_OF_THE_DAY" ? "Saving..." : "Save Settings"}
            </button>
            {saveFeedback.cardType === "OFFER_OF_THE_DAY" && (
              <div style={{ fontSize: "12px", fontWeight: "500", color: saveFeedback.type === "success" ? "#10b981" : "#ef4444", textAlign: "center", marginTop: "2px" }}>
                {saveFeedback.message}
              </div>
            )}
          </div>

          <button 
            className="test-mail-btn"
            onClick={() => handleTestMailClick("OFFER_OF_THE_DAY")}
          >
            <Mail size={14} />
            Test Mail
          </button>
        </div>

        {/* Card 4 - Ask-Share */}
        <div className="mailer-stat-card">
          <div className="stat-card-header">
            <div className="stat-icon-wrapper ask-share-icon">
              <MessageSquare size={22} />
            </div>
            <div>
              <h3>Ask & Share Mailers</h3>
              <p>Weekly updates on questions & shares</p>
              <span style={{ fontSize: "11px", color: "#777E90", display: "block", marginTop: "2px" }}>
                Status: <strong>Active</strong> | Target: <strong>Ask-Share Subscribers</strong>
              </span>
            </div>
          </div>
          <div className="stat-card-details">
            <div className="stat-detail-item">
              <span className="label">Pending</span>
              <span className="value pending-color">
                {loadingStats ? "..." : (stats.ASK_SHARE?.pending || 0)}
              </span>
            </div>
            <div className="stat-detail-item">
              <span className="label">Sent</span>
              <span className="value sent-color">
                {loadingStats ? "..." : (stats.ASK_SHARE?.sent || 0)}
              </span>
            </div>
            <div className="stat-detail-item">
              <span className="label">Failed</span>
              <span className="value failed-color">
                {loadingStats ? "..." : (stats.ASK_SHARE?.failed || 0)}
              </span>
            </div>
            <div className="stat-detail-item">
              <span className="label">Unique Opens</span>
              <span className="value opened-color">
                {loadingStats ? "..." : (stats.ASK_SHARE?.uniqueOpens || 0)}
              </span>
            </div>
          </div>

          <div className="mailer-config-section" style={{ borderTop: "1px solid #E4E6EB", paddingTop: "16px", marginTop: "4px", display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: "13px", fontWeight: "600", color: "#374151" }}>Enable Automatic Mailer</span>
              <label className="switch" style={{ position: "relative", display: "inline-block", width: "40px", height: "20px" }}>
                <input 
                  type="checkbox" 
                  checked={settings.ASK_SHARE?.isEnabled ?? true} 
                  onChange={(e) => handleToggleChange("ASK_SHARE", e.target.checked)}
                  style={{ opacity: 0, width: 0, height: 0 }}
                />
                <span className="slider round" style={{ position: "absolute", cursor: "pointer", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: (settings.ASK_SHARE?.isEnabled ?? true) ? "#EA650A" : "#ccc", transition: ".4s", borderRadius: "20px" }}>
                  <span style={{ position: "absolute", content: "''", height: "14px", width: "14px", left: (settings.ASK_SHARE?.isEnabled ?? true) ? "22px" : "3px", bottom: "3px", backgroundColor: "white", transition: ".4s", borderRadius: "50%" }}></span>
                </span>
              </label>
            </div>

            {renderActiveUsersFilter("ASK_SHARE")}

            {/* Schedule Timing & Days Selector */}
            <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "10px", padding: "10px 12px", display: "flex", flexDirection: "column", gap: "10px" }}>
              <div>
                <label style={{ fontSize: "11px", fontWeight: "600", color: "#64748B", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
                  Active Days of Week
                </label>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {DAYS_OF_WEEK.map(d => {
                    const isSelected = (scheduleInputs.ASK_SHARE?.daysOfWeek || []).includes(d.value);
                    return (
                      <button
                        key={d.value}
                        type="button"
                        onClick={() => handleDayToggle("ASK_SHARE", d.value)}
                        style={{
                          border: isSelected ? "1px solid #EA650A" : "1px solid #CBD5E1",
                          background: isSelected ? "#EA650A" : "#FFFFFF",
                          color: isSelected ? "#FFFFFF" : "#475569",
                          borderRadius: "6px",
                          padding: "4px 8px",
                          fontSize: "11px",
                          fontWeight: "600",
                          cursor: "pointer",
                          transition: "all 0.15s ease"
                        }}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                <div>
                  <label style={{ fontSize: "11px", fontWeight: "600", color: "#64748B", textTransform: "uppercase", display: "block", marginBottom: "4px" }}>
                    Send Time
                  </label>
                  <input
                    type="time"
                    value={scheduleInputs.ASK_SHARE?.sendTime || "10:00"}
                    onChange={(e) => handleTimeChange("ASK_SHARE", e.target.value)}
                    style={{ width: "100%", padding: "6px 8px", borderRadius: "6px", border: "1px solid #CBD5E1", fontSize: "12px", background: "white", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: "11px", fontWeight: "600", color: "#64748B", textTransform: "uppercase", display: "block", marginBottom: "4px" }}>
                    Specific Date (Opt.)
                  </label>
                  <input
                    type="date"
                    value={scheduleInputs.ASK_SHARE?.specificDate || ""}
                    onChange={(e) => handleDateChange("ASK_SHARE", e.target.value)}
                    style={{ width: "100%", padding: "6px 8px", borderRadius: "6px", border: "1px solid #CBD5E1", fontSize: "12px", background: "white", boxSizing: "border-box" }}
                  />
                </div>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", fontWeight: "600", color: "#777E90", textTransform: "uppercase" }}>Email Subject</label>
              <input 
                type="text" 
                value={subjectInputs.ASK_SHARE || ""} 
                onChange={(e) => handleSubjectInputChange("ASK_SHARE", e.target.value)}
                style={{ padding: "6px 12px", borderRadius: "8px", border: "1px solid #E4E6EB", fontSize: "13px" }}
                placeholder="Enter email subject line..."
              />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", fontWeight: "600", color: "#777E90", textTransform: "uppercase" }}>Email HTML Body</label>
              <textarea 
                value={bodyInputs.ASK_SHARE || ""} 
                onChange={(e) => handleBodyInputChange("ASK_SHARE", e.target.value)}
                style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #E4E6EB", fontSize: "12px", fontFamily: "monospace", minHeight: "100px", resize: "vertical" }}
                placeholder="Enter HTML email body..."
              />
              <span style={{ fontSize: "10px", color: "#777E90" }}>Supported Placeholders: <strong>{"{name}"}</strong></span>
            </div>
            <button 
              onClick={() => handleSaveSettings("ASK_SHARE")}
              disabled={savingType === "ASK_SHARE"}
              style={{ width: "100%", padding: "8px 12px", backgroundColor: "#EA650A", color: "white", border: "none", borderRadius: "8px", fontSize: "13px", fontWeight: "600", cursor: "pointer", display: "flex", justifyContent: "center", alignItems: "center" }}
            >
              {savingType === "ASK_SHARE" ? "Saving..." : "Save Settings"}
            </button>
            {saveFeedback.cardType === "ASK_SHARE" && (
              <div style={{ fontSize: "12px", fontWeight: "500", color: saveFeedback.type === "success" ? "#10b981" : "#ef4444", textAlign: "center", marginTop: "2px" }}>
                {saveFeedback.message}
              </div>
            )}
          </div>

          <button 
            className="test-mail-btn"
            onClick={() => handleTestMailClick("ASK_SHARE")}
          >
            <Mail size={14} />
            Test Mail
          </button>
        </div>
      </div>

      {/* Filter and search controls */}
      <div className="admin-section-header mailer-logs-header">
        <h2 className="section-title">Mail Queue Logs</h2>
        <div className="admin-actions mailer-filter-actions">
          <div className="search-container">
            <Search size={20} className="search-icon" />
            <input
              type="text"
              placeholder="Search recipient or subject..."
              className="search-input"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
          <select
            className="filter-select"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">All Types</option>
            <option value="CITY_INDUSTRY_SNAPSHOT">Network Snapshot</option>
            <option value="OFFER_OF_THE_DAY">Offer of the Day</option>
            <option value="ASK_SHARE">Ask & Share</option>
          </select>
          <button 
            className="refresh-logs-btn"
            onClick={() => {
              fetchStats();
              fetchLogs();
            }}
            title="Refresh Logs & Stats"
          >
            <RefreshCw size={20} className={loadingLogs || loadingStats ? "spin" : ""} />
          </button>
        </div>
      </div>

      {/* Logs Table */}
      <div className="table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Recipient</th>
              <th>Type</th>
              <th>Subject</th>
              <th>Scheduled For</th>
              <th>Status</th>
              <th>Retries</th>
              <th>Error details</th>
            </tr>
          </thead>
          <tbody>
            {loadingLogs ? (
              <tr>
                <td colSpan="7" className="empty-state">
                  Loading mail logs...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan="7" className="empty-state failed-color">
                  {error}
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan="7" className="empty-state">
                  No queued mailers found.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log._id}>
                  <td>
                    <div style={{ fontWeight: 600, color: "#081332" }}>
                      {log.recipientName || "N/A"}
                    </div>
                    <div style={{ fontSize: "12px", color: "#6b7280" }}>{log.recipient}</div>
                  </td>
                  <td>
                    <span className={`mailer-type-badge ${getTypeBadgeClass(log.type)}`}>
                      {formatType(log.type)}
                    </span>
                  </td>
                  <td className="log-subject-cell" title={log.subject}>
                    {log.subject}
                  </td>
                  <td>
                    {log.scheduledFor
                      ? new Date(log.scheduledFor).toLocaleString()
                      : "Immediate"}
                  </td>
                  <td>
                    <div className="status-flex-center">
                      <span className={`status-badge-wrapper ${getStatusBadgeClass(log.status)}`}>
                        {getStatusIcon(log.status)}
                        {log.status.toUpperCase()}
                      </span>
                    </div>
                  </td>
                  <td>{log.attempts || 0} / 3</td>
                  <td className="error-details-cell" title={log.errorMessage || ""}>
                    {log.errorMessage ? (
                      <span className="failed-color-text text-truncate-custom">
                        {log.errorMessage}
                      </span>
                    ) : log.status === "sent" ? (
                      <span className="sent-color-text">Successful</span>
                    ) : (
                      <span className="pending-color-text">Waiting</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      <div className="pagination-container">
        <div className="pagination-info">
          Showing {logs.length > 0 ? (currentPage - 1) * limit + 1 : 0} to{" "}
          {Math.min(currentPage * limit, pagination.totalItems)} of {pagination.totalItems} records
        </div>
        <div className="pagination-controls">
          <button
            className="pagination-btn"
            onClick={() => setCurrentPage(currentPage - 1)}
            disabled={currentPage === 1 || loadingLogs}
          >
            <ChevronLeft size={20} />
            Previous
          </button>
          <div className="pagination-numbers">
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(
                (page) =>
                  page === 1 ||
                  page === totalPages ||
                  (page >= currentPage - 1 && page <= currentPage + 1)
              )
              .map((page, index, array) => (
                <React.Fragment key={page}>
                  {index > 0 && array[index - 1] !== page - 1 && (
                    <span className="pagination-ellipsis">...</span>
                  )}
                  <button
                    className={`pagination-number ${currentPage === page ? "active" : ""}`}
                    onClick={() => setCurrentPage(page)}
                    disabled={loadingLogs}
                  >
                    {page}
                  </button>
                </React.Fragment>
              ))}
          </div>
          <button
            className="pagination-btn"
            onClick={() => setCurrentPage(currentPage + 1)}
            disabled={currentPage === totalPages || totalPages === 0 || loadingLogs}
          >
            Next
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      {showTestMailModal && (
        <div className="trend-modal-overlay">
          <div className="trend-modal-content" style={{ maxWidth: "480px" }}>
            <div className="trend-modal-header">
              <div className="trend-header-left">
                <div className="trend-header-icon" style={{ backgroundColor: "#FFF7ED", color: "#f97316" }}>
                  <Mail size={22} />
                </div>
                <div>
                  <h3>Send Test Mail</h3>
                  <p className="trend-header-subtitle">
                    Send sample {formatType(testMailType)} to test inbox delivery
                  </p>
                </div>
              </div>
              <button className="trend-modal-close" onClick={() => setShowTestMailModal(false)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSendTestMail} style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
              <div className="filter-field">
                <label htmlFor="testEmail">Recipient Email Address</label>
                <input
                  id="testEmail"
                  type="email"
                  placeholder="e.g. you@example.com"
                  className="search-input"
                  style={{ width: "100%", paddingLeft: "14px", height: "42px" }}
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              {testMailFeedback.message && (
                <div 
                  className={`status-badge-wrapper badge-status-${testMailFeedback.type === "success" ? "sent" : "failed"}`} 
                  style={{ width: "100%", justifyContent: "center", padding: "10px", borderRadius: "8px", boxSizing: "border-box" }}
                >
                  {testMailFeedback.message}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", marginTop: "8px" }}>
                <button
                  type="button"
                  className="filter-trigger-btn"
                  onClick={() => setShowTestMailModal(false)}
                  style={{ padding: "10px 20px" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="trigger-btn process-queue-btn"
                  disabled={sendingTestMail}
                  style={{ padding: "10px 20px", display: "flex", alignItems: "center", gap: "8px", border: "none" }}
                >
                  {sendingTestMail ? (
                    <>
                      <RefreshCw size={16} className="spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send size={16} />
                      Send Test
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScheduledMailers;
