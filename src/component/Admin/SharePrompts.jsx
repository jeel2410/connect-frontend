import React, { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Search,
  BarChart3,
  Edit3,
  Copy,
  Pause,
  Play,
  Trash2,
  Calendar,
  BookOpen,
  Briefcase,
  Phone,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Send,
  ArrowLeft,
  Info,
  Clock,
} from "lucide-react";
import {
  getSharePrompts,
  getSharePromptsAnalytics,
  createSharePrompt,
  updateSharePrompt,
  toggleSharePrompt,
  deleteSharePrompt,
  updateSharePromptSettings,
  shareSinglePromptNow,
  runDailySharePromptsNow,
  getInterests,
  getIndustries,
} from "../../utils/adminApi";
import { toast } from "react-toastify";

const AGE_BRACKETS = ["20-25", "26-35", "36-50", "51-65", "65+"];
const CONTENT_MODES = ["Latest Updates", "Mixed", "Evergreen"];
const DAY_OPTIONS = [
  { val: 1, short: "Mon", full: "Monday" },
  { val: 2, short: "Tue", full: "Tuesday" },
  { val: 3, short: "Wed", full: "Wednesday" },
  { val: 4, short: "Thu", full: "Thursday" },
  { val: 5, short: "Fri", full: "Friday" },
  { val: 6, short: "Sat", full: "Saturday" },
  { val: 0, short: "Sun", full: "Sunday" },
];

const EMPTY_FORM = {
  targetType: "interest",
  targetValue: "",
  ageGroups: ["All"],
  contentMode: "Latest Updates",
  scheduleType: "custom_days",
  scheduleDays: [1, 4],
  scheduleDayOfMonth: 1,
  scheduleTime: "06:00",
  question: "",
  content: "",
  isActive: true,
};

const TRAILING_ICON_REGEX = /(?:\s*(?:[\u2190-\u2BFF\uFE00-\uFE0F\u200D\u20E3]|[\u{1F000}-\u{1FAFF}]|[\u{E0020}-\u{E007F}]))+$/u;

const hasTrailingIcon = (value = "") => TRAILING_ICON_REGEX.test(String(value).trim());

const normalizeInterestKey = (value = "") =>
  String(value)
    .trim()
    .replace(TRAILING_ICON_REGEX, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/**
 * Deduplicate merged master + DB interests while retaining the variant ending with an icon.
 */
function dedupeInterestOptions(dbInterests = [], masterInterests = []) {
  const byKey = new Map();
  for (const raw of [...dbInterests, ...masterInterests]) {
    const label = String(raw || "").trim();
    if (!label) continue;
    const key = normalizeInterestKey(label) || label.toLowerCase();
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, label);
    } else if (hasTrailingIcon(label) && !hasTrailingIcon(existing)) {
      byKey.set(key, label);
    }
  }
  return Array.from(byKey.values()).sort((a, b) => a.localeCompare(b));
}

const TIME_SLOTS = Array.from({ length: 48 }, (_, idx) => {
  const h = String(Math.floor(idx / 2)).padStart(2, "0");
  const m = idx % 2 === 0 ? "00" : "30";
  return `${h}:${m}`;
});

function formatTime12h(hhmm = "09:00") {
  const [hStr, mStr] = String(hhmm).split(":");
  const h = parseInt(hStr, 10);
  if (Number.isNaN(h)) return hhmm;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${mStr || "00"} ${period}`;
}

function formatScheduleText(prompt) {
  const timeText = formatTime12h(prompt.scheduleTime || "09:00");
  if (prompt.scheduleType === "weekly") {
    const dayNum = Array.isArray(prompt.scheduleDays) && prompt.scheduleDays.length > 0 ? prompt.scheduleDays[0] : 0;
    const dayLabel = DAY_OPTIONS.find((d) => d.val === dayNum)?.full || "Sunday";
    return `Weekly (${dayLabel}) at ${timeText}`;
  }
  if (prompt.scheduleType === "custom_days") {
    const days = (prompt.scheduleDays || [])
      .map((num) => DAY_OPTIONS.find((d) => d.val === num)?.short)
      .filter(Boolean);
    return `${days.length > 0 ? days.join(", ") : "Specific Days"} at ${timeText}`;
  }
  if (prompt.scheduleType === "monthly") {
    return `Monthly (Day ${prompt.scheduleDayOfMonth || 1}) at ${timeText}`;
  }
  return `Daily at ${timeText}`;
}

function getContentModeStyle(mode) {
  if (mode === "Evergreen") return { bg: "#DCFCE7", color: "#15803D" };
  if (mode === "Mixed") return { bg: "#DBEAFE", color: "#1D4ED8" };
  return { bg: "#EDE9FE", color: "#6D28D9" };
}

const SharePrompts = ({ onOpenAnalytics }) => {
  const [prompts, setPrompts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 8,
  });
  const [settings, setSettings] = useState({
    isEnabled: true,
    senderMobile: "9840396886",
    minCityUsers: 500,
    metroOnly: false,
  });
  const [senderInfo, setSenderInfo] = useState(null);

  const [interestOptions, setInterestOptions] = useState([]);
  const [masterInterestOptions, setMasterInterestOptions] = useState([]);
  const [industryOptions, setIndustryOptions] = useState([]);

  const [filters, setFilters] = useState({
    targetType: "",
    category: "",
    ageGroup: "",
    contentMode: "",
    status: "",
    search: "",
    page: 1,
  });

  const [loading, setLoading] = useState(true);
  const [runningDaily, setRunningDaily] = useState(false);
  const [sharingPromptId, setSharingPromptId] = useState(null);
  const [savingSender, setSavingSender] = useState(false);

  // Page view mode: 'list' | 'form' | 'analytics' (rendered inline on current page, no modal)
  const [activeView, setActiveView] = useState("list");
  const [editingPrompt, setEditingPrompt] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [customGroupMode, setCustomGroupMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsData, setAnalyticsData] = useState(null);

  const fetchPrompts = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getSharePrompts({ ...filters, limit: 8 });
      if (res.success && res.data) {
        setPrompts(res.data.prompts || []);
        setCategories(res.data.categories || []);
        if (Array.isArray(res.data.masterInterests)) {
          setMasterInterestOptions(res.data.masterInterests);
        }
        if (res.data.pagination) setPagination(res.data.pagination);
        if (res.data.settings) setSettings(res.data.settings);
        setSenderInfo(res.data.senderInfo || null);
      }
    } catch (err) {
      toast.error(err.message || "Failed to fetch Share Prompts");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(fetchPrompts, filters.search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [fetchPrompts, filters.search]);

  useEffect(() => {
    const loadMasterLists = async () => {
      try {
        const [intRes, indRes] = await Promise.all([
          getInterests(1, 500, "", true),
          getIndustries(1, 500, "", true),
        ]);
        const interests = (intRes?.data?.interests || intRes?.interests || []).map((i) => i.name).filter(Boolean);
        const industries = (indRes?.data?.industries || indRes?.industries || []).map((i) => i.name).filter(Boolean);
        setInterestOptions(interests);
        setIndustryOptions(industries);
      } catch (err) {
        console.error("Error loading interests/industries:", err);
      }
    };
    loadMasterLists();
  }, []);

  const updateFilter = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value, page: 1 }));
  };

  const handleSelectAll = (checked) => {
    setSelectedIds(checked ? prompts.map((p) => p._id) : []);
  };

  const handleToggleSelectRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleOpenAnalytics = async () => {
    if (typeof onOpenAnalytics === "function") {
      onOpenAnalytics();
      return;
    }
    setActiveView("analytics");
    try {
      setAnalyticsLoading(true);
      const res = await getSharePromptsAnalytics();
      if (res.success && res.data) {
        setAnalyticsData(res.data);
      }
    } catch (err) {
      toast.error(err.message || "Failed to load query analytics");
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const handleSaveSenderSettings = async () => {
    try {
      setSavingSender(true);
      const res = await updateSharePromptSettings({
        isEnabled: settings.isEnabled,
        senderMobile: settings.senderMobile,
        metroOnly: settings.metroOnly,
      });
      if (res.success && res.data) {
        if (res.data.settings) setSettings(res.data.settings);
        if (res.data.senderInfo) setSenderInfo(res.data.senderInfo);
        toast.success("Sender & schedule settings updated");
      }
    } catch (err) {
      toast.error(err.message || "Failed to save settings");
    } finally {
      setSavingSender(false);
    }
  };

  const handleRunDaily = async () => {
    try {
      setRunningDaily(true);
      const res = await runDailySharePromptsNow();
      if ((res.data?.shared || 0) > 0) {
        toast.success(res.message || "Daily prompts published");
      } else {
        toast.info(res.message || "No eligible cities (> 500 users) left today");
      }
      await fetchPrompts();
    } catch (err) {
      toast.error(err.message || "Failed to run daily share prompts");
    } finally {
      setRunningDaily(false);
    }
  };

  const handleShareSingleNow = async (prompt) => {
    try {
      setSharingPromptId(prompt._id);
      const res = await shareSinglePromptNow(prompt._id);
      if ((res.data?.shared || 0) > 0) {
        toast.success(res.message || "Prompt published to eligible cities (> 500 users)");
      } else {
        toast.warning(res.message || "Skipped: no city exceeds 500 users");
      }
      await fetchPrompts();
    } catch (err) {
      toast.error(err.message || "Failed to execute prompt");
    } finally {
      setSharingPromptId(null);
    }
  };

  const handleToggle = async (prompt) => {
    try {
      const res = await toggleSharePrompt(prompt._id);
      toast.success(res.message || "Prompt status updated");
      await fetchPrompts();
    } catch (err) {
      toast.error(err.message || "Failed to update status");
    }
  };

  const handleDelete = async (prompt) => {
    if (!window.confirm(`Delete prompt ${prompt.promptCode || ""} (${prompt.targetValue})?`)) return;
    try {
      await deleteSharePrompt(prompt._id);
      toast.success("Prompt deleted");
      await fetchPrompts();
    } catch (err) {
      toast.error(err.message || "Failed to delete prompt");
    }
  };

  const combinedInterestOptions = dedupeInterestOptions(interestOptions, masterInterestOptions);

  const openCreateView = () => {
    setEditingPrompt(null);
    const defaultVal = combinedInterestOptions[0] || "";
    setFormData({
      ...EMPTY_FORM,
      targetType: "interest",
      targetValue: defaultVal,
      ageGroups: ["All"],
    });
    setCustomGroupMode(combinedInterestOptions.length === 0);
    setActiveView("form");
  };

  const openEditView = (prompt) => {
    setEditingPrompt(prompt);
    const opts = prompt.targetType === "industry" ? industryOptions : combinedInterestOptions;
    const isCustom = !opts.some((opt) => opt.toLowerCase() === (prompt.targetValue || "").toLowerCase());
    setFormData({
      targetType: prompt.targetType || "interest",
      targetValue: prompt.targetValue || "",
      ageGroups: Array.isArray(prompt.ageGroups) && prompt.ageGroups.length > 0 ? prompt.ageGroups : ["All"],
      contentMode: prompt.contentMode || "Latest Updates",
      scheduleType: prompt.scheduleType || "daily",
      scheduleDays: Array.isArray(prompt.scheduleDays) ? prompt.scheduleDays : [1, 4],
      scheduleDayOfMonth: prompt.scheduleDayOfMonth || 1,
      scheduleTime: prompt.scheduleTime || "06:00",
      question: prompt.question || "",
      content: prompt.content || "",
      isActive: prompt.isActive !== false,
    });
    setCustomGroupMode(isCustom || opts.length === 0);
    setActiveView("form");
  };

  const handleTargetTypeChange = (nextType) => {
    const opts = nextType === "industry" ? industryOptions : combinedInterestOptions;
    setFormData((prev) => ({
      ...prev,
      targetType: nextType,
      targetValue: opts[0] || "",
    }));
    setCustomGroupMode(opts.length === 0);
  };

  const handleToggleAllAges = (checked) => {
    if (checked) {
      setFormData((prev) => ({ ...prev, ageGroups: ["All"] }));
    } else {
      setFormData((prev) => ({ ...prev, ageGroups: ["26-35"] }));
    }
  };

  const handleToggleAgeBracket = (bracket) => {
    setFormData((prev) => {
      const current = prev.ageGroups.includes("All") ? [] : [...prev.ageGroups];
      const next = current.includes(bracket)
        ? current.filter((b) => b !== bracket)
        : [...current, bracket];
      if (next.length === 0 || next.length === AGE_BRACKETS.length) {
        return { ...prev, ageGroups: ["All"] };
      }
      return { ...prev, ageGroups: next };
    });
  };

  const handleToggleScheduleDay = (dayNum) => {
    setFormData((prev) => {
      const current = Array.isArray(prev.scheduleDays) ? [...prev.scheduleDays] : [];
      const next = current.includes(dayNum)
        ? current.filter((d) => d !== dayNum)
        : [...current, dayNum];
      return { ...prev, scheduleDays: next };
    });
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!formData.targetValue.trim()) {
      toast.error("Please choose or enter an Interest or Industry category");
      return;
    }

    try {
      setSubmitting(true);
      if (editingPrompt) {
        await updateSharePrompt(editingPrompt._id, formData);
        toast.success("Prompt updated successfully");
      } else {
        await createSharePrompt(formData);
        toast.success("Prompt created successfully");
      }
      setActiveView("list");
      await fetchPrompts();
    } catch (err) {
      toast.error(err.message || "Failed to save prompt");
    } finally {
      setSubmitting(false);
    }
  };

  const activeDropdownOptions = formData.targetType === "industry" ? industryOptions : combinedInterestOptions;
  const allAgesSelected = formData.ageGroups.includes("All") || formData.ageGroups.length === 0;
  const allCategoryChoices = Array.from(new Set([...categories, ...combinedInterestOptions, ...industryOptions])).sort();

  const startIndex = pagination.totalItems === 0 ? 0 : (pagination.currentPage - 1) * pagination.itemsPerPage + 1;
  const endIndex = Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems);
  const allOnPageSelected = prompts.length > 0 && prompts.every((p) => selectedIds.includes(p._id));
  const pageNumbers = Array.from({ length: pagination.totalPages || 1 }, (_, i) => i + 1);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      {/* Page Header Row */}
      {activeView === "form" ? (
        <div style={{ marginBottom: "4px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#64748B", marginBottom: "8px" }}>
            <button
              type="button"
              onClick={() => setActiveView("list")}
              style={{ background: "none", border: "none", padding: 0, color: "#475569", fontSize: "13px", fontWeight: "500", cursor: "pointer" }}
            >
              Share Prompts
            </button>
            <span>&gt;</span>
            <span style={{ color: "#0F172A", fontWeight: "600" }}>
              {editingPrompt ? `Edit Prompt (${editingPrompt.promptCode || ""})` : "Add Prompt"}
            </span>
          </div>
          <h1 className="admin-title" style={{ marginBottom: "6px" }}>
            {editingPrompt ? "Edit Prompt" : "Add Prompt"}
          </h1>
          <p className="admin-subtitle" style={{ margin: 0 }}>
            {editingPrompt
              ? "Update prompt configuration, schedule, and target group."
              : "Create a new prompt to automatically generate articles (Interests) or job opportunities (Industries)."}
          </p>
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: "16px",
            marginBottom: "4px",
          }}
        >
          <div>
            <h1 className="admin-title" style={{ marginBottom: "6px" }}>Share Prompts</h1>
            <p className="admin-subtitle" style={{ margin: 0 }}>
              Create, schedule and manage prompts to automatically generate articles (Interests) or job opportunities (Industries) for your community.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px", paddingTop: "4px" }}>
            {activeView !== "list" ? (
              <button
                type="button"
                onClick={() => setActiveView("list")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "10px 16px",
                  borderRadius: "8px",
                  border: "1px solid #DDE2EE",
                  background: "#FFFFFF",
                  color: "#09122E",
                  fontSize: "14px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                <ArrowLeft size={16} />
                <span>Back to Prompts</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={openCreateView}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "10px 18px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#EA650A",
                    color: "#FFFFFF",
                    fontSize: "14px",
                    fontWeight: "600",
                    cursor: "pointer",
                    boxShadow: "0 2px 6px rgba(234, 101, 10, 0.22)",
                  }}
                >
                  <Plus size={16} />
                  <span>Add Prompt</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenAnalytics}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "10px 16px",
                    borderRadius: "8px",
                    border: "1px solid #DDE2EE",
                    background: "#FFFFFF",
                    color: "#09122E",
                    fontSize: "14px",
                    fontWeight: "500",
                    cursor: "pointer",
                  }}
                >
                  <BarChart3 size={16} color="#475569" />
                  <span>Query Analytics</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* VIEW 1: ADD / EDIT PROMPT FORM MATCHING REFERENCE SCREENSHOT */}
      {activeView === "form" && (
        <div
          style={{
            background: "#FFFFFF",
            border: "1px solid #E8EDF3",
            borderRadius: "14px",
            padding: "24px 28px",
            boxShadow: "0 1px 3px rgba(15, 23, 42, 0.03)",
          }}
        >
          <form onSubmit={handleSubmitForm} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {/* Top Two-Zone Section: Content Type + Category/Mode (Left) & How it works (Right) */}
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 2fr) minmax(250px, 1fr)", gap: "20px", alignItems: "start" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                {/* Content Type Radio Cards */}
                <div>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: "700", color: "#09122E", marginBottom: "10px" }}>
                    Content Type <span style={{ color: "#EA650A" }}>*</span>
                  </label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                    {[
                      {
                        type: "interest",
                        title: "Interest",
                        subtitle: "Generate articles and content on a topic",
                        icon: <BookOpen size={20} color="#2563EB" />,
                      },
                      {
                        type: "industry",
                        title: "Industry",
                        subtitle: "Find and list job opportunities",
                        icon: <Briefcase size={20} color="#6D28D9" />,
                      },
                    ].map((opt) => {
                      const selected = formData.targetType === opt.type;
                      return (
                        <button
                          key={opt.type}
                          type="button"
                          onClick={() => handleTargetTypeChange(opt.type)}
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: "12px",
                            padding: "16px",
                            borderRadius: "10px",
                            border: `1.5px solid ${selected ? "#F59E0B" : "#E2E8F0"}`,
                            background: selected ? "#FFF8F1" : "#FFFFFF",
                            cursor: "pointer",
                            textAlign: "left",
                            transition: "all 0.15s ease",
                          }}
                        >
                          <span
                            style={{
                              width: "18px",
                              height: "18px",
                              borderRadius: "50%",
                              border: `1.5px solid ${selected ? "#EA650A" : "#CBD5E1"}`,
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              marginTop: "2px",
                              flexShrink: 0,
                              background: "#FFFFFF",
                            }}
                          >
                            {selected && (
                              <span style={{ width: "9px", height: "9px", borderRadius: "50%", background: "#EA650A" }} />
                            )}
                          </span>
                          <span style={{ marginTop: "1px", flexShrink: 0 }}>{opt.icon}</span>
                          <div>
                            <div style={{ fontSize: "15px", fontWeight: "700", color: "#09122E", marginBottom: "3px" }}>
                              {opt.title}
                            </div>
                            <div style={{ fontSize: "12px", color: "#475569", lineHeight: "1.4" }}>
                              {opt.subtitle}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Category + Content Mode Row */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <label style={{ fontSize: "13px", fontWeight: "700", color: "#09122E" }}>
                        Category <span style={{ color: "#EA650A" }}>*</span>
                      </label>
                      {activeDropdownOptions.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomGroupMode((prev) => !prev);
                            setFormData((prev) => ({
                              ...prev,
                              targetValue: !customGroupMode ? "" : (activeDropdownOptions[0] || ""),
                            }));
                          }}
                          style={{ background: "none", border: "none", color: "#EA650A", fontSize: "11px", fontWeight: "600", cursor: "pointer", padding: 0 }}
                        >
                          {customGroupMode ? "Pick from list" : "Enter custom"}
                        </button>
                      )}
                    </div>

                    {!customGroupMode && activeDropdownOptions.length > 0 ? (
                      <select
                        value={formData.targetValue}
                        onChange={(e) => setFormData((prev) => ({ ...prev, targetValue: e.target.value }))}
                        style={{ width: "100%", height: "42px", padding: "0 12px", borderRadius: "8px", border: "1px solid #DDE2EE", fontSize: "14px", background: "#FFFFFF", color: "#0F172A" }}
                      >
                        {activeDropdownOptions.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={formData.targetValue}
                        onChange={(e) => setFormData((prev) => ({ ...prev, targetValue: e.target.value }))}
                        placeholder={formData.targetType === "industry" ? "e.g., Information Technology" : "e.g., Movies, Environment"}
                        style={{ width: "100%", height: "42px", padding: "0 12px", borderRadius: "8px", border: "1px solid #DDE2EE", fontSize: "14px", color: "#0F172A" }}
                        required
                      />
                    )}
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "13px", fontWeight: "700", color: "#09122E", marginBottom: "6px" }}>
                      Content Mode <span style={{ color: "#EA650A" }}>*</span>
                    </label>
                    <select
                      value={formData.contentMode}
                      onChange={(e) => setFormData((prev) => ({ ...prev, contentMode: e.target.value }))}
                      style={{ width: "100%", height: "42px", padding: "0 12px", borderRadius: "8px", border: "1px solid #DDE2EE", fontSize: "14px", background: "#FFFFFF", color: "#0F172A" }}
                    >
                      {CONTENT_MODES.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Age Group (All selected by default) */}
                <div>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: "700", color: "#09122E", marginBottom: "8px" }}>
                    Age Group
                  </label>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    <label
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "6px 13px",
                        borderRadius: "8px",
                        border: `1px solid ${allAgesSelected ? "#EA650A" : "#DDE2EE"}`,
                        background: allAgesSelected ? "#FFF8F1" : "#FFFFFF",
                        color: allAgesSelected ? "#C2410C" : "#475569",
                        fontSize: "13px",
                        fontWeight: "600",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={allAgesSelected}
                        onChange={(e) => handleToggleAllAges(e.target.checked)}
                        style={{ accentColor: "#EA650A" }}
                      />
                      All Age Groups
                    </label>

                    {AGE_BRACKETS.map((bracket) => {
                      const checked = !allAgesSelected && formData.ageGroups.includes(bracket);
                      return (
                        <label
                          key={bracket}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "6px 13px",
                            borderRadius: "8px",
                            border: `1px solid ${checked ? "#EA650A" : "#DDE2EE"}`,
                            background: checked ? "#FFF8F1" : "#FFFFFF",
                            color: checked ? "#C2410C" : "#475569",
                            fontSize: "13px",
                            fontWeight: "600",
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleToggleAgeBracket(bracket)}
                            style={{ accentColor: "#EA650A" }}
                          />
                          {bracket}
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column: How it works info panel */}
              <div
                style={{
                  background: "#F0F5FF",
                  border: "1px solid #DBEAFE",
                  borderRadius: "10px",
                  padding: "16px 18px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px", fontSize: "14px", fontWeight: "700", color: "#1E3A8A" }}>
                  <Info size={16} color="#2563EB" />
                  <span>How it works</span>
                </div>
                <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13px", color: "#1E293B", lineHeight: "1.6", display: "flex", flexDirection: "column", gap: "8px" }}>
                  <li>
                    <strong>Interest</strong> → Generates an original article (on the selected topic and age group).
                  </li>
                  <li>
                    <strong>Industry</strong> → Searches and lists actual job opportunities (for the selected industry).
                  </li>
                  <li>
                    Publishes Interest prompts for any city with <strong>&gt; {settings.minCityUsers || 500} total users</strong> (and Industry prompts for &gt; {settings.minCityUsers || 500} matching city users), from mobile <strong>{settings.senderMobile}</strong>.
                  </li>
                </ul>
              </div>
            </div>

            {/* Schedule Section Box matching screenshot */}
            <div
              style={{
                background: "#FAFBFD",
                border: "1px solid #E8EDF3",
                borderRadius: "12px",
                padding: "18px 20px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div>
                <div style={{ fontSize: "14px", fontWeight: "700", color: "#09122E" }}>Schedule</div>
                <div style={{ fontSize: "12px", color: "#64748B", marginTop: "2px" }}>
                  Choose when this prompt should be executed.
                </div>
              </div>

              {/* 4 Schedule Mode Pills */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(110px, 1fr))", gap: "12px" }}>
                {[
                  { id: "daily", label: "Daily" },
                  { id: "custom_days", label: "Specific Days" },
                  { id: "weekly", label: "Weekly" },
                  { id: "monthly", label: "Monthly" },
                ].map((item) => {
                  const selected = formData.scheduleType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, scheduleType: item.id }))}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        height: "42px",
                        padding: "0 14px",
                        borderRadius: "8px",
                        border: `1.5px solid ${selected ? "#F59E0B" : "#DDE2EE"}`,
                        background: selected ? "#FFF8F1" : "#FFFFFF",
                        color: "#09122E",
                        fontSize: "13px",
                        fontWeight: selected ? "700" : "500",
                        cursor: "pointer",
                      }}
                    >
                      <span
                        style={{
                          width: "16px",
                          height: "16px",
                          borderRadius: "50%",
                          border: `1.5px solid ${selected ? "#EA650A" : "#CBD5E1"}`,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          background: "#FFFFFF",
                          flexShrink: 0,
                        }}
                      >
                        {selected && <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#EA650A" }} />}
                      </span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Schedule Days / Execution Time (IST) Row */}
              <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.8fr) minmax(220px, 1fr)", gap: "20px", alignItems: "center" }}>
                <div style={{ paddingRight: "16px", borderRight: "1px solid #E2E8F0" }}>
                  {formData.scheduleType === "custom_days" && (
                    <>
                      <div style={{ fontSize: "13px", fontWeight: "700", color: "#09122E", marginBottom: "10px" }}>
                        Specific Days of the Week <span style={{ color: "#EA650A" }}>*</span>
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "14px" }}>
                        {DAY_OPTIONS.map((d) => {
                          const checked = formData.scheduleDays.includes(d.val);
                          return (
                            <label
                              key={d.val}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                fontSize: "13px",
                                color: "#0F172A",
                                fontWeight: "500",
                                cursor: "pointer",
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleScheduleDay(d.val)}
                                style={{ accentColor: "#EA650A", width: "16px", height: "16px", cursor: "pointer" }}
                              />
                              <span>{d.short}</span>
                            </label>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {formData.scheduleType === "weekly" && (
                    <>
                      <div style={{ fontSize: "13px", fontWeight: "700", color: "#09122E", marginBottom: "8px" }}>
                        Day of the Week <span style={{ color: "#EA650A" }}>*</span>
                      </div>
                      <select
                        value={formData.scheduleDays[0] ?? 0}
                        onChange={(e) => setFormData((prev) => ({ ...prev, scheduleDays: [Number(e.target.value)] }))}
                        style={{ width: "240px", height: "40px", padding: "0 12px", borderRadius: "8px", border: "1px solid #DDE2EE", fontSize: "13px", background: "#FFFFFF" }}
                      >
                        {DAY_OPTIONS.map((d) => (
                          <option key={d.val} value={d.val}>{d.full}</option>
                        ))}
                      </select>
                    </>
                  )}

                  {formData.scheduleType === "monthly" && (
                    <>
                      <div style={{ fontSize: "13px", fontWeight: "700", color: "#09122E", marginBottom: "8px" }}>
                        Day of the Month <span style={{ color: "#EA650A" }}>*</span>
                      </div>
                      <select
                        value={formData.scheduleDayOfMonth || 1}
                        onChange={(e) => setFormData((prev) => ({ ...prev, scheduleDayOfMonth: Number(e.target.value) }))}
                        style={{ width: "180px", height: "40px", padding: "0 12px", borderRadius: "8px", border: "1px solid #DDE2EE", fontSize: "13px", background: "#FFFFFF" }}
                      >
                        {Array.from({ length: 31 }, (_, i) => i + 1).map((dayNum) => (
                          <option key={dayNum} value={dayNum}>Day {dayNum}</option>
                        ))}
                      </select>
                    </>
                  )}

                  {formData.scheduleType === "daily" && (
                    <div style={{ fontSize: "13px", color: "#475569" }}>
                      Executes <strong>every day</strong> at the selected IST time for eligible cities (&gt; {settings.minCityUsers || 500} users).
                    </div>
                  )}
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: "700", color: "#09122E", marginBottom: "8px" }}>
                    Execution Time (IST) <span style={{ color: "#EA650A" }}>*</span>
                  </label>
                  <div style={{ position: "relative" }}>
                    <Clock
                      size={16}
                      color="#64748B"
                      style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}
                    />
                    <select
                      value={TIME_SLOTS.includes(formData.scheduleTime) ? formData.scheduleTime : "06:00"}
                      onChange={(e) => setFormData((prev) => ({ ...prev, scheduleTime: e.target.value }))}
                      style={{ width: "100%", height: "40px", padding: "0 12px 0 36px", borderRadius: "8px", border: "1px solid #DDE2EE", fontSize: "14px", background: "#FFFFFF", color: "#0F172A" }}
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>{formatTime12h(slot)}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Prompt Status Toggle Switch Row */}
            <div style={{ display: "flex", alignItems: "center", gap: "32px", flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: "13px", fontWeight: "700", color: "#09122E" }}>Prompt Status</div>
                <div style={{ fontSize: "12px", color: "#64748B", marginTop: "2px" }}>
                  Only Active prompts will be executed as per the schedule.
                </div>
              </div>

              <button
                type="button"
                onClick={() => setFormData((prev) => ({ ...prev, isActive: !prev.isActive }))}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "10px",
                  background: "none",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                }}
              >
                <span
                  style={{
                    width: "44px",
                    height: "24px",
                    borderRadius: "12px",
                    background: formData.isActive ? "#EA650A" : "#CBD5E1",
                    position: "relative",
                    transition: "background 0.2s",
                    display: "inline-block",
                  }}
                >
                  <span
                    style={{
                      width: "18px",
                      height: "18px",
                      borderRadius: "50%",
                      background: "#FFFFFF",
                      position: "absolute",
                      top: "3px",
                      left: formData.isActive ? "23px" : "3px",
                      transition: "left 0.2s",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                    }}
                  />
                </span>
                <span style={{ fontSize: "14px", fontWeight: "600", color: "#09122E" }}>
                  {formData.isActive ? "Active" : "Inactive"}
                </span>
              </button>
            </div>

            {/* Notes (Optional) matching screenshot */}
            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "700", color: "#09122E", marginBottom: "8px" }}>
                Notes <span style={{ fontWeight: "400", color: "#64748B" }}>(Optional)</span>
              </label>
              <textarea
                rows={3}
                maxLength={250}
                value={formData.content}
                onChange={(e) => setFormData((prev) => ({ ...prev, content: e.target.value }))}
                placeholder="Add a short note or description for this prompt..."
                style={{ width: "100%", padding: "12px 14px", borderRadius: "10px", border: "1px solid #DDE2EE", fontSize: "13px", color: "#0F172A", resize: "vertical" }}
              />
              <div style={{ textAlign: "right", fontSize: "11px", color: "#64748B", marginTop: "4px" }}>
                {(formData.content || "").length} / 250
              </div>
            </div>

            {/* Cancel & Save Prompt Buttons (left aligned matching screenshot) */}
            <div style={{ display: "flex", alignItems: "center", gap: "12px", paddingTop: "4px" }}>
              <button
                type="button"
                onClick={() => setActiveView("list")}
                style={{
                  padding: "10px 24px",
                  borderRadius: "8px",
                  border: "1px solid #DDE2EE",
                  background: "#FFFFFF",
                  color: "#09122E",
                  fontSize: "14px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                style={{
                  padding: "10px 26px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#EA650A",
                  color: "#FFFFFF",
                  fontSize: "14px",
                  fontWeight: "600",
                  cursor: "pointer",
                  boxShadow: "0 2px 6px rgba(234, 101, 10, 0.25)",
                }}
              >
                {submitting ? "Saving..." : "Save Prompt"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VIEW 2: INLINE QUERY ANALYTICS & SENDER SETTINGS ON CURRENT PAGE */}
      {activeView === "analytics" && (
        <div
          style={{
            background: "#FFFFFF",
            border: "1px solid #E8EDF3",
            borderRadius: "12px",
            padding: "24px 28px",
            boxShadow: "0 1px 3px rgba(15, 23, 42, 0.03)",
            display: "flex",
            flexDirection: "column",
            gap: "18px",
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "700", color: "#09122E" }}>
              Query Analytics &amp; Sender Settings
            </h3>
            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#64748B" }}>
              Prompts only add articles (Interests) or jobs (Industries) to Category × City combinations with strictly more than <strong>{analyticsData?.threshold || 100} users</strong>.
            </p>
          </div>

          <div
            style={{
              background: "#F8FAFC",
              border: "1px solid #E2E8F0",
              borderRadius: "10px",
              padding: "14px 16px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap", fontSize: "13px" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: senderInfo?.found ? "#065F46" : "#991B1B", fontWeight: "600" }}>
                {senderInfo?.found ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                {senderInfo?.found ? `${senderInfo.fullName} (${senderInfo.phoneNumber})` : `Mobile ${settings.senderMobile} not found`}
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <Phone size={14} color="#64748B" />
                <input
                  type="text"
                  value={settings.senderMobile}
                  onChange={(e) => setSettings((prev) => ({ ...prev, senderMobile: e.target.value }))}
                  style={{ width: "125px", padding: "6px 10px", borderRadius: "6px", border: "1px solid #CBD5E1", fontSize: "13px", background: "#fff" }}
                />
              </span>
              <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", cursor: "pointer", color: "#334155" }}>
                <input
                  type="checkbox"
                  checked={settings.isEnabled}
                  onChange={(e) => setSettings((prev) => ({ ...prev, isEnabled: e.target.checked }))}
                  style={{ accentColor: "#EA650A" }}
                />
                <span>Cron Enabled</span>
              </label>
              <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", cursor: "pointer", color: "#334155" }}>
                <input
                  type="checkbox"
                  checked={Boolean(settings.metroOnly)}
                  onChange={(e) => setSettings((prev) => ({ ...prev, metroOnly: e.target.checked }))}
                  style={{ accentColor: "#EA650A" }}
                />
                <span>Metro Cities Only</span>
              </label>
              <button
                type="button"
                onClick={handleSaveSenderSettings}
                disabled={savingSender}
                style={{ padding: "6px 12px", borderRadius: "6px", border: "1px solid #CBD5E1", background: "#fff", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}
              >
                {savingSender ? "Saving..." : "Save"}
              </button>
            </div>

            <button
              type="button"
              onClick={handleRunDaily}
              disabled={runningDaily}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "7px",
                padding: "8px 14px",
                borderRadius: "8px",
                border: "none",
                background: "#EA650A",
                color: "#FFFFFF",
                fontSize: "13px",
                fontWeight: "600",
                cursor: "pointer",
              }}
            >
              <Send size={14} />
              <span>{runningDaily ? "Running..." : "Run Daily Prompts Now"}</span>
            </button>
          </div>

          {analyticsLoading ? (
            <div style={{ padding: "36px", textAlign: "center", color: "#64748B" }}>Calculating Category × City user counts...</div>
          ) : !analyticsData || (analyticsData.combos || []).length === 0 ? (
            <div style={{ padding: "36px", textAlign: "center", color: "#64748B" }}>
              Add prompts first to inspect City × Category eligibility counts.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {analyticsData.combos.map((combo) => (
                <div
                  key={`${combo.targetType}:${combo.targetValue}`}
                  style={{ border: "1px solid #E2E8F0", borderRadius: "10px", padding: "14px 16px" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", flexWrap: "wrap", gap: "8px" }}>
                    <div style={{ fontWeight: "700", fontSize: "14px", color: "#09122E" }}>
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
                      {combo.eligibleCitiesCount} Eligible Cit{combo.eligibleCitiesCount === 1 ? "y" : "ies"} (&gt;{analyticsData.threshold} users)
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
                          {c.cityName}{c.isMetroCity ? " (Metro)" : ""}: {c.userCount} user{c.userCount === 1 ? "" : "s"} {c.isEligible ? "✓ Eligible" : `(Skipped ≤${analyticsData.threshold})`}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: MAIN LIST VIEW (SCREENSHOT DESIGN) */}
      {activeView === "list" && (
        <>
          <div
            style={{
              background: "#FFFFFF",
              border: "1px solid #E8EDF3",
              borderRadius: "12px",
              padding: "14px 18px",
              display: "grid",
              gridTemplateColumns: "repeat(5, minmax(120px, 1fr)) minmax(190px, 1.4fr)",
              gap: "12px",
              alignItems: "end",
              boxShadow: "0 1px 3px rgba(15, 23, 42, 0.03)",
            }}
          >
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                Content Type
              </label>
              <select
                value={filters.targetType}
                onChange={(e) => updateFilter("targetType", e.target.value)}
                style={{ width: "100%", height: "38px", padding: "0 10px", borderRadius: "8px", border: "1px solid #DDE2EE", fontSize: "13px", background: "#FFFFFF", color: "#0F172A" }}
              >
                <option value="">All</option>
                <option value="interest">Interest</option>
                <option value="industry">Industry</option>
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                Category
              </label>
              <select
                value={filters.category}
                onChange={(e) => updateFilter("category", e.target.value)}
                style={{ width: "100%", height: "38px", padding: "0 10px", borderRadius: "8px", border: "1px solid #DDE2EE", fontSize: "13px", background: "#FFFFFF", color: "#0F172A" }}
              >
                <option value="">All Categories</option>
                {allCategoryChoices.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                Age Group
              </label>
              <select
                value={filters.ageGroup}
                onChange={(e) => updateFilter("ageGroup", e.target.value)}
                style={{ width: "100%", height: "38px", padding: "0 10px", borderRadius: "8px", border: "1px solid #DDE2EE", fontSize: "13px", background: "#FFFFFF", color: "#0F172A" }}
              >
                <option value="">All</option>
                {AGE_BRACKETS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                Content Mode
              </label>
              <select
                value={filters.contentMode}
                onChange={(e) => updateFilter("contentMode", e.target.value)}
                style={{ width: "100%", height: "38px", padding: "0 10px", borderRadius: "8px", border: "1px solid #DDE2EE", fontSize: "13px", background: "#FFFFFF", color: "#0F172A" }}
              >
                <option value="">All</option>
                {CONTENT_MODES.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                Status
              </label>
              <select
                value={filters.status}
                onChange={(e) => updateFilter("status", e.target.value)}
                style={{ width: "100%", height: "38px", padding: "0 10px", borderRadius: "8px", border: "1px solid #DDE2EE", fontSize: "13px", background: "#FFFFFF", color: "#0F172A" }}
              >
                <option value="">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div style={{ position: "relative" }}>
              <Search
                size={15}
                color="#94A3B8"
                style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}
              />
              <input
                type="text"
                placeholder="Search prompts..."
                value={filters.search}
                onChange={(e) => updateFilter("search", e.target.value)}
                style={{
                  width: "100%",
                  height: "38px",
                  padding: "0 12px 0 34px",
                  borderRadius: "8px",
                  border: "1px solid #DDE2EE",
                  fontSize: "13px",
                  color: "#0F172A",
                  outline: "none",
                }}
              />
            </div>
          </div>

          <div
            style={{
              background: "#FFFFFF",
              border: "1px solid #E8EDF3",
              borderRadius: "12px",
              overflow: "hidden",
              boxShadow: "0 1px 3px rgba(15, 23, 42, 0.03)",
            }}
          >
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                <thead>
                  <tr style={{ background: "#FAFBFD", borderBottom: "1px solid #E8EDF3", textAlign: "left", color: "#0F172A" }}>
                    <th style={{ padding: "14px 14px 14px 18px", width: "36px" }}>
                      <input
                        type="checkbox"
                        checked={allOnPageSelected}
                        onChange={(e) => handleSelectAll(e.target.checked)}
                        style={{ cursor: "pointer", accentColor: "#EA650A", width: "15px", height: "15px" }}
                      />
                    </th>
                    <th style={{ padding: "14px 12px", fontWeight: "600" }}>ID</th>
                    <th style={{ padding: "14px 12px", fontWeight: "600" }}>Content Type</th>
                    <th style={{ padding: "14px 12px", fontWeight: "600" }}>Category</th>
                    <th style={{ padding: "14px 12px", fontWeight: "600" }}>Age Group</th>
                    <th style={{ padding: "14px 12px", fontWeight: "600" }}>Content Mode</th>
                    <th style={{ padding: "14px 12px", fontWeight: "600" }}>Schedule</th>
                    <th style={{ padding: "14px 12px", fontWeight: "600" }}>Status</th>
                    <th style={{ padding: "14px 18px 14px 12px", fontWeight: "600" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && prompts.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ padding: "44px", textAlign: "center", color: "#64748B" }}>
                        Loading prompts...
                      </td>
                    </tr>
                  ) : prompts.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ padding: "44px", textAlign: "center", color: "#64748B" }}>
                        No prompts configured yet. Click <strong>+ Add Prompt</strong> to create one.
                      </td>
                    </tr>
                  ) : (
                    prompts.map((prompt, idx) => {
                      const isInterest = prompt.targetType === "interest";
                      const modeStyle = getContentModeStyle(prompt.contentMode);
                      const ages = Array.isArray(prompt.ageGroups) && prompt.ageGroups.length > 0 ? prompt.ageGroups : ["All"];
                      const isAllAges = ages.includes("All");

                      return (
                        <tr
                          key={prompt._id}
                          style={{ borderBottom: "1px solid #F1F5F9", background: "#FFFFFF" }}
                          title={prompt.lastRunSummary || `${isInterest ? "Articles" : "Jobs only"} • Shared ${prompt.shareCount || 0} times`}
                        >
                          <td style={{ padding: "13px 14px 13px 18px" }}>
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(prompt._id)}
                              onChange={() => handleToggleSelectRow(prompt._id)}
                              style={{ cursor: "pointer", accentColor: "#EA650A", width: "15px", height: "15px" }}
                            />
                          </td>

                          <td style={{ padding: "13px 12px", fontWeight: "500", color: "#2563EB", whiteSpace: "nowrap" }}>
                            {prompt.promptCode || `P${1048 + idx}`}
                          </td>

                          <td style={{ padding: "13px 12px", whiteSpace: "nowrap" }}>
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

                          <td style={{ padding: "13px 12px", fontWeight: "500", color: "#0F172A" }}>
                            {prompt.targetValue}
                          </td>

                          <td style={{ padding: "13px 12px", whiteSpace: "nowrap" }}>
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

                          <td style={{ padding: "13px 12px", whiteSpace: "nowrap" }}>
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
                              {prompt.contentMode || "Latest Updates"}
                            </span>
                          </td>

                          <td style={{ padding: "13px 12px", color: "#1E293B", whiteSpace: "nowrap" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                              <Calendar size={14} color="#64748B" />
                              {formatScheduleText(prompt)}
                            </span>
                          </td>

                          <td style={{ padding: "13px 12px", whiteSpace: "nowrap" }}>
                            <span
                              style={{
                                display: "inline-block",
                                padding: "3px 10px",
                                borderRadius: "6px",
                                fontSize: "12px",
                                fontWeight: "600",
                                background: prompt.isActive ? "#DCFCE7" : "#F1F5F9",
                                color: prompt.isActive ? "#15803D" : "#475569",
                              }}
                            >
                              {prompt.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>

                          <td style={{ padding: "13px 18px 13px 12px", whiteSpace: "nowrap" }}>
                            <div style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
                              <button
                                type="button"
                                onClick={() => openEditView(prompt)}
                                title="Edit Prompt"
                                style={{ background: "none", border: "none", padding: "3px", cursor: "pointer", color: "#334155" }}
                              >
                                <Edit3 size={15} />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleShareSingleNow(prompt)}
                                disabled={sharingPromptId === prompt._id}
                                title={`Publish prompt now (for cities with > ${settings.minCityUsers || 500} users)`}
                                style={{ background: "none", border: "none", padding: "3px", cursor: "pointer", color: "#334155" }}
                              >
                                {sharingPromptId === prompt._id ? <Loader2 size={15} className="animate-spin" /> : <Copy size={15} />}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleToggle(prompt)}
                                title={prompt.isActive ? "Pause Prompt" : "Activate Prompt"}
                                style={{ background: "none", border: "none", padding: "3px", cursor: "pointer", color: "#334155" }}
                              >
                                {prompt.isActive ? <Pause size={15} /> : <Play size={15} />}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDelete(prompt)}
                                title="Delete Prompt"
                                style={{ background: "none", border: "none", padding: "3px", cursor: "pointer", color: "#DC2626" }}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "14px 18px",
                borderTop: "1px solid #F1F5F9",
                fontSize: "13px",
                color: "#334155",
              }}
            >
              <span>
                Showing {startIndex} – {endIndex} of {pagination.totalItems} prompts
              </span>

              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <button
                  type="button"
                  disabled={pagination.currentPage <= 1}
                  onClick={() => setFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                  style={{
                    width: "30px",
                    height: "30px",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "6px",
                    border: "1px solid #E2E8F0",
                    background: "#FFFFFF",
                    color: "#64748B",
                    cursor: pagination.currentPage <= 1 ? "default" : "pointer",
                  }}
                >
                  <ChevronLeft size={14} />
                </button>

                {pageNumbers.map((num) => {
                  const isActivePage = num === pagination.currentPage;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setFilters((prev) => ({ ...prev, page: num }))}
                      style={{
                        width: "30px",
                        height: "30px",
                        borderRadius: "6px",
                        border: isActivePage ? "none" : "1px solid #E2E8F0",
                        background: isActivePage ? "#EA650A" : "#FFFFFF",
                        color: isActivePage ? "#FFFFFF" : "#334155",
                        fontSize: "13px",
                        fontWeight: isActivePage ? "600" : "500",
                        cursor: "pointer",
                      }}
                    >
                      {num}
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={pagination.currentPage >= pagination.totalPages}
                  onClick={() => setFilters((prev) => ({ ...prev, page: Math.min(pagination.totalPages, prev.page + 1) }))}
                  style={{
                    width: "30px",
                    height: "30px",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "6px",
                    border: "1px solid #E2E8F0",
                    background: "#FFFFFF",
                    color: "#64748B",
                    cursor: pagination.currentPage >= pagination.totalPages ? "default" : "pointer",
                  }}
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default SharePrompts;
