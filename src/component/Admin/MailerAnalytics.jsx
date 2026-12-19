import React, { useState, useEffect, useCallback } from "react";
import {
  Home,
  ChevronRight,
  BarChart3,
  Mail,
  MailOpen,
  Percent,
  MousePointerClick,
  Sparkles,
  Play,
  Pause,
  Trash2,
  Download,
  Calendar,
  List,
  AlertCircle,
  X,
  CheckCircle2,
  RefreshCw,
  Send,
} from "lucide-react";
import { toast } from "react-toastify";
import {
  getMailerAnalytics,
  pauseScheduledMailers,
  resumeScheduledMailers,
  clearScheduledMailerQueue,
  downloadScheduledMailerLogs,
  sendTestScheduledMailer,
} from "../../utils/adminApi";
import { getCookie, getUserProfile } from "../../utils/auth";

const MAILER_TYPE_OPTIONS = [
  { value: "CITY_INDUSTRY_SNAPSHOT", label: "Network Snapshot Mailers" },
  { value: "OFFER_OF_THE_DAY", label: "Offer of the Day Mailers" },
  { value: "ASK_SHARE", label: "Ask & Share Mailers" },
];

const DATE_RANGE_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 Days" },
  { value: "14d", label: "Last 14 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "all", label: "All Time" },
];

const LOG_DOWNLOAD_PASSCODE = "5533";

const getDefaultTestEmail = () => {
  try {
    const profile = getUserProfile();
    return getCookie("userEmail") || profile?.email || "";
  } catch (e) {
    return "";
  }
};

function formatCompactCount(val) {
  const num = Number(val) || 0;
  if (num >= 1000) {
    const k = num / 1000;
    return Number.isInteger(k) ? `${k}K` : `${k.toFixed(1)}K`;
  }
  return String(num);
}

const MailerAnalytics = ({ onBack }) => {
  const [mailerType, setMailerType] = useState("CITY_INDUSTRY_SNAPSHOT");
  const [dateRange, setDateRange] = useState("today");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const [analytics, setAnalytics] = useState({
    summary: {
      totalSent: 0,
      uniqueOpens: 0,
      openRate: 0,
      clicks: 0,
      clickRate: 0,
      overallOpenRate: 0,
      pendingCount: 0,
      failedCount: 0,
    },
    chartSeries: [],
    recentActivity: [],
    details: {
      mailerTypeLabel: "Network Snapshot Mailers",
      schedule: "-",
      nextRun: "-",
      service: "-",
      sendingSpeed: "-",
      status: "Active",
      isPaused: false,
    },
  });

  const [showClearModal, setShowClearModal] = useState(false);
  const [showPasscodeModal, setShowPasscodeModal] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [passcodeError, setPasscodeError] = useState("");
  const [downloadingCsv, setDownloadingCsv] = useState(false);

  const [showTestMailModal, setShowTestMailModal] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [sendingTestMail, setSendingTestMail] = useState(false);
  const [testMailFeedback, setTestMailFeedback] = useState({ type: "", message: "" });

  const fetchAnalytics = useCallback(async (typeVal, rangeVal) => {
    try {
      setLoading(true);
      const res = await getMailerAnalytics({ type: typeVal, range: rangeVal });
      if (res?.success && res?.data) {
        setAnalytics(res.data);
      }
    } catch (err) {
      toast.error(err.message || "Failed to load mailer analytics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics(mailerType, dateRange);
  }, [fetchAnalytics, mailerType, dateRange]);

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      await fetchAnalytics(mailerType, dateRange);
    } finally {
      setRefreshing(false);
    }
  };

  const handlePause = async () => {
    try {
      setActionBusy(true);
      const res = await pauseScheduledMailers(mailerType);
      toast.success(res.message || "Mailers paused");
      await fetchAnalytics(mailerType, dateRange);
    } catch (err) {
      toast.error(err.message || "Failed to pause mailers");
    } finally {
      setActionBusy(false);
    }
  };

  const handleResume = async () => {
    try {
      setActionBusy(true);
      const res = await resumeScheduledMailers(mailerType);
      toast.success(res.message || "Mailers resumed");
      await fetchAnalytics(mailerType, dateRange);
    } catch (err) {
      toast.error(err.message || "Failed to resume mailers");
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmClearQueue = async () => {
    try {
      setActionBusy(true);
      const res = await clearScheduledMailerQueue(mailerType);
      toast.success(res.message || "Pending queue cleared");
      setShowClearModal(false);
      await fetchAnalytics(mailerType, dateRange);
    } catch (err) {
      toast.error(err.message || "Failed to clear queue");
    } finally {
      setActionBusy(false);
    }
  };

  const handleOpenDownloadModal = () => {
    setPasscodeInput("");
    setPasscodeError("");
    setShowPasscodeModal(true);
  };

  const handleOpenTestMailModal = () => {
    setTestEmail(getDefaultTestEmail());
    setTestMailFeedback({ type: "", message: "" });
    setShowTestMailModal(true);
  };

  const handleSendTestMail = async (e) => {
    e.preventDefault();
    if (!testEmail || !mailerType) return;
    try {
      setSendingTestMail(true);
      setTestMailFeedback({ type: "", message: "" });
      const response = await sendTestScheduledMailer(mailerType, testEmail.trim());
      if (response.success) {
        setTestMailFeedback({ type: "success", message: `Test mail sent successfully to ${testEmail.trim()}` });
        setTimeout(() => {
          setShowTestMailModal(false);
        }, 2000);
      } else {
        setTestMailFeedback({ type: "error", message: response.message || "Failed to send test mail" });
      }
    } catch (err) {
      setTestMailFeedback({ type: "error", message: err.message || "Failed to send test mail" });
    } finally {
      setSendingTestMail(false);
    }
  };

  const handleConfirmDownloadLogs = async (e) => {
    e.preventDefault();
    if (passcodeInput.trim() !== LOG_DOWNLOAD_PASSCODE) {
      setPasscodeError("Incorrect security passcode! Please try again.");
      return;
    }

    try {
      setDownloadingCsv(true);
      setPasscodeError("");
      const res = await downloadScheduledMailerLogs({
        type: mailerType,
        range: dateRange,
        passcode: passcodeInput.trim(),
      });
      toast.success(`Downloaded ${res.filename}`);
      setShowPasscodeModal(false);
      setPasscodeInput("");
    } catch (err) {
      setPasscodeError(err.message || "Failed to download logs");
    } finally {
      setDownloadingCsv(false);
    }
  };

  const { summary, chartSeries = [], recentActivity = [], details } = analytics;
  const isPaused = Boolean(details?.isPaused);

  // Dual-line SVG chart geometry
  const svgW = 580;
  const svgH = 210;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const rawMax = Math.max(
    1,
    ...chartSeries.map((pt) => Math.max(pt.sent || 0, pt.opens || 0))
  );
  const niceMax = rawMax <= 4 ? 4 : Math.ceil(rawMax / 4) * 4;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(niceMax * r));

  const getPointXY = (idx, value) => {
    const x =
      chartSeries.length <= 1
        ? padL + plotW / 2
        : padL + (idx / (chartSeries.length - 1)) * plotW;
    const y = padT + plotH - ((Number(value) || 0) / niceMax) * plotH;
    return { x, y };
  };

  const sentPoints = chartSeries.map((pt, idx) => getPointXY(idx, pt.sent));
  const openPoints = chartSeries.map((pt, idx) => getPointXY(idx, pt.opens));
  const sentPath = sentPoints.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const openPath = openPoints.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const areaPath =
    sentPoints.length > 0
      ? `${sentPath} L ${sentPoints[sentPoints.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${sentPoints[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : "";

  // Donut progress ring math
  const donutRadius = 60;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const pctClamped = Math.max(0, Math.min(100, Number(summary.overallOpenRate) || 0));
  const donutOffset = donutCircumference - (pctClamped / 100) * donutCircumference;

  const kpiCards = [
    {
      label: "Total Sent",
      value: loading ? "..." : (summary.totalSent || 0).toLocaleString(),
      icon: Mail,
      iconBg: "#EFF6FF",
      iconColor: "#2563EB",
      valueColor: "#09122E",
    },
    {
      label: "Unique Opens",
      value: loading ? "..." : (summary.uniqueOpens || 0).toLocaleString(),
      icon: MailOpen,
      iconBg: "#E0F2FE",
      iconColor: "#0284C7",
      valueColor: "#09122E",
    },
    {
      label: "Open Rate",
      value: loading ? "..." : `${summary.openRate ?? 0}%`,
      icon: Percent,
      iconBg: "#DCFCE7",
      iconColor: "#16A34A",
      valueColor: "#16A34A",
    },
    {
      label: "Clicks",
      value: loading ? "..." : (summary.clicks || 0).toLocaleString(),
      icon: MousePointerClick,
      iconBg: "#F3E8FF",
      iconColor: "#7C3AED",
      valueColor: "#09122E",
    },
    {
      label: "Click Rate",
      value: loading ? "..." : `${summary.clickRate ?? 0}%`,
      icon: Sparkles,
      iconBg: "#EDE9FE",
      iconColor: "#6D28D9",
      valueColor: "#6D28D9",
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      {/* Breadcrumb matching 388879.png */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#64748B" }}>
        <button
          type="button"
          onClick={() => onBack && onBack()}
          style={{
            background: "none",
            border: "none",
            padding: 0,
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            color: "#3B82F6",
            cursor: "pointer",
            fontSize: "13px",
            fontWeight: "500",
          }}
        >
          <Home size={14} />
          <span>Scheduled Mailers</span>
        </button>
        <ChevronRight size={14} color="#94A3B8" />
        <span style={{ color: "#09122E", fontWeight: "700" }}>Analytics</span>
      </div>

      {/* Header matching 388879.png */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <div
          style={{
            width: "40px",
            height: "40px",
            borderRadius: "10px",
            background: "#EFF6FF",
            color: "#2563EB",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <BarChart3 size={22} />
        </div>
        <div>
          <h2 style={{ margin: 0, fontSize: "24px", fontWeight: "800", color: "#09122E" }}>
            Mailer Analytics
          </h2>
          <p style={{ margin: "2px 0 0", fontSize: "13px", color: "#64748B" }}>
            Track performance, control queue, and manage mailer reports.
          </p>
        </div>
      </div>

      {/* Filter & Queue Control Toolbar matching 388879.png */}
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: "12px",
          padding: "14px 18px",
          display: "flex",
          flexWrap: "wrap",
          gap: "12px",
          alignItems: "end",
          justifyContent: "space-between",
          boxShadow: "0 1px 3px rgba(15, 23, 42, 0.03)",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "14px", alignItems: "end" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
              Mailer Type
            </label>
            <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
              <Calendar size={15} color="#16A34A" style={{ position: "absolute", left: "11px", pointerEvents: "none" }} />
              <select
                value={mailerType}
                onChange={(e) => setMailerType(e.target.value)}
                style={{
                  height: "38px",
                  padding: "0 28px 0 34px",
                  borderRadius: "8px",
                  border: "1px solid #CBD5E1",
                  fontSize: "13px",
                  fontWeight: "600",
                  color: "#09122E",
                  background: "#FFFFFF",
                  minWidth: "230px",
                  cursor: "pointer",
                }}
              >
                {MAILER_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
              Date Range
            </label>
            <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
              <Calendar size={15} color="#475569" style={{ position: "absolute", left: "11px", pointerEvents: "none" }} />
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                style={{
                  height: "38px",
                  padding: "0 28px 0 34px",
                  borderRadius: "8px",
                  border: "1px solid #CBD5E1",
                  fontSize: "13px",
                  fontWeight: "600",
                  color: "#09122E",
                  background: "#FFFFFF",
                  minWidth: "160px",
                  cursor: "pointer",
                }}
              >
                {DATE_RANGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
          <button
            type="button"
            disabled={loading || refreshing || actionBusy}
            onClick={handleRefresh}
            title="Refresh analytics report"
            style={{
              height: "38px",
              padding: "0 14px",
              borderRadius: "8px",
              border: "1px solid #CBD5E1",
              background: "#FFFFFF",
              color: "#0F172A",
              fontSize: "13px",
              fontWeight: "600",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              cursor: loading || refreshing || actionBusy ? "not-allowed" : "pointer",
              opacity: loading || refreshing || actionBusy ? 0.7 : 1,
            }}
          >
            <RefreshCw size={14} style={refreshing || loading ? { animation: "spin 1s linear infinite" } : undefined} />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>

          <button
            type="button"
            disabled={actionBusy || !isPaused}
            onClick={handleResume}
            style={{
              height: "38px",
              padding: "0 14px",
              borderRadius: "8px",
              border: `1px solid ${isPaused ? "#4ADE80" : "#BBF7D0"}`,
              background: isPaused ? "#F0FDF4" : "#F8FAFC",
              color: isPaused ? "#15803D" : "#86EFAC",
              fontSize: "13px",
              fontWeight: "600",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              cursor: actionBusy || !isPaused ? "default" : "pointer",
            }}
          >
            <Play size={14} fill="currentColor" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            disabled={actionBusy || isPaused}
            onClick={handlePause}
            style={{
              height: "38px",
              padding: "0 14px",
              borderRadius: "8px",
              border: "1px solid #CBD5E1",
              background: isPaused ? "#F8FAFC" : "#FFFFFF",
              color: isPaused ? "#94A3B8" : "#0F172A",
              fontSize: "13px",
              fontWeight: "600",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              cursor: actionBusy || isPaused ? "default" : "pointer",
            }}
          >
            <Pause size={14} fill="currentColor" />
            <span>Pause</span>
          </button>

          <button
            type="button"
            disabled={actionBusy}
            onClick={() => setShowClearModal(true)}
            style={{
              height: "38px",
              padding: "0 14px",
              borderRadius: "8px",
              border: "1px solid #FCA5A5",
              background: "#FEF2F2",
              color: "#DC2626",
              fontSize: "13px",
              fontWeight: "600",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              cursor: actionBusy ? "not-allowed" : "pointer",
            }}
          >
            <Trash2 size={14} />
            <span>Clear Queue{summary.pendingCount > 0 ? ` (${summary.pendingCount})` : ""}</span>
          </button>

          <div style={{ width: "1px", height: "26px", background: "#E2E8F0", margin: "0 2px" }} />

          <button
            type="button"
            onClick={handleOpenTestMailModal}
            style={{
              height: "38px",
              padding: "0 15px",
              borderRadius: "8px",
              border: "1px solid #FDBA74",
              background: "#FFF7ED",
              color: "#EA650A",
              fontSize: "13px",
              fontWeight: "600",
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
              cursor: "pointer",
            }}
          >
            <Mail size={14} />
            <span>Test Mail</span>
          </button>

          <button
            type="button"
            onClick={handleOpenDownloadModal}
            style={{
              height: "38px",
              padding: "0 15px",
              borderRadius: "8px",
              border: "1px solid #93C5FD",
              background: "#EFF6FF",
              color: "#1D4ED8",
              fontSize: "13px",
              fontWeight: "600",
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
              cursor: "pointer",
            }}
          >
            <Download size={14} />
            <span>Download Logs</span>
          </button>
        </div>
      </div>

      {/* 5 KPI Summary Cards matching 388879.png */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))",
          gap: "14px",
        }}
      >
        {kpiCards.map((card) => {
          const CardIcon = card.icon;
          return (
            <div
              key={card.label}
              style={{
                background: "#FFFFFF",
                border: "1px solid #E2E8F0",
                borderRadius: "12px",
                padding: "16px 18px",
                display: "flex",
                alignItems: "center",
                gap: "14px",
                boxShadow: "0 1px 2px rgba(15, 23, 42, 0.03)",
              }}
            >
              <div
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "50%",
                  background: card.iconBg,
                  color: card.iconColor,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <CardIcon size={20} />
              </div>
              <div>
                <div style={{ fontSize: "12px", fontWeight: "600", color: "#64748B", marginBottom: "2px" }}>
                  {card.label}
                </div>
                <div style={{ fontSize: "24px", fontWeight: "800", color: card.valueColor, lineHeight: 1.15 }}>
                  {card.value}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Middle Analytics Row: Dual-Line Performance Chart + Donut Ring + Mailer Details */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "16px",
        }}
      >
        {/* Performance Chart Card */}
        <div
          style={{
            gridColumn: "span 2",
            background: "#FFFFFF",
            border: "1px solid #E2E8F0",
            borderRadius: "14px",
            padding: "18px 20px",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", flexWrap: "wrap", gap: "8px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <BarChart3 size={17} color="#2563EB" />
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: "#09122E" }}>
                Performance ({DATE_RANGE_OPTIONS.find((d) => d.value === dateRange)?.label || "Recent Runs"})
              </h3>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "16px", fontSize: "12px", fontWeight: "600", color: "#334155" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#2563EB" }} />
                Sent
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#16A34A" }} />
                Opens
              </span>
            </div>
          </div>

          {chartSeries.length === 0 ? (
            <div style={{ height: "200px", display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: "13px" }}>
              No mailer run activity found in this period.
            </div>
          ) : (
            <div style={{ position: "relative", width: "100%", overflowX: "auto" }}>
              <svg viewBox={`0 0 ${svgW} ${svgH}`} style={{ width: "100%", height: "215px", display: "block" }}>
                <defs>
                  <linearGradient id="sentAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {yTicks.map((tickVal) => {
                  const y = padT + plotH - (tickVal / niceMax) * plotH;
                  return (
                    <g key={tickVal}>
                      <line
                        x1={padL}
                        x2={svgW - padR}
                        y1={y}
                        y2={y}
                        stroke="#E2E8F0"
                        strokeDasharray="3 3"
                      />
                      <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#64748B">
                        {formatCompactCount(tickVal)}
                      </text>
                    </g>
                  );
                })}

                {areaPath && <path d={areaPath} fill="url(#sentAreaGrad)" />}
                {sentPath && <path d={sentPath} fill="none" stroke="#2563EB" strokeWidth="2.5" strokeLinejoin="round" />}
                {openPath && <path d={openPath} fill="none" stroke="#16A34A" strokeWidth="2.5" strokeLinejoin="round" />}

                {chartSeries.map((pt, idx) => {
                  const sp = sentPoints[idx];
                  const op = openPoints[idx];
                  const showLabel = chartSeries.length <= 10 || idx % Math.ceil(chartSeries.length / 8) === 0 || idx === chartSeries.length - 1;
                  return (
                    <g
                      key={pt.dateStr}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      style={{ cursor: "pointer" }}
                    >
                      <circle cx={sp.x} cy={sp.y} r={hoveredIdx === idx ? 5.5 : 4} fill="#FFFFFF" stroke="#2563EB" strokeWidth="2.5" />
                      <circle cx={op.x} cy={op.y} r={hoveredIdx === idx ? 5.5 : 4} fill="#FFFFFF" stroke="#16A34A" strokeWidth="2.5" />
                      {showLabel && (
                        <text x={sp.x} y={svgH - 8} textAnchor="middle" fontSize="11" fill="#64748B">
                          {pt.label}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>

              {hoveredIdx !== null && chartSeries[hoveredIdx] && (
                <div
                  style={{
                    position: "absolute",
                    top: "8px",
                    right: "14px",
                    background: "#0F172A",
                    color: "#FFFFFF",
                    borderRadius: "8px",
                    padding: "8px 12px",
                    fontSize: "12px",
                    boxShadow: "0 8px 20px rgba(15, 23, 42, 0.25)",
                    pointerEvents: "none",
                  }}
                >
                  <div style={{ fontWeight: "700", marginBottom: "4px" }}>{chartSeries[hoveredIdx].label}</div>
                  <div>Sent: <strong>{chartSeries[hoveredIdx].sent.toLocaleString()}</strong></div>
                  <div>Opens: <strong>{chartSeries[hoveredIdx].opens.toLocaleString()}</strong> ({chartSeries[hoveredIdx].openRate}%)</div>
                  <div>Clicks: <strong>{chartSeries[hoveredIdx].clicks.toLocaleString()}</strong> ({chartSeries[hoveredIdx].clickRate}%)</div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Circular Overall Open Rate Donut Card */}
        <div
          style={{
            background: "#FFFFFF",
            border: "1px solid #E2E8F0",
            borderRadius: "14px",
            padding: "18px 20px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg width="160" height="160" viewBox="0 0 160 160">
            <circle
              cx="80"
              cy="80"
              r={donutRadius}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="16"
            />
            <circle
              cx="80"
              cy="80"
              r={donutRadius}
              fill="none"
              stroke="#16A34A"
              strokeWidth="16"
              strokeLinecap="round"
              strokeDasharray={donutCircumference}
              strokeDashoffset={donutOffset}
              transform="rotate(-90 80 80)"
            />
            <text x="80" y="76" textAnchor="middle" fontSize="22" fontWeight="800" fill="#09122E">
              {pctClamped.toFixed(2)}%
            </text>
            <text x="80" y="96" textAnchor="middle" fontSize="12" fontWeight="600" fill="#475569">
              Overall
            </text>
            <text x="80" y="111" textAnchor="middle" fontSize="12" fontWeight="600" fill="#475569">
              Open Rate
            </text>
          </svg>
        </div>

        {/* Mailer Details Card */}
        <div
          style={{
            background: "#FFFFFF",
            border: "1px solid #E2E8F0",
            borderRadius: "14px",
            padding: "18px 20px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: "14px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div style={{ width: "28px", height: "28px", borderRadius: "8px", background: "#DCFCE7", color: "#16A34A", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Calendar size={16} />
            </div>
            <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: "#09122E" }}>Mailer Details</h3>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "105px 12px 1fr", alignItems: "center" }}>
              <span style={{ color: "#475569" }}>Mailer Type</span>
              <span style={{ color: "#64748B" }}>:</span>
              <strong style={{ color: "#09122E" }}>{details?.mailerTypeLabel}</strong>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "105px 12px 1fr", alignItems: "center" }}>
              <span style={{ color: "#475569" }}>Schedule</span>
              <span style={{ color: "#64748B" }}>:</span>
              <strong style={{ color: "#09122E" }}>{details?.schedule}</strong>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "105px 12px 1fr", alignItems: "center" }}>
              <span style={{ color: "#475569" }}>Next Run</span>
              <span style={{ color: "#64748B" }}>:</span>
              <strong style={{ color: "#09122E" }}>{details?.nextRun}</strong>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "105px 12px 1fr", alignItems: "center" }}>
              <span style={{ color: "#475569" }}>Service</span>
              <span style={{ color: "#64748B" }}>:</span>
              <strong style={{ color: "#09122E" }}>{details?.service}</strong>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "105px 12px 1fr", alignItems: "center" }}>
              <span style={{ color: "#475569" }}>Sending Speed</span>
              <span style={{ color: "#64748B" }}>:</span>
              <strong style={{ color: "#09122E" }}>
                {details?.sendingSpeed || (details?.emailsPerMinute ? `${details.emailsPerMinute} emails/min` : "-")}
              </strong>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "105px 12px 1fr", alignItems: "center" }}>
              <span style={{ color: "#475569" }}>Status</span>
              <span style={{ color: "#64748B" }}>:</span>
              <span>
                <span
                  style={{
                    display: "inline-block",
                    padding: "3px 12px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: "700",
                    background: isPaused ? "#FEF3C7" : "#DCFCE7",
                    color: isPaused ? "#B45309" : "#15803D",
                  }}
                >
                  {details?.status || "Active"}
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Mailer Activity Table matching 388879.png */}
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: "14px",
          overflow: "hidden",
        }}
      >
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #E2E8F0", display: "flex", alignItems: "center", gap: "8px" }}>
          <List size={18} color="#2563EB" />
          <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: "#09122E" }}>
            Recent Mailer Activity
          </h3>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ background: "#F8FAFC", borderBottom: "1px solid #E2E8F0", color: "#334155", textAlign: "left" }}>
                <th style={{ padding: "12px 18px", fontWeight: "700" }}>Run Date &amp; Time</th>
                <th style={{ padding: "12px 14px", fontWeight: "700", textAlign: "right" }}>Sent</th>
                <th style={{ padding: "12px 14px", fontWeight: "700", textAlign: "right" }}>Opens</th>
                <th style={{ padding: "12px 14px", fontWeight: "700", textAlign: "right" }}>Open %</th>
                <th style={{ padding: "12px 14px", fontWeight: "700", textAlign: "right" }}>Clicks</th>
                <th style={{ padding: "12px 14px", fontWeight: "700", textAlign: "right" }}>Click %</th>
                <th style={{ padding: "12px 14px", fontWeight: "700", textAlign: "right" }}>Pending</th>
                <th style={{ padding: "12px 18px", fontWeight: "700", textAlign: "center" }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ padding: "28px", textAlign: "center", color: "#64748B" }}>
                    Loading mailer analytics...
                  </td>
                </tr>
              ) : recentActivity.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: "28px", textAlign: "center", color: "#94A3B8" }}>
                    No mailer activity recorded for the selected filters.
                  </td>
                </tr>
              ) : (
                recentActivity.map((row) => {
                  const statusBg =
                    row.status === "Completed"
                      ? "#DCFCE7"
                      : row.status === "Paused"
                        ? "#FEE2E2"
                        : "#FEF3C7";
                  const statusColor =
                    row.status === "Completed"
                      ? "#15803D"
                      : row.status === "Paused"
                        ? "#B91C1C"
                        : "#B45309";
                  return (
                    <tr key={row.dateStr} style={{ borderBottom: "1px solid #F1F5F9" }}>
                      <td style={{ padding: "12px 18px", color: "#0F172A", fontWeight: "500" }}>{row.runDateTime}</td>
                      <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: "700", color: "#0F172A" }}>{row.sent.toLocaleString()}</td>
                      <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: "700", color: "#0F172A" }}>{row.opens.toLocaleString()}</td>
                      <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: "700", color: "#0F172A" }}>{row.openRate}%</td>
                      <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: "700", color: "#0F172A" }}>{row.clicks.toLocaleString()}</td>
                      <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: "700", color: "#0F172A" }}>{row.clickRate}%</td>
                      <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: "700", color: "#0F172A" }}>{row.pending.toLocaleString()}</td>
                      <td style={{ padding: "12px 18px", textAlign: "center" }}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "4px 12px",
                            borderRadius: "20px",
                            fontSize: "12px",
                            fontWeight: "600",
                            background: statusBg,
                            color: statusColor,
                          }}
                        >
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Clear Queue Confirmation Modal */}
      {showClearModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(9, 18, 46, 0.55)",
            backdropFilter: "blur(3px)",
            zIndex: 10000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
          onClick={() => setShowClearModal(false)}
        >
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: "16px",
              maxWidth: "430px",
              width: "100%",
              padding: "24px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#FEF2F2", display: "flex", alignItems: "center", justifyContent: "center", color: "#DC2626" }}>
                  <Trash2 size={18} />
                </div>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: "#09122E" }}>
                  Clear Pending Mail Queue
                </h3>
              </div>
              <button type="button" onClick={() => setShowClearModal(false)} style={{ background: "none", border: "none", cursor: "pointer" }}>
                <X size={18} color="#64748B" />
              </button>
            </div>
            <p style={{ fontSize: "13px", color: "#475569", lineHeight: "1.55", margin: "0 0 18px" }}>
              This will permanently remove <strong>{(summary.pendingCount || 0).toLocaleString()}</strong> pending email(s) from{" "}
              <strong>{details?.mailerTypeLabel}</strong>. Already sent logs and open/click analytics will be preserved.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setShowClearModal(false)}
                style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #CBD5E1", background: "#FFFFFF", color: "#334155", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleConfirmClearQueue}
                style={{ padding: "8px 16px", borderRadius: "8px", border: "none", background: "#DC2626", color: "#FFFFFF", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}
              >
                {actionBusy ? "Clearing..." : "Clear Pending Queue"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Passcode Modal (5533) for Download Logs */}
      {showPasscodeModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(9, 18, 46, 0.55)",
            backdropFilter: "blur(3px)",
            zIndex: 10000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
          onClick={() => setShowPasscodeModal(false)}
        >
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: "16px",
              maxWidth: "420px",
              width: "100%",
              padding: "24px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center", color: "#1D4ED8" }}>
                  <CheckCircle2 size={18} />
                </div>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: "#09122E" }}>
                  Confirm Security Passcode
                </h3>
              </div>
              <button type="button" onClick={() => setShowPasscodeModal(false)} style={{ background: "none", border: "none", cursor: "pointer" }}>
                <X size={18} color="#64748B" />
              </button>
            </div>
            <p style={{ fontSize: "13px", color: "#475569", lineHeight: "1.5", margin: "0 0 14px" }}>
              Enter the security passcode to download sent mailer CSV logs (including Opened and Click status).
            </p>
            {passcodeError && (
              <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 12px", background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "8px", color: "#B91C1C", fontSize: "12px", marginBottom: "12px" }}>
                <AlertCircle size={15} />
                <span>{passcodeError}</span>
              </div>
            )}
            <form onSubmit={handleConfirmDownloadLogs}>
              <input
                type="password"
                autoFocus
                placeholder="Enter passcode"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                style={{
                  width: "100%",
                  height: "40px",
                  padding: "0 12px",
                  borderRadius: "8px",
                  border: "1px solid #CBD5E1",
                  fontSize: "14px",
                  marginBottom: "16px",
                  boxSizing: "border-box",
                }}
              />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => setShowPasscodeModal(false)}
                  style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #CBD5E1", background: "#FFFFFF", color: "#334155", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={downloadingCsv}
                  style={{ padding: "8px 16px", borderRadius: "8px", border: "none", background: "#1D4ED8", color: "#FFFFFF", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}
                >
                  {downloadingCsv ? "Downloading..." : "Download CSV"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Send Test Mail Modal (same as Scheduled Mailers page) */}
      {showTestMailModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(9, 18, 46, 0.55)",
            backdropFilter: "blur(3px)",
            zIndex: 10000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
          onClick={() => setShowTestMailModal(false)}
        >
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: "16px",
              maxWidth: "460px",
              width: "100%",
              padding: "24px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#FFF7ED", display: "flex", alignItems: "center", justifyContent: "center", color: "#EA650A" }}>
                  <Mail size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: "#09122E" }}>
                    Send Test Mail
                  </h3>
                  <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#64748B" }}>
                    Send sample {MAILER_TYPE_OPTIONS.find((o) => o.value === mailerType)?.label || mailerType} to test inbox delivery
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setShowTestMailModal(false)} style={{ background: "none", border: "none", cursor: "pointer" }}>
                <X size={18} color="#64748B" />
              </button>
            </div>

            <form onSubmit={handleSendTestMail} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label htmlFor="analyticsTestEmail" style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Recipient Email Address
                </label>
                <input
                  id="analyticsTestEmail"
                  type="email"
                  autoFocus
                  required
                  placeholder="e.g. you@example.com"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  style={{
                    width: "100%",
                    height: "40px",
                    padding: "0 12px",
                    borderRadius: "8px",
                    border: "1px solid #CBD5E1",
                    fontSize: "14px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {testMailFeedback.message && (
                <div
                  style={{
                    padding: "10px 12px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontWeight: "600",
                    textAlign: "center",
                    background: testMailFeedback.type === "success" ? "#DCFCE7" : "#FEF2F2",
                    color: testMailFeedback.type === "success" ? "#15803D" : "#B91C1C",
                    border: `1px solid ${testMailFeedback.type === "success" ? "#BBF7D0" : "#FECACA"}`,
                  }}
                >
                  {testMailFeedback.message}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "4px" }}>
                <button
                  type="button"
                  onClick={() => setShowTestMailModal(false)}
                  style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #CBD5E1", background: "#FFFFFF", color: "#334155", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingTestMail}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#EA650A",
                    color: "#FFFFFF",
                    fontSize: "13px",
                    fontWeight: "600",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    cursor: sendingTestMail ? "not-allowed" : "pointer",
                  }}
                >
                  <Send size={14} />
                  <span>{sendingTestMail ? "Sending..." : "Send Test"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MailerAnalytics;
