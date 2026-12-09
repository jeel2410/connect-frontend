import React, { useState, useEffect, useCallback } from "react";
import {
  Filter,
  Layers,
  Play,
  CheckCircle2,
  BarChart2,
  BookOpen,
  Briefcase,
  Settings,
  X,
  Phone,
  AlertCircle,
  Send,
} from "lucide-react";
import {
  getSharePromptsAnalytics,
  updateSharePromptSettings,
  runDailySharePromptsNow,
  getInterests,
  getIndustries,
} from "../../utils/adminApi";
import { toast } from "react-toastify";

const AGE_BRACKETS = ["20-25", "26-35", "36-50", "51-65", "65+"];
const CONTENT_MODES = ["Latest Updates", "Mixed", "Evergreen"];

function getContentModeStyle(mode) {
  if (mode === "Evergreen") return { bg: "#DCFCE7", color: "#15803D" };
  if (mode === "Mixed") return { bg: "#DBEAFE", color: "#1D4ED8" };
  return { bg: "#EDE9FE", color: "#6D28D9" };
}

function getNiceChartMax(maxVal) {
  if (!maxVal || maxVal <= 0) return 10;
  if (maxVal <= 5) return 5;
  if (maxVal <= 10) return 10;
  if (maxVal <= 20) return 20;
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxVal)));
  const step = Math.ceil((maxVal * 1.15) / magnitude / 4) * magnitude;
  return Math.max(4, step * 4);
}

const QueryAnalytics = () => {
  const [filters, setFilters] = useState({
    range: "month",
    from: "",
    to: "",
    targetType: "",
    category: "",
    ageGroup: "",
    contentMode: "",
  });

  const [appliedFilters, setAppliedFilters] = useState({
    range: "month",
    from: "",
    to: "",
    targetType: "",
    category: "",
    ageGroup: "",
    contentMode: "",
  });

  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState({
    threshold: 500,
    appliedRange: { range: "month", from: "", to: "" },
    summary: {
      totalPrompts: 0,
      activePrompts: 0,
      queriesRun: 0,
      successfulQueries: 0,
      successRate: 0,
      weeklySuccessfulQueries: 0,
      monthlySuccessfulQueries: 0,
    },
    chartSeries: [],
    rows: [],
    combos: [],
    categories: [],
    settings: { isEnabled: true, senderMobile: "9840396886", metroOnly: false },
    senderInfo: null,
  });

  const [interestOptions, setInterestOptions] = useState([]);
  const [industryOptions, setIndustryOptions] = useState([]);
  const [showCityModal, setShowCityModal] = useState(false);
  const [settingsState, setSettingsState] = useState({
    isEnabled: true,
    senderMobile: "9840396886",
    metroOnly: false,
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [runningDaily, setRunningDaily] = useState(false);

  const loadAnalytics = useCallback(async (paramsToUse) => {
    try {
      setLoading(true);
      const res = await getSharePromptsAnalytics(paramsToUse);
      if (res.success && res.data) {
        setAnalytics(res.data);
        if (res.data.settings) setSettingsState(res.data.settings);
        if (res.data.appliedRange) {
          setFilters((prev) => ({
            ...prev,
            range: res.data.appliedRange.range || prev.range,
            from: res.data.appliedRange.from || prev.from,
            to: res.data.appliedRange.to || prev.to,
          }));
        }
      }
    } catch (err) {
      toast.error(err.message || "Failed to load query analytics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics(appliedFilters);
  }, [loadAnalytics, appliedFilters]);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const [intRes, indRes] = await Promise.all([
          getInterests(1, 500, "", true),
          getIndustries(1, 500, "", true),
        ]);
        setInterestOptions((intRes?.data?.interests || intRes?.interests || []).map((i) => i.name).filter(Boolean));
        setIndustryOptions((indRes?.data?.industries || indRes?.industries || []).map((i) => i.name).filter(Boolean));
      } catch (err) {
        console.error("Error loading category options:", err);
      }
    };
    loadCategories();
  }, []);

  const handleRangeClick = (nextRange) => {
    const next = { ...filters, range: nextRange, from: "", to: "" };
    setFilters(next);
    setAppliedFilters(next);
  };

  const handleApplyFilters = (e) => {
    e.preventDefault();
    setAppliedFilters({ ...filters });
  };

  const handleSaveSettings = async () => {
    try {
      setSavingSettings(true);
      const res = await updateSharePromptSettings(settingsState);
      if (res.success) {
        toast.success("Prompt settings updated");
        await loadAnalytics(appliedFilters);
      }
    } catch (err) {
      toast.error(err.message || "Failed to update settings");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRunDaily = async () => {
    try {
      setRunningDaily(true);
      const res = await runDailySharePromptsNow();
      toast.info(res.message || "Daily share prompts run finished");
      await loadAnalytics(appliedFilters);
    } catch (err) {
      toast.error(err.message || "Failed to run daily share prompts");
    } finally {
      setRunningDaily(false);
    }
  };

  const { summary, chartSeries = [], rows = [], combos = [], categories = [], senderInfo, threshold } = analytics;
  const allCategories = Array.from(new Set([...categories, ...interestOptions, ...industryOptions])).sort();

  const maxChartVal = chartSeries.reduce((mx, d) => Math.max(mx, d.successfulQueries || 0), 0);
  const yMax = getNiceChartMax(maxChartVal);
  const yTicks = [yMax, Math.round(yMax * 0.75), Math.round(yMax * 0.5), Math.round(yMax * 0.25), 0];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      {/* Header Row */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "16px",
          marginBottom: "2px",
        }}
      >
        <div>
          <h1 className="admin-title" style={{ marginBottom: "6px" }}>Query Analytics</h1>
          <p className="admin-subtitle" style={{ margin: 0 }}>
            View query performance, success rate and trends for your shared prompts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCityModal(true)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "10px 15px",
            borderRadius: "8px",
            border: "1px solid #DDE2EE",
            background: "#FFFFFF",
            color: "#09122E",
            fontSize: "13px",
            fontWeight: "600",
            cursor: "pointer",
          }}
        >
          <Settings size={15} color="#475569" />
          <span>City Eligibility (&gt;{threshold || 500}) &amp; Sender</span>
        </button>
      </div>

      {/* Filter Bar Card matching 386944 (1).png */}
      <form
        onSubmit={handleApplyFilters}
        style={{
          background: "#FFFFFF",
          border: "1px solid #E8EDF3",
          borderRadius: "12px",
          padding: "12px 14px",
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
          alignItems: "end",
          boxShadow: "0 1px 3px rgba(15, 23, 42, 0.03)",
        }}
      >
        <div style={{ flexShrink: 0 }}>
          <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#334155", marginBottom: "5px" }}>
            Date Range
          </label>
          <div style={{ display: "inline-flex", border: "1px solid #DDE2EE", borderRadius: "8px", overflow: "hidden", height: "36px" }}>
            {[
              { id: "today", label: "Today" },
              { id: "week", label: "This Week" },
              { id: "month", label: "This Month" },
            ].map((item, idx) => {
              const isSelected = filters.range === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleRangeClick(item.id)}
                  style={{
                    border: "none",
                    borderLeft: idx > 0 ? "1px solid #DDE2EE" : "none",
                    padding: "0 9px",
                    fontSize: "12px",
                    fontWeight: isSelected ? "600" : "500",
                    background: isSelected ? "#1D4ED8" : "#FFFFFF",
                    color: isSelected ? "#FFFFFF" : "#334155",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ flexShrink: 0 }}>
          <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#334155", marginBottom: "5px" }}>
            From
          </label>
          <input
            type="date"
            value={filters.from}
            onChange={(e) => setFilters((prev) => ({ ...prev, range: "custom", from: e.target.value }))}
            style={{ width: "122px", height: "36px", padding: "0 7px", borderRadius: "8px", border: "1px solid #DDE2EE", fontSize: "12px", color: "#0F172A" }}
          />
        </div>

        <div style={{ flexShrink: 0 }}>
          <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#334155", marginBottom: "5px" }}>
            To
          </label>
          <input
            type="date"
            value={filters.to}
            onChange={(e) => setFilters((prev) => ({ ...prev, range: "custom", to: e.target.value }))}
            style={{ width: "122px", height: "36px", padding: "0 7px", borderRadius: "8px", border: "1px solid #DDE2EE", fontSize: "12px", color: "#0F172A" }}
          />
        </div>

        <div style={{ minWidth: "84px", flex: "0.9 1 84px" }}>
          <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#334155", marginBottom: "5px" }}>
            Content Type
          </label>
          <select
            value={filters.targetType}
            onChange={(e) => setFilters((prev) => ({ ...prev, targetType: e.target.value }))}
            style={{ width: "100%", height: "36px", padding: "0 7px", borderRadius: "8px", border: "1px solid #DDE2EE", fontSize: "12px", background: "#fff" }}
          >
            <option value="">All</option>
            <option value="interest">Interest</option>
            <option value="industry">Industry</option>
          </select>
        </div>

        <div style={{ minWidth: "108px", flex: "1.1 1 108px" }}>
          <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#334155", marginBottom: "5px" }}>
            Category
          </label>
          <select
            value={filters.category}
            onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
            style={{ width: "100%", height: "36px", padding: "0 7px", borderRadius: "8px", border: "1px solid #DDE2EE", fontSize: "12px", background: "#fff" }}
          >
            <option value="">All Categories</option>
            {allCategories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <div style={{ minWidth: "80px", flex: "0.8 1 80px" }}>
          <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#334155", marginBottom: "5px" }}>
            Age Group
          </label>
          <select
            value={filters.ageGroup}
            onChange={(e) => setFilters((prev) => ({ ...prev, ageGroup: e.target.value }))}
            style={{ width: "100%", height: "36px", padding: "0 7px", borderRadius: "8px", border: "1px solid #DDE2EE", fontSize: "12px", background: "#fff" }}
          >
            <option value="">All</option>
            {AGE_BRACKETS.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>

        <div style={{ minWidth: "100px", flex: "1 1 100px" }}>
          <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#334155", marginBottom: "5px" }}>
            Content Mode
          </label>
          <select
            value={filters.contentMode}
            onChange={(e) => setFilters((prev) => ({ ...prev, contentMode: e.target.value }))}
            style={{ width: "100%", height: "36px", padding: "0 7px", borderRadius: "8px", border: "1px solid #DDE2EE", fontSize: "12px", background: "#fff" }}
          >
            <option value="">All</option>
            {CONTENT_MODES.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            height: "36px",
            padding: "0 13px",
            borderRadius: "8px",
            border: "none",
            background: "#1D4ED8",
            color: "#FFFFFF",
            fontSize: "12px",
            fontWeight: "600",
            cursor: "pointer",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          <Filter size={13} />
          <span>Apply Filters</span>
        </button>
      </form>

      {/* 4 Tinted KPI Summary Cards matching 386944 (1).png */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "16px",
        }}
      >
        <div
          style={{
            background: "linear-gradient(135deg, #FFFFFF 0%, #EFF6FF 100%)",
            border: "1px solid #DBEAFE",
            borderRadius: "14px",
            padding: "18px 20px",
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div style={{ width: "44px", height: "44px", borderRadius: "50%", background: "#DBEAFE", color: "#2563EB", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Layers size={20} />
          </div>
          <div>
            <div style={{ fontSize: "13px", fontWeight: "500", color: "#334155" }}>Total Prompts</div>
            <div style={{ fontSize: "28px", fontWeight: "700", color: "#09122E", lineHeight: "1.2", marginTop: "2px" }}>
              {loading ? "—" : (summary.totalPrompts || 0).toLocaleString()}
            </div>
          </div>
        </div>

        <div
          style={{
            background: "linear-gradient(135deg, #FFFFFF 0%, #ECFDF5 100%)",
            border: "1px solid #D1FAE5",
            borderRadius: "14px",
            padding: "18px 20px",
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div style={{ width: "44px", height: "44px", borderRadius: "50%", background: "#D1FAE5", color: "#16A34A", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Play size={20} />
          </div>
          <div>
            <div style={{ fontSize: "13px", fontWeight: "500", color: "#334155" }}>Active Prompts</div>
            <div style={{ fontSize: "28px", fontWeight: "700", color: "#09122E", lineHeight: "1.2", marginTop: "2px" }}>
              {loading ? "—" : (summary.activePrompts || 0).toLocaleString()}
            </div>
          </div>
        </div>

        <div
          style={{
            background: "linear-gradient(135deg, #FFFFFF 0%, #F5F3FF 100%)",
            border: "1px solid #EDE9FE",
            borderRadius: "14px",
            padding: "18px 20px",
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div style={{ width: "44px", height: "44px", borderRadius: "50%", background: "#EDE9FE", color: "#6D28D9", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div style={{ fontSize: "13px", fontWeight: "500", color: "#334155" }}>Successful Queries</div>
            <div style={{ fontSize: "28px", fontWeight: "700", color: "#09122E", lineHeight: "1.2", marginTop: "2px" }}>
              {loading ? "—" : (summary.successfulQueries || 0).toLocaleString()}
            </div>
            <div style={{ fontSize: "11px", color: "#5B21B6", fontWeight: "600", marginTop: "4px" }}>
              Week: {(summary.weeklySuccessfulQueries || 0).toLocaleString()} &bull; Month: {(summary.monthlySuccessfulQueries || 0).toLocaleString()}
            </div>
          </div>
        </div>

        <div
          style={{
            background: "linear-gradient(135deg, #FFFFFF 0%, #F0F7FF 100%)",
            border: "1px solid #DBEAFE",
            borderRadius: "14px",
            padding: "18px 20px",
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div style={{ width: "44px", height: "44px", borderRadius: "50%", background: "#DBEAFE", color: "#1D4ED8", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <BarChart2 size={20} />
          </div>
          <div>
            <div style={{ fontSize: "13px", fontWeight: "500", color: "#334155" }}>Success Rate</div>
            <div style={{ fontSize: "28px", fontWeight: "700", color: "#09122E", lineHeight: "1.2", marginTop: "2px" }}>
              {loading ? "—" : `${summary.successRate || 0}%`}
            </div>
          </div>
        </div>
      </div>

      {/* Bar Chart Card: Successful Queries Over Time */}
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #E8EDF3",
          borderRadius: "14px",
          padding: "20px 24px",
          boxShadow: "0 1px 3px rgba(15, 23, 42, 0.03)",
        }}
      >
        <h3 style={{ margin: "0 0 18px", fontSize: "17px", fontWeight: "700", color: "#09122E" }}>
          Successful Queries Over Time
        </h3>

        {chartSeries.length === 0 ? (
          <div style={{ padding: "48px 16px", textAlign: "center", color: "#64748B", fontSize: "13px" }}>
            No query runs recorded in the selected date range yet.
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "stretch", gap: "12px", height: "230px" }}>
            {/* Y-Axis Vertical Title */}
            <div
              style={{
                writingMode: "vertical-rl",
                transform: "rotate(180deg)",
                fontSize: "12px",
                color: "#475569",
                fontWeight: "500",
                textAlign: "center",
                paddingBottom: "28px",
              }}
            >
              Successful Queries
            </div>

            {/* Y-Axis Scale Numbers */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                paddingBottom: "28px",
                fontSize: "12px",
                color: "#475569",
                textAlign: "right",
                minWidth: "38px",
              }}
            >
              {yTicks.map((tick, idx) => (
                <span key={`${tick}-${idx}`}>{tick.toLocaleString()}</span>
              ))}
            </div>

            {/* Chart Plot Area */}
            <div style={{ flex: 1, position: "relative", display: "flex", flexDirection: "column" }}>
              <div style={{ flex: 1, position: "relative", borderLeft: "1px solid #CBD5E1", borderBottom: "1px solid #CBD5E1" }}>
                {/* Dashed Grid Lines */}
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    pointerEvents: "none",
                  }}
                >
                  {yTicks.map((t, idx) => (
                    <div
                      key={`${t}-line-${idx}`}
                      style={{
                        borderTop: idx < yTicks.length - 1 ? "1px dashed #E2E8F0" : "none",
                        width: "100%",
                      }}
                    />
                  ))}
                </div>

                {/* Vertical Bars */}
                <div
                  style={{
                    position: "relative",
                    zIndex: 1,
                    height: "100%",
                    display: "flex",
                    alignItems: "flex-end",
                    justifyContent: "space-around",
                    padding: "0 18px",
                    gap: "12px",
                  }}
                >
                  {chartSeries.map((point) => {
                    const pct = yMax > 0 ? Math.min(100, (point.successfulQueries / yMax) * 100) : 0;
                    return (
                      <div
                        key={point.dateStr}
                        style={{
                          flex: "1 1 0",
                          maxWidth: "82px",
                          height: "100%",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "flex-end",
                          alignItems: "center",
                        }}
                      >
                        <span style={{ fontSize: "12px", fontWeight: "700", color: "#09122E", marginBottom: "5px" }}>
                          {point.successfulQueries.toLocaleString()}
                        </span>
                        <div
                          style={{
                            width: "100%",
                            height: `${Math.max(pct, point.successfulQueries > 0 ? 4 : 0)}%`,
                            background: "#005AD2",
                            borderRadius: "3px 3px 0 0",
                            transition: "height 0.25s ease",
                          }}
                          title={`${point.label}: ${point.successfulQueries} successful of ${point.queriesRun} queries`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* X-Axis Labels */}
              <div
                style={{
                  height: "28px",
                  display: "flex",
                  justifyContent: "space-around",
                  alignItems: "center",
                  padding: "0 18px",
                  gap: "12px",
                  fontSize: "12px",
                  color: "#334155",
                }}
              >
                {chartSeries.map((point) => (
                  <div
                    key={`${point.dateStr}-lbl`}
                    style={{ flex: "1 1 0", maxWidth: "90px", textAlign: "center", whiteSpace: "nowrap" }}
                  >
                    {point.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Detailed Runs Table Card matching 386944 (1).png */}
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #E8EDF3",
          borderRadius: "14px",
          overflow: "hidden",
          boxShadow: "0 1px 3px rgba(15, 23, 42, 0.03)",
        }}
      >
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ background: "#FAFBFD", borderBottom: "1px solid #E8EDF3", textAlign: "left", color: "#0F172A" }}>
                <th style={{ padding: "14px 18px", fontWeight: "600" }}>Date</th>
                <th style={{ padding: "14px 14px", fontWeight: "600" }}>Content Type</th>
                <th style={{ padding: "14px 14px", fontWeight: "600" }}>Category</th>
                <th style={{ padding: "14px 14px", fontWeight: "600" }}>Age Group</th>
                <th style={{ padding: "14px 14px", fontWeight: "600" }}>Content Mode</th>
                <th style={{ padding: "14px 14px", fontWeight: "600", textAlign: "right" }}>Queries Run</th>
                <th style={{ padding: "14px 14px", fontWeight: "600", textAlign: "right" }}>Successful Queries</th>
                <th style={{ padding: "14px 18px", fontWeight: "600", textAlign: "right" }}>Success Rate</th>
              </tr>
            </thead>
            <tbody>
              {loading && rows.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: "36px", textAlign: "center", color: "#64748B" }}>
                    Loading query logs...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: "36px", textAlign: "center", color: "#64748B" }}>
                    No prompt query executions recorded in this date range.
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => {
                  const isInterest = row.targetType === "interest";
                  const modeStyle = getContentModeStyle(row.contentMode);
                  const ages = Array.isArray(row.ageGroups) && row.ageGroups.length > 0 ? row.ageGroups : ["All"];
                  const isAllAges = ages.includes("All");

                  return (
                    <tr key={`${row.dateStr}-${row.category}-${idx}`} style={{ borderBottom: "1px solid #F1F5F9" }}>
                      <td style={{ padding: "13px 18px", color: "#0F172A", whiteSpace: "nowrap" }}>
                        {row.dateLabel}
                      </td>
                      <td style={{ padding: "13px 14px", whiteSpace: "nowrap" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            padding: "4px 10px",
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: "600",
                            background: isInterest ? "#EFF6FF" : "#EEF2FF",
                            color: isInterest ? "#2563EB" : "#4F46E5",
                          }}
                        >
                          {isInterest ? <BookOpen size={13} /> : <Briefcase size={13} />}
                          {isInterest ? "Interest" : "Industry"}
                        </span>
                      </td>
                      <td style={{ padding: "13px 14px", fontWeight: "500", color: "#0F172A" }}>
                        {row.category}
                      </td>
                      <td style={{ padding: "13px 14px", whiteSpace: "nowrap" }}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "3px 10px",
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: "600",
                            background: isAllAges ? "#EFF6FF" : "#FEF3C7",
                            color: isAllAges ? "#1D4ED8" : "#92400E",
                          }}
                        >
                          {isAllAges ? "All" : ages.join(", ")}
                        </span>
                      </td>
                      <td style={{ padding: "13px 14px", whiteSpace: "nowrap" }}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "3px 10px",
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: "600",
                            background: modeStyle.bg,
                            color: modeStyle.color,
                          }}
                        >
                          {row.contentMode}
                        </span>
                      </td>
                      <td style={{ padding: "13px 14px", textAlign: "right", color: "#0F172A", fontWeight: "500" }}>
                        {(row.queriesRun || 0).toLocaleString()}
                      </td>
                      <td style={{ padding: "13px 14px", textAlign: "right", color: "#0F172A", fontWeight: "500" }}>
                        {(row.successfulQueries || 0).toLocaleString()}
                      </td>
                      <td style={{ padding: "13px 18px", textAlign: "right" }}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "3px 10px",
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: "600",
                            background: "#DCFCE7",
                            color: "#15803D",
                          }}
                        >
                          {row.successRate}%
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr style={{ background: "#F4F8FF", borderTop: "1px solid #E2E8F0", fontWeight: "700", color: "#09122E" }}>
                <td style={{ padding: "14px 18px" }}>Total</td>
                <td style={{ padding: "14px 14px" }}>—</td>
                <td style={{ padding: "14px 14px" }}>—</td>
                <td style={{ padding: "14px 14px" }}>—</td>
                <td style={{ padding: "14px 14px" }}>—</td>
                <td style={{ padding: "14px 14px", textAlign: "right" }}>
                  {(summary.queriesRun || 0).toLocaleString()}
                </td>
                <td style={{ padding: "14px 14px", textAlign: "right" }}>
                  {(summary.successfulQueries || 0).toLocaleString()}
                </td>
                <td style={{ padding: "14px 18px", textAlign: "right" }}>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "3px 10px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: "700",
                      background: "#DCFCE7",
                      color: "#15803D",
                    }}
                  >
                    {summary.successRate || 0}%
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* City Eligibility (>500 users) & Sender Controls Drawer/Modal */}
      {showCityModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            zIndex: 10000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={() => setShowCityModal(false)}
        >
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "740px",
              maxHeight: "88vh",
              overflowY: "auto",
              padding: "24px",
              boxShadow: "0 20px 45px rgba(0, 0, 0, 0.2)",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "700", color: "#09122E" }}>
                  City Eligibility (&gt;{threshold || 500} Users) &amp; Sender
                </h3>
                <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#64748B" }}>
                  Interest prompts publish for any city with &gt;{threshold || 500} total users; Industry prompts check &gt;{threshold || 500} matching industry users in the city.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCityModal(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748B" }}
              >
                <X size={20} />
              </button>
            </div>

            <div
              style={{
                background: "#F8FAFC",
                border: "1px solid #E2E8F0",
                borderRadius: "10px",
                padding: "12px 14px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", fontSize: "12px" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", color: senderInfo?.found ? "#065F46" : "#991B1B", fontWeight: "600" }}>
                  {senderInfo?.found ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                  {senderInfo?.found ? `${senderInfo.fullName} (${senderInfo.phoneNumber})` : `Mobile ${settingsState.senderMobile} not found`}
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                  <Phone size={13} color="#64748B" />
                  <input
                    type="text"
                    value={settingsState.senderMobile}
                    onChange={(e) => setSettingsState((prev) => ({ ...prev, senderMobile: e.target.value }))}
                    style={{ width: "115px", padding: "5px 8px", borderRadius: "6px", border: "1px solid #CBD5E1", fontSize: "12px", background: "#fff" }}
                  />
                </span>
                <label style={{ display: "inline-flex", alignItems: "center", gap: "5px", cursor: "pointer", color: "#334155" }}>
                  <input
                    type="checkbox"
                    checked={settingsState.isEnabled}
                    onChange={(e) => setSettingsState((prev) => ({ ...prev, isEnabled: e.target.checked }))}
                    style={{ accentColor: "#EA650A" }}
                  />
                  <span>Cron Enabled</span>
                </label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: "5px", cursor: "pointer", color: "#334155" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(settingsState.metroOnly)}
                    onChange={(e) => setSettingsState((prev) => ({ ...prev, metroOnly: e.target.checked }))}
                    style={{ accentColor: "#EA650A" }}
                  />
                  <span>Metro Cities Only</span>
                </label>
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  disabled={savingSettings}
                  style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #CBD5E1", background: "#fff", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}
                >
                  {savingSettings ? "Saving..." : "Save"}
                </button>
              </div>

              <button
                type="button"
                onClick={handleRunDaily}
                disabled={runningDaily}
                className="add-btn"
                style={{ padding: "7px 12px", fontSize: "12px" }}
              >
                <Send size={13} />
                <span>{runningDaily ? "Running..." : "Run Daily Prompts Now"}</span>
              </button>
            </div>

            {combos.length === 0 ? (
              <div style={{ padding: "30px", textAlign: "center", color: "#64748B" }}>
                No prompts configured yet.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {combos.map((combo) => (
                  <div
                    key={`${combo.targetType}:${combo.targetValue}`}
                    style={{ border: "1px solid #E2E8F0", borderRadius: "10px", padding: "12px 14px" }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", flexWrap: "wrap", gap: "8px" }}>
                      <div style={{ fontWeight: "700", fontSize: "13px", color: "#09122E" }}>
                        {combo.targetType === "industry" ? "Industry (Jobs)" : "Interest (Articles)"}: {combo.targetValue}
                      </div>
                      <span
                        style={{
                          fontSize: "12px",
                          fontWeight: "600",
                          padding: "3px 10px",
                          borderRadius: "20px",
                          background: combo.eligibleCitiesCount > 0 ? "#DCFCE7" : "#FEF2F2",
                          color: combo.eligibleCitiesCount > 0 ? "#15803D" : "#B91C1C",
                        }}
                      >
                        {combo.eligibleCitiesCount} Eligible Cit{combo.eligibleCitiesCount === 1 ? "y" : "ies"} (&gt;{threshold} users)
                      </span>
                    </div>

                    {combo.cities.length === 0 ? (
                      <div style={{ fontSize: "12px", color: "#94A3B8" }}>No users in any city for this category yet.</div>
                    ) : (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                        {combo.cities.map((c) => (
                          <span
                            key={String(c.cityId)}
                            style={{
                              fontSize: "12px",
                              padding: "4px 10px",
                              borderRadius: "6px",
                              border: `1px solid ${c.isEligible ? "#86EFAC" : "#E2E8F0"}`,
                              background: c.isEligible ? "#F0FDF4" : "#F8FAFC",
                              color: c.isEligible ? "#166534" : "#64748B",
                              fontWeight: c.isEligible ? "600" : "400",
                            }}
                          >
                            {c.cityName}{c.isMetroCity ? " (Metro)" : ""}: {c.userCount} user{c.userCount === 1 ? "" : "s"} {c.isEligible ? "✓ Eligible" : `(Skipped ≤${threshold})`}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default QueryAnalytics;
