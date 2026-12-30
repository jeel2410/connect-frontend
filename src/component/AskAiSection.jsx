import React, { useState } from "react";
import { Search, Send, Sparkles, Users, Store, Link2, Info, ArrowRight, X } from "lucide-react";
import Usercard from "./Usercard";

const SUGGESTED_PROMPTS = [
  { label: "Find digital marketing professionals in Chennai", icon: "👤" },
  { label: "CA for startup taxation", icon: "💼" },
  { label: "Web developers near me", icon: "</>" },
  { label: "Business partners in IT", icon: "🤝" },
];

function formatRelativeDate(dateStr) {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 2) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  if (date >= startOfToday) return "Today";
  if (date >= startOfYesterday) return "Yesterday";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function AskAiSection({
  query,
  onQueryChange,
  onSearch,
  loading,
  people = [],
  businesses = [],
  recentRequests = [],
  activeRecentQuery = "",
  subTab = "People",
  onSubTabChange,
  autoConnect = false,
  onToggleAutoConnect,
  onLike,
  onConnect,
  onSkip,
  likedProfiles,
  connectedProfiles,
  pendingProfiles,
}) {
  const [showAllRecentModal, setShowAllRecentModal] = useState(false);
  const [showAutoConnectInfo, setShowAutoConnectInfo] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(query);
  };

  const activeList = subTab === "Businesses" ? businesses : people;

  return (
    <div
      style={{
        display: "flex",
        gap: "22px",
        alignItems: "flex-start",
        flexWrap: "wrap",
        marginTop: "8px",
      }}
    >
      {/* Left Sidebar: Recent Requests */}
      <aside
        className="ask-ai-recent-aside"
        style={{
          background: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: "16px",
          padding: "16px",
          boxShadow: "0 2px 10px rgba(15, 23, 42, 0.04)",
        }}
      >
        <h3
          style={{
            margin: "0 0 12px 0",
            fontSize: "15px",
            fontWeight: "700",
            color: "#0F172A",
          }}
        >
          Recent Requests
        </h3>

        {recentRequests.length === 0 ? (
          <p style={{ margin: "8px 0 12px", fontSize: "13px", color: "#64748B", lineHeight: 1.5 }}>
            Your recent Ask AI searches will appear here.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {recentRequests.slice(0, 5).map((item) => {
              const isSelected = activeRecentQuery && activeRecentQuery === item.query;
              return (
                <button
                  key={item._id || item.query}
                  type="button"
                  onClick={() => {
                    onQueryChange(item.query);
                    onSearch(item.query, { saveHistory: false });
                  }}
                  style={{
                    textAlign: "left",
                    width: "100%",
                    padding: "9px 11px",
                    borderRadius: "10px",
                    border: isSelected ? "1px solid #FED7AA" : "1px solid transparent",
                    background: isSelected ? "#FFF7ED" : "transparent",
                    cursor: "pointer",
                    transition: "background 0.15s",
                  }}
                >
                  <div
                    title={item.query}
                    style={{
                      fontSize: "13px",
                      fontWeight: "600",
                      color: "#1E293B",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {item.query}
                  </div>
                  <div style={{ fontSize: "11.5px", color: "#64748B", marginTop: "2px" }}>
                    {formatRelativeDate(item.updatedAt || item.createdAt)}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {recentRequests.length > 0 && (
          <button
            type="button"
            onClick={() => setShowAllRecentModal(true)}
            style={{
              marginTop: "12px",
              padding: "4px 2px",
              background: "none",
              border: "none",
              color: "#EA650A",
              fontSize: "13px",
              fontWeight: "600",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            View All <ArrowRight size={14} />
          </button>
        )}
      </aside>

      {/* Right Main Area */}
      <div style={{ flex: 1, minWidth: "280px" }}>
        {/* Ask AI Hero Search Card */}
        <div
          style={{
            background: "#FFFFFF",
            border: "1px solid #E2E8F0",
            borderRadius: "16px",
            padding: "20px 24px",
            boxShadow: "0 2px 12px rgba(15, 23, 42, 0.04)",
            marginBottom: "18px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "14px" }}>
            <div
              style={{
                width: "46px",
                height: "46px",
                borderRadius: "14px",
                background: "linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 100%)",
                border: "1px solid #FED7AA",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#EA650A",
                flexShrink: 0,
              }}
            >
              <Sparkles size={24} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: "700", color: "#EA650A" }}>
                Ask AI
              </h2>
              <p style={{ margin: "2px 0 0", fontSize: "13.5px", color: "#475569" }}>
                Find the right people, businesses and opportunities on Connect.in
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            style={{
              display: "flex",
              gap: "10px",
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <div style={{ position: "relative", flex: 1, minWidth: "220px" }}>
              <Search
                size={17}
                style={{
                  position: "absolute",
                  left: "14px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#EA650A",
                  pointerEvents: "none",
                }}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="Tell me who you're looking for, what you need, or an opportunity..."
                style={{
                  width: "100%",
                  padding: "11px 36px 11px 40px",
                  borderRadius: "9999px",
                  border: "1px solid #E2E8F0",
                  fontSize: "13.5px",
                  color: "#0F172A",
                  outline: "none",
                  boxSizing: "border-box",
                  background: "#F8FAFC",
                }}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    onQueryChange("");
                    onSearch("", { saveHistory: false });
                  }}
                  title="Clear search"
                  style={{
                    position: "absolute",
                    right: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    border: "none",
                    background: "none",
                    color: "#94A3B8",
                    cursor: "pointer",
                    fontSize: "16px",
                    padding: 0,
                  }}
                >
                  ×
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: "11px 22px",
                borderRadius: "9999px",
                border: "none",
                background: "#EA650A",
                color: "#FFFFFF",
                fontWeight: "600",
                fontSize: "14px",
                cursor: loading ? "not-allowed" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                opacity: loading ? 0.75 : 1,
                flexShrink: 0,
              }}
            >
              <Send size={15} />
              {loading ? "Searching..." : "Search"}
            </button>
          </form>

          {/* Try asking chips */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              flexWrap: "wrap",
              marginTop: "12px",
            }}
          >
            <span style={{ fontSize: "12px", color: "#64748B", fontWeight: "500" }}>
              Try asking:
            </span>
            {SUGGESTED_PROMPTS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  onQueryChange(chip.label);
                  onSearch(chip.label);
                }}
                style={{
                  padding: "5px 11px",
                  borderRadius: "9999px",
                  border: "1px solid #E2E8F0",
                  background: "#F8FAFC",
                  color: "#334155",
                  fontSize: "12px",
                  fontWeight: "500",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                <span>{chip.icon}</span>
                <span>{chip.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Sub-tabs (People / Businesses) & Auto Connect Toggle */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            flexWrap: "wrap",
            marginBottom: "18px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              type="button"
              onClick={() => onSubTabChange("People")}
              style={{
                padding: "8px 16px",
                borderRadius: "9999px",
                border: subTab === "People" ? "1px solid #EA650A" : "1px solid #E2E8F0",
                background: subTab === "People" ? "#EA650A" : "#FFFFFF",
                color: subTab === "People" ? "#FFFFFF" : "#334155",
                fontSize: "13.5px",
                fontWeight: "600",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Users size={15} />
              People ({people.length})
            </button>
            <button
              type="button"
              onClick={() => onSubTabChange("Businesses")}
              style={{
                padding: "8px 16px",
                borderRadius: "9999px",
                border: subTab === "Businesses" ? "1px solid #EA650A" : "1px solid #E2E8F0",
                background: subTab === "Businesses" ? "#EA650A" : "#FFFFFF",
                color: subTab === "Businesses" ? "#FFFFFF" : "#334155",
                fontSize: "13.5px",
                fontWeight: "600",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Store size={15} />
              Businesses ({businesses.length})
            </button>
          </div>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "10px",
              padding: "7px 14px",
              borderRadius: "9999px",
              background: "#FFFFFF",
              border: "1px solid #E2E8F0",
            }}
          >
            <Link2 size={16} style={{ color: "#16A34A" }} />
            <span style={{ fontSize: "13px", fontWeight: "600", color: "#0F172A" }}>
              Auto Connect with Matches
            </span>
            <div style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
              <button
                type="button"
                onClick={() => setShowAutoConnectInfo((prev) => !prev)}
                aria-label="About Auto Connect with Matches"
                title="How Auto Connect works"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "22px",
                  height: "22px",
                  padding: 0,
                  border: "none",
                  borderRadius: "50%",
                  background: showAutoConnectInfo ? "#F1F5F9" : "transparent",
                  color: "#64748B",
                  cursor: "pointer",
                }}
              >
                <Info size={15} />
              </button>
              {showAutoConnectInfo && (
                <div
                  style={{
                    position: "absolute",
                    top: "30px",
                    right: "-46px",
                    width: "255px",
                    maxWidth: "82vw",
                    background: "#FFFFFF",
                    border: "1px solid #E2E8F0",
                    borderRadius: "12px",
                    boxShadow: "0 10px 25px rgba(15, 23, 42, 0.14)",
                    padding: "12px 14px",
                    zIndex: 30,
                    textAlign: "left",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
                    <span style={{ fontSize: "12.5px", fontWeight: "700", color: "#0F172A" }}>
                      Auto Connect with Matches
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAutoConnectInfo(false)}
                      style={{ border: "none", background: "none", cursor: "pointer", color: "#64748B", fontSize: "15px", padding: 0, lineHeight: 1 }}
                    >
                      ×
                    </button>
                  </div>
                  <p style={{ margin: 0, fontSize: "12px", color: "#475569", lineHeight: 1.5 }}>
                    When enabled for your search, we automatically send connection requests to current matching profiles and to new members who match this search in the future.
                  </p>
                </div>
              )}
            </div>
            <label
              style={{
                position: "relative",
                display: "inline-block",
                width: "40px",
                height: "22px",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={autoConnect}
                onChange={(e) => onToggleAutoConnect(e.target.checked)}
                style={{ opacity: 0, width: 0, height: 0 }}
              />
              <span
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: "9999px",
                  backgroundColor: autoConnect ? "#16A34A" : "#CBD5E1",
                  transition: "background-color 0.2s",
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    height: "16px",
                    width: "16px",
                    left: autoConnect ? "21px" : "3px",
                    bottom: "3px",
                    borderRadius: "50%",
                    backgroundColor: "#FFFFFF",
                    transition: "left 0.2s",
                  }}
                />
              </span>
            </label>
          </div>
        </div>

        {/* Results Grid */}
        <Usercard
          feedData={activeList}
          loading={loading}
          onLike={onLike}
          onConnect={onConnect}
          onSkip={onSkip}
          likedProfiles={likedProfiles}
          connectedProfiles={connectedProfiles}
          pendingProfiles={pendingProfiles}
          isBusiness={subTab === "Businesses"}
        />
      </div>

      {/* View All Recent Requests Modal */}
      {showAllRecentModal && (
        <div
          onClick={() => setShowAllRecentModal(false)}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "16px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#FFFFFF",
              borderRadius: "16px",
              width: "100%",
              maxWidth: "480px",
              maxHeight: "75vh",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              boxShadow: "0 20px 40px rgba(15, 23, 42, 0.2)",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid #E2E8F0",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: "#0F172A" }}>
                All Recent Ask AI Requests
              </h3>
              <button
                type="button"
                onClick={() => setShowAllRecentModal(false)}
                style={{ border: "none", background: "none", cursor: "pointer", color: "#64748B" }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ padding: "14px 20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px" }}>
              {recentRequests.map((item) => (
                <button
                  key={item._id || item.query}
                  type="button"
                  onClick={() => {
                    onQueryChange(item.query);
                    onSearch(item.query, { saveHistory: false });
                    setShowAllRecentModal(false);
                  }}
                  style={{
                    textAlign: "left",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: "1px solid #E2E8F0",
                    background: "#F8FAFC",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ fontSize: "13.5px", fontWeight: "600", color: "#0F172A" }}>
                    {item.query}
                  </div>
                  <div style={{ fontSize: "11.5px", color: "#64748B", marginTop: "3px" }}>
                    {formatRelativeDate(item.updatedAt || item.createdAt)} · {item.peopleCount || 0} people, {item.businessesCount || 0} businesses
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
