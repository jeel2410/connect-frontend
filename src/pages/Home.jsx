import React, { useState, useEffect, useRef } from "react";
import { X } from "lucide-react";
import { toast } from "react-toastify";
import Header from "../component/Header";
import "../../src/styles/style.css";
import Footer from "../component/Footer";
import { useNavigate, useLocation } from "react-router-dom";
import Usercard from "../component/Usercard";
import AskAiSection from "../component/AskAiSection";
import { getCookie, setCookie } from "../utils/auth";
import API_BASE_URL from "../utils/config";
import FilterModal from "../component/FilterModal";
import filterIcon from "../../src/assets/image/filter.png";
import searchIcon from "../../src/assets/image/serachIcon.png";
import { resolveImageUrl } from "../utils/avatarHelper";

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const [feedData, setFeedData] = useState([]);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [feedSeed, setFeedSeed] = useState(() => Date.now().toString());

  const loadingRef = useRef(false);
  const pageRef = useRef(1);
  const hasMoreRef = useRef(true);
  const feedSeedRef = useRef(feedSeed);

  useEffect(() => { pageRef.current = page; }, [page]);
  useEffect(() => { hasMoreRef.current = hasMore; }, [hasMore]);
  useEffect(() => { feedSeedRef.current = feedSeed; }, [feedSeed]);

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [likedProfiles, setLikedProfiles] = useState(new Set());
  const [connectedProfiles, setConnectedProfiles] = useState(new Set());
  const [pendingProfiles, setPendingProfiles] = useState(new Set());
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [popupOffer, setPopupOffer] = useState(null);
  const [showOfferPopup, setShowOfferPopup] = useState(false);
  const [activeTab, setActiveTab] = useState(() => {
    const params = new URLSearchParams(location.search);
    return params.get("tab") === "ask-ai" ? "Ask AI" : "People";
  });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("tab") === "ask-ai") {
      setActiveTab("Ask AI");
    }
  }, [location.search]);
  const [businessCategories, setBusinessCategories] = useState([]);
  const [selectedBusinessCategory, setSelectedBusinessCategory] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [askAiQuery, setAskAiQuery] = useState("");
  const [askAiPeople, setAskAiPeople] = useState([]);
  const [askAiBusinesses, setAskAiBusinesses] = useState([]);
  const [askAiRecentRequests, setAskAiRecentRequests] = useState([]);
  const [askAiActiveRecentQuery, setAskAiActiveRecentQuery] = useState("");
  const [askAiSubTab, setAskAiSubTab] = useState("People");
  const [askAiLoading, setAskAiLoading] = useState(false);
  const [askAiAutoConnect, setAskAiAutoConnect] = useState(false);
  const [filters, setFilters] = useState({
    ageMin: null,
    ageMax: null,
    gender: null,
    language: null,
    habits: null,
    interests: null,
    relationship: null,
    religion: null,
    company: null,
    industry: null,
    sports: null
  });

  // Fetch business categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const token = getCookie("authToken");
        if (!token) return;
        const response = await fetch(`${API_BASE_URL}/api/list/business-categories`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
        if (response.ok) {
          const result = await response.json();
          const categoryData = result.data?.categories || result.data?.businessCategories;
          if (result.success && result.data && categoryData) {
            setBusinessCategories(categoryData);
          }
        }
      } catch (err) {
        console.error("Error fetching categories:", err);
      }
    };
    fetchCategories();
  }, []);

  // Window scroll listener for infinite scroll
  useEffect(() => {
    const handleScroll = () => {
      if (loadingRef.current || !hasMoreRef.current) return;

      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const windowHeight = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;

      if (scrollTop + windowHeight >= docHeight - 500) {
        fetchFeedData(pageRef.current + 1, true);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const fetchAskAiRecentRequests = async () => {
    try {
      const token = getCookie("authToken");
      if (!token) return;
      const response = await fetch(`${API_BASE_URL}/api/feed/ask-ai/recent`, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      if (response.ok) {
        const result = await response.json();
        if (result.success && Array.isArray(result.data?.requests)) {
          setAskAiRecentRequests(result.data.requests);
        }
      }
    } catch (err) {
      console.error("Error fetching recent Ask AI requests:", err);
    }
  };

  const fetchAskAiResults = async (queryText = "", { saveHistory = true } = {}) => {
    try {
      setAskAiLoading(true);
      const token = getCookie("authToken");
      if (!token) return;

      const trimmed = (queryText || "").trim();
      setAskAiActiveRecentQuery(trimmed);

      const response = await fetch(`${API_BASE_URL}/api/feed/ask-ai`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query: trimmed, saveHistory }),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch Ask AI matches");
      }

      const result = await response.json();
      if (result.success && result.data) {
        const peopleList = result.data.people || [];
        const bizList = result.data.businesses || [];
        setAskAiPeople(peopleList);
        setAskAiBusinesses(bizList);
        setAskAiAutoConnect(Boolean(result.data.autoConnect));

        const newlyConnected = result.data.connectedIds || [];
        const newlyPending = result.data.pendingIds || [];

        const combined = [...peopleList, ...bizList];
        setLikedProfiles(prev => {
          const next = new Set(prev);
          combined.forEach(p => { if (p.isLiked) next.add(String(p._id || p.id)); });
          return next;
        });
        setConnectedProfiles(prev => {
          const next = new Set(prev);
          combined.forEach(p => { if (p.alreadyConnect) next.add(String(p._id || p.id)); });
          newlyConnected.forEach(id => next.add(String(id)));
          return next;
        });
        setPendingProfiles(prev => {
          const next = new Set(prev);
          combined.forEach(p => {
            if (p.sendRequest || (p.isConnected && !p.alreadyConnect)) {
              next.add(String(p._id || p.id));
            }
          });
          newlyPending.forEach(id => next.add(String(id)));
          return next;
        });

        if (result.data.newlyConnectedCount > 0) {
          toast.success(`Auto-connected with ${result.data.newlyConnectedCount} matching profile(s)`);
        }

        if (trimmed && saveHistory) {
          fetchAskAiRecentRequests();
        }
      }
    } catch (err) {
      console.error("Error running Ask AI search:", err);
      toast.error("Failed to run Ask AI search");
    } finally {
      setAskAiLoading(false);
    }
  };

  const handleToggleAskAiAutoConnect = async (nextEnabled) => {
    const targetQuery = (askAiActiveRecentQuery || askAiQuery || "").trim();
    if (!targetQuery) {
      toast.info("Please enter or select a search query first to enable Auto Connect");
      return;
    }

    const prevValue = askAiAutoConnect;
    setAskAiAutoConnect(nextEnabled);

    try {
      const token = getCookie("authToken");
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/api/feed/ask-ai/auto-connect`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query: targetQuery, autoConnect: nextEnabled }),
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to update Auto Connect");
      }

      const newlyConnected = result.data?.connectedIds || [];
      const newlyPending = result.data?.pendingIds || [];

      if (newlyConnected.length > 0) {
        setConnectedProfiles(prev => {
          const next = new Set(prev);
          newlyConnected.forEach(id => next.add(String(id)));
          return next;
        });
      }
      if (newlyPending.length > 0) {
        setPendingProfiles(prev => {
          const next = new Set(prev);
          newlyPending.forEach(id => next.add(String(id)));
          return next;
        });
      }

      fetchAskAiRecentRequests();
      toast.success(result.message || (nextEnabled ? "Auto Connect enabled" : "Auto Connect disabled"));
    } catch (err) {
      console.error("Error toggling Auto Connect:", err);
      setAskAiAutoConnect(prevValue);
      toast.error(err.message || "Failed to update Auto Connect");
    }
  };

  // Function to fetch feed data (batch size: 50)
  const fetchFeedData = async (pageToFetch = 1, append = false) => {
    if (loadingRef.current) return;
    loadingRef.current = true;

    if (append) {
      setLoadingMore(true);
    } else {
      setLoadingFeed(true);
    }

    try {
      const token = getCookie("authToken");
      if (!token) {
        return;
      }

      const userProfileJson = getCookie("userProfile");
      let userProfile = null;
      if (userProfileJson) {
        try {
          userProfile = JSON.parse(userProfileJson);
        } catch (error) {
          console.error("Error parsing user profile:", error);
        }
      }

      if (!userProfile) {
        const profileResponse = await fetch(`${API_BASE_URL}/api/user/profile`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!profileResponse.ok) {
          if (profileResponse.status === 401) {
            console.error("Unauthorized: Please login again");
            return;
          }
          throw new Error("Failed to fetch user profile");
        }

        const profileData = await profileResponse.json();
        if (profileData.success && profileData.data && profileData.data.profile) {
          const profile = profileData.data.profile;
          setCookie("userProfile", JSON.stringify(profile), 7);
          userProfile = profile;
        }
      }

      let currentSeed = feedSeedRef.current;
      if (pageToFetch === 1 && !append) {
        currentSeed = Date.now().toString();
        setFeedSeed(currentSeed);
        feedSeedRef.current = currentSeed;
      }

      const isAskAiTab = activeTab === "Ask AI";
      const PAGE_LIMIT = isAskAiTab ? 12 : 50;
      const queryParams = new URLSearchParams();
      queryParams.append("page", pageToFetch.toString());
      queryParams.append("limit", PAGE_LIMIT.toString());
      if (currentSeed) {
        queryParams.append("seed", currentSeed);
      }
      if (isAskAiTab) {
        queryParams.append("aiMatches", "true");
      }

      if (activeTab === "Businesses") {
        if (selectedBusinessCategory) {
          queryParams.append("category", selectedBusinessCategory);
        }
        if (isSearchActive && searchQuery.trim() !== "") {
          queryParams.append("search", searchQuery.trim());
        }
        if (verifiedOnly) {
          queryParams.append("verifiedOnly", "true");
        }
      } else {
        let genderFilter = filters.gender;
        if (genderFilter === "Any") {
          genderFilter = null;
        }

        if (genderFilter && genderFilter !== "Any" && genderFilter !== "any") {
          queryParams.append("gender", genderFilter);
        }

        if (filters.ageMin !== null && filters.ageMin !== undefined) {
          queryParams.append("ageMin", filters.ageMin.toString());
        }
        if (filters.ageMax !== null && filters.ageMax !== undefined) {
          queryParams.append("ageMax", filters.ageMax.toString());
        }
        if (filters.language) {
          queryParams.append("language", filters.language);
        }
        if (filters.habits && Array.isArray(filters.habits) && filters.habits.length > 0) {
          queryParams.append("habits", filters.habits.join(","));
        }
        if (filters.relationship) {
          queryParams.append("relationship", filters.relationship);
        }
        if (filters.company) {
          queryParams.append("company", filters.company);
        }
        if (filters.industry) {
          queryParams.append("industry", filters.industry);
        }
        if (filters.interests && Array.isArray(filters.interests) && filters.interests.length > 0) {
          queryParams.append("interests", filters.interests.join(","));
        }
        if (filters.religion) {
          queryParams.append("religion", filters.religion);
        }
        if (filters.sports && Array.isArray(filters.sports) && filters.sports.length > 0) {
          queryParams.append("sports", filters.sports.join(","));
        }

        if (isSearchActive && searchQuery.trim() !== "") {
          queryParams.append("search", searchQuery.trim());
        }
      }

      const feedUrl = activeTab === "Businesses"
        ? `${API_BASE_URL}/api/feed/businesses`
        : `${API_BASE_URL}/api/feed/web`;

      const feedResponse = await fetch(`${feedUrl}?${queryParams.toString()}`, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!feedResponse.ok) {
        if (feedResponse.status === 401) {
          console.error("Unauthorized: Please login again");
          return;
        }
        throw new Error("Failed to fetch feed data");
      }

      const feedDataResult = await feedResponse.json();

      if (feedDataResult.success && feedDataResult.data) {
        const feed = Array.isArray(feedDataResult.data) 
          ? feedDataResult.data 
          : (feedDataResult.data.profiles || feedDataResult.data.feed || []);

        const paginationInfo = feedDataResult.data.pagination;
        const serverHasMore = paginationInfo
          ? paginationInfo.hasNextPage
          : feedDataResult.data.hasMore !== undefined
            ? feedDataResult.data.hasMore
            : feed.length >= PAGE_LIMIT;

        setHasMore(serverHasMore);
        setPage(pageToFetch);

        if (append) {
          setFeedData(prev => {
            const existingIds = new Set(prev.map(p => String(p._id || p.id)));
            const uniqueNew = feed.filter(p => !existingIds.has(String(p._id || p.id)));
            return [...prev, ...uniqueNew];
          });
        } else {
          setFeedData(feed);
        }

        const newLiked = new Set(
          feed.filter(p => p.isLiked).map(p => String(p._id || p.id))
        );
        const newConnected = new Set(
          feed.filter(p => p.alreadyConnect).map(p => String(p._id || p.id))
        );
        const newPending = new Set(
          feed.filter(p => p.sendRequest || (p.isConnected && !p.alreadyConnect)).map(p => String(p._id || p.id))
        );

        setLikedProfiles(prev => append ? new Set([...prev, ...newLiked]) : newLiked);
        setConnectedProfiles(prev => append ? new Set([...prev, ...newConnected]) : newConnected);
        setPendingProfiles(prev => append ? new Set([...prev, ...newPending]) : newPending);
      }
    } catch (error) {
      console.error("Error fetching feed data:", error);
    } finally {
      setLoadingFeed(false);
      setLoadingMore(false);
      loadingRef.current = false;
    }
  };

  // Handle like action
  const handleLike = async (likedUserId) => {
    try {
      const token = getCookie("authToken");
      if (!token) {
        console.error("User not authenticated");
        return;
      }

      const isCurrentlyLiked = likedProfiles.has(String(likedUserId));
      const method = isCurrentlyLiked ? "DELETE" : "POST";

      const likeResponse = await fetch(`${API_BASE_URL}/api/connection/like/${likedUserId}`, {
        method,
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!likeResponse.ok) {
        if (likeResponse.status === 401) {
          console.error("Unauthorized: Please login again");
          return;
        }
        const errorData = await likeResponse.json();
        throw new Error(errorData.message || `Failed to ${isCurrentlyLiked ? "unlike" : "like"} user`);
      }

      const likeData = await likeResponse.json();

      if (likeData.success) {
        setLikedProfiles(prev => {
          const updated = new Set(prev);
          if (isCurrentlyLiked) {
            updated.delete(String(likedUserId));
          } else {
            updated.add(String(likedUserId));
          }
          return updated;
        });
        toast.success(isCurrentlyLiked ? "Profile unliked successfully" : "Profile liked successfully!");
      } else {
        throw new Error(likeData.message || `Failed to ${isCurrentlyLiked ? "unlike" : "like"} user`);
      }
    } catch (error) {
      console.error("Error toggling like:", error);
      toast.error(error.message || "Failed to update like");
    }
  };

  // Handle connect action
  const handleConnect = async (receiverId) => {
    try {
      const token = getCookie("authToken");
      if (!token) {
        console.error("User not authenticated");
        return;
      }

      const connectResponse = await fetch(`${API_BASE_URL}/api/connection/connectionrequest/${receiverId}`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!connectResponse.ok) {
        if (connectResponse.status === 401) {
          console.error("Unauthorized: Please login again");
          return;
        }
        const errorData = await connectResponse.json();
        throw new Error(errorData.message || "Failed to send connection request");
      }

      const connectData = await connectResponse.json();

      if (connectData.success) {
        const profile = feedData.find(p => String(p._id || p.id) === String(receiverId));
        const name = profile?.businessName || profile?.fullName || "the profile";

        if (connectData.data?.isConnected) {
          toast.success(`You are now connected to ${name}`);
          setConnectedProfiles(prev => new Set([...prev, String(receiverId)]));
        } else {
          toast.success("Connection request sent successfully!");
          setPendingProfiles(prev => new Set([...prev, String(receiverId)]));
        }
      } else {
        throw new Error(connectData.message || "Failed to send connection request");
      }
    } catch (error) {
      console.error("Error sending connection request:", error);
      toast.error(error.message || "Failed to send connection request");
    }
  };

  // Handle skip action
  const handleSkip = async (skippedUserId) => {
    try {
      const token = getCookie("authToken");
      if (!token) {
        console.error("User not authenticated");
        return;
      }

      const skipResponse = await fetch(`${API_BASE_URL}/api/connection/skip/${skippedUserId}`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!skipResponse.ok) {
        if (skipResponse.status === 401) {
          console.error("Unauthorized: Please login again");
          return;
        }
        const errorData = await skipResponse.json();
        throw new Error(errorData.message || "Failed to skip user");
      }

      const skipData = await skipResponse.json();

      if (skipData.success) {
        const newFeedData = feedData.filter(profile =>
          (profile._id || profile.id) !== skippedUserId
        );
        setFeedData(newFeedData);
      } else {
        throw new Error(skipData.message || "Failed to skip user");
      }
    } catch (error) {
      console.error("Error skipping user:", error);
    }
  };

  // Fetch user profile and feed
  useEffect(() => {
    const fetchUserProfileAndFeed = async () => {
      try {
        const token = getCookie("authToken");
        if (!token) {
          return;
        }

        const profileResponse = await fetch(`${API_BASE_URL}/api/user/profile`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!profileResponse.ok) {
          if (profileResponse.status === 401) {
            console.error("Unauthorized: Please login again");
            return;
          }
          throw new Error("Failed to fetch user profile");
        }

        const profileData = await profileResponse.json();

        if (profileData.success && profileData.data && profileData.data.profile) {
          const profile = profileData.data.profile;
          setCookie("userProfile", JSON.stringify(profile), 7);
          
          if (profile.fullName) {
            setCookie("userFullName", profile.fullName, 7);
          }
          if (profile.email) {
            setCookie("userEmail", profile.email, 7);
          }
          if (profile.profileImage) {
            setCookie("userProfileImage", profile.profileImage, 7);
          }
          if (profile.phoneNumber) {
            setCookie("userPhoneNumber", profile.phoneNumber, 7);
          }
        }

        if (activeTab === "Ask AI") {
          await Promise.all([
            fetchAskAiResults(askAiQuery, { saveHistory: false }),
            fetchAskAiRecentRequests(),
          ]);
        } else {
          await fetchFeedData();
        }
      } catch (error) {
        console.error("Error fetching user profile or feed data:", error);
      }
    };

    fetchUserProfileAndFeed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, isSearchActive, searchQuery, activeTab, selectedBusinessCategory, verifiedOnly]);

  // Debounced search
  useEffect(() => {
    if (searchQuery.trim() === "") {
      if (isSearchActive) {
        setIsSearchActive(false);
        setFilters(prev => ({ ...prev }));
      }
      return;
    }

    const timeoutId = setTimeout(() => {
      setIsSearchActive(true);
      setFilters(prev => ({ ...prev }));
    }, 500);

    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  const handleApplyFilters = (appliedFilters) => {
    const newFilters = {
      ageMin: appliedFilters.ageRange ? appliedFilters.ageRange[0] : null,
      ageMax: appliedFilters.ageRange ? appliedFilters.ageRange[1] : null,
      gender: appliedFilters.gender && appliedFilters.gender !== "Any" ? appliedFilters.gender : null,
      language: appliedFilters.language || null,
      habits: appliedFilters.habits && appliedFilters.habits.length > 0 ? appliedFilters.habits : null,
      interests: appliedFilters.interests && appliedFilters.interests.length > 0 ? appliedFilters.interests : null,
      relationship: appliedFilters.relationship || null,
      religion: appliedFilters.religion || null,
      company: appliedFilters.company || null,
      industry: appliedFilters.industry || null,
      sports: appliedFilters.sports && appliedFilters.sports.length > 0 ? appliedFilters.sports : null
    };

    setFilters(newFilters);
    setIsFilterOpen(false);
  };

  const handleClearFilters = () => {
    setFilters({
      ageMin: null,
      ageMax: null,
      gender: null,
      language: null,
      habits: null,
      interests: null,
      relationship: null,
      religion: null,
      company: null,
      industry: null,
      sports: null
    });
    setIsFilterOpen(false);
  };

  useEffect(() => {
    const checkPopupOffer = async () => {
      try {
        const cookieName = "lastOfferShownAt_people";
        if (getCookie(cookieName)) return;

        const token = getCookie("authToken");
        if (!token) return;

        const response = await fetch(`${API_BASE_URL}/api/list/popup-offer?page=people`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          credentials: "include"
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data && result.data.showPopup && result.data.offer) {
            setPopupOffer(result.data.offer);
            setShowOfferPopup(true);
            setCookie(cookieName, new Date().toISOString(), 1); // expire in 1 day (24 hours)
          }
        }
      } catch (err) {
        console.error("Error checking popup offer:", err);
      }
    };

    checkPopupOffer();
  }, []);

  const handlePopupCheckNow = async (cardId) => {
    try {
      const token = getCookie("authToken");
      await fetch(`${API_BASE_URL}/api/list/cards/${cardId}/click`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });
    } catch (err) {
      console.error("Error tracking popup click:", err);
    }
  };

  return (
    <div>
      <Header></Header>
      <FilterModal
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onApply={handleApplyFilters}
        onClear={handleClearFilters}
        onUnskip={fetchFeedData}
      />

      <div className="profile-container">
        <div className="sec-header">
          <div className="sec-header-left" style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "12px" }}>
            <h1 className="title" style={{ margin: 0, lineHeight: 1.15, whiteSpace: "nowrap", display: "flex", alignItems: "center" }}>
              <span className="title-highlight">Near You</span>
            </h1>
            <div className="feed-tabs" style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#f3f4f6", padding: "4px", borderRadius: "8px", flexShrink: 0 }}>
              <button
                onClick={() => {
                  setActiveTab("People");
                  setFeedData([]);
                  setPage(1);
                  setHasMore(true);
                }}
                style={{
                  padding: "6px 16px",
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                  fontWeight: "600",
                  fontSize: "14px",
                  whiteSpace: "nowrap",
                  backgroundColor: activeTab === "People" ? "#EA650A" : "transparent",
                  color: activeTab === "People" ? "#fff" : "#4b5563",
                  transition: "all 0.2s"
                }}
              >
                People
              </button>
              <button
                onClick={() => {
                  setActiveTab("Businesses");
                  setFeedData([]);
                  setPage(1);
                  setHasMore(true);
                }}
                style={{
                  padding: "6px 16px",
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                  fontWeight: "600",
                  fontSize: "14px",
                  whiteSpace: "nowrap",
                  backgroundColor: activeTab === "Businesses" ? "#EA650A" : "transparent",
                  color: activeTab === "Businesses" ? "#fff" : "#4b5563",
                  transition: "all 0.2s"
                }}
              >
                Businesses
              </button>
              <button
                onClick={() => {
                  setActiveTab("Ask AI");
                  setFeedData([]);
                  setPage(1);
                  setHasMore(false);
                }}
                style={{
                  padding: "6px 16px",
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                  fontWeight: "600",
                  fontSize: "14px",
                  whiteSpace: "nowrap",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  backgroundColor: activeTab === "Ask AI" ? "#EA650A" : "transparent",
                  color: activeTab === "Ask AI" ? "#fff" : "#4b5563",
                  transition: "all 0.2s"
                }}
              >
                <span>✨ Ask AI</span>
              </button>
            </div>
          </div>
          {activeTab !== "Ask AI" && (
            <div className="home-search-controls">
            <div className="home-search-filter-row">
              <div className="home-search-input-wrapper">
                <img
                  src={searchIcon}
                  alt="search"
                  style={{
                    position: "absolute",
                    left: "12px",
                    width: "18px",
                    height: "18px",
                    zIndex: 1,
                    pointerEvents: "none"
                  }}
                />
                <input
                  type="text"
                  placeholder={activeTab === "Businesses" ? "Search by business name" : "Search by name"}
                  value={searchQuery}
                  onChange={(e) => {
                    const value = e.target.value;
                    setSearchQuery(value);
                    if (value.trim() !== "") {
                      setIsSearchActive(true);
                    } else {
                      setIsSearchActive(false);
                    }
                  }}
                  onKeyPress={(e) => {
                    if (e.key === "Enter" && searchQuery.trim() !== "") {
                      setIsSearchActive(true);
                      setFilters(prev => ({ ...prev }));
                    }
                  }}
                  onBlur={() => {
                    if (searchQuery.trim() !== "") {
                      setIsSearchActive(true);
                      setFilters(prev => ({ ...prev }));
                    }
                  }}
                  style={{
                    padding: "10px 20px 10px 40px",
                    border: "1px solid #EA650A",
                    borderRadius: "8px",
                    fontSize: "14px",
                    width: "100%",
                    maxWidth: "100%",
                    boxSizing: "border-box",
                    outline: "none",
                    backgroundColor: "#fff"
                  }}
                />
                {isSearchActive && searchQuery.trim() !== "" && (
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setIsSearchActive(false);
                      setFilters(prev => ({ ...prev }));
                    }}
                    style={{
                      position: "absolute",
                      right: "8px",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      fontSize: "18px",
                      color: "#999",
                      padding: "0",
                      width: "20px",
                      height: "20px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center"
                    }}
                  >
                    ×
                  </button>
                )}
              </div>

              {activeTab === "Businesses" && (
                <select
                  className="home-category-select"
                  value={selectedBusinessCategory}
                  onChange={(e) => {
                    setSelectedBusinessCategory(e.target.value);
                    setFeedData([]);
                    setPage(1);
                    setHasMore(true);
                  }}
                  style={{
                    padding: "10px 16px",
                    border: "1px solid #EA650A",
                    borderRadius: "8px",
                    fontSize: "14px",
                    fontWeight: "500",
                    color: "#4b5563",
                    outline: "none",
                    backgroundColor: "#fff",
                    cursor: "pointer",
                    minWidth: "180px",
                    flexShrink: 0
                  }}
                >
                  <option value="">All Categories</option>
                  {businessCategories.map(cat => (
                    <option key={cat._id} value={cat._id}>{cat.name}</option>
                  ))}
                </select>
              )}

              {activeTab === "People" && (
                <button
                  className="filter-btn home-filter-btn"
                  onClick={() => setIsFilterOpen(true)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "10px 20px",
                    flexShrink: 0,
                    backgroundColor: "#fff",
                    border: "1px solid #EA650A",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontSize: "14px",
                    fontWeight: "500",
                    color: "#EA650A"
                  }}
                >
                  <img src={filterIcon} alt="filter" className="filter-icon" style={{ width: "18px", height: "18px" }} />
                  Filter
                </button>
              )}
            </div>
          </div>
          )}
        </div>

        {activeTab === "Businesses" && (
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              alignItems: "center",
              marginTop: "-24px",
              marginBottom: "24px"
            }}
          >
            <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
              <input
                type="checkbox"
                id="verifiedOnly"
                checked={verifiedOnly}
                onChange={(e) => {
                  setVerifiedOnly(e.target.checked);
                  setFeedData([]);
                  setPage(1);
                  setHasMore(true);
                }}
                style={{ width: "18px", height: "18px", accentColor: "#EA650A", cursor: "pointer" }}
              />
              <label
                htmlFor="verifiedOnly"
                style={{
                  fontSize: "14px",
                  fontWeight: "600",
                  color: "#4b5563",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  userSelect: "none"
                }}
              >
                Verified Businesses
              </label>
            </div>
          </div>
        )}
        {activeTab === "Ask AI" ? (
          <AskAiSection
            query={askAiQuery}
            onQueryChange={setAskAiQuery}
            onSearch={fetchAskAiResults}
            loading={askAiLoading}
            people={askAiPeople}
            businesses={askAiBusinesses}
            recentRequests={askAiRecentRequests}
            activeRecentQuery={askAiActiveRecentQuery}
            subTab={askAiSubTab}
            onSubTabChange={setAskAiSubTab}
            autoConnect={askAiAutoConnect}
            onToggleAutoConnect={handleToggleAskAiAutoConnect}
            onLike={handleLike}
            onConnect={handleConnect}
            onSkip={handleSkip}
            likedProfiles={likedProfiles}
            connectedProfiles={connectedProfiles}
            pendingProfiles={pendingProfiles}
          />
        ) : (
          <>
            <Usercard
              feedData={feedData}
              loading={loadingFeed}
              onLike={handleLike}
              onConnect={handleConnect}
              onSkip={handleSkip}
              likedProfiles={likedProfiles}
              connectedProfiles={connectedProfiles}
              pendingProfiles={pendingProfiles}
              isBusiness={activeTab === "Businesses"}
            ></Usercard>
            {loadingMore && (
              <div style={{ textAlign: "center", padding: "20px 0", color: "#EA650A", fontWeight: "600", fontSize: "14px" }}>
                Loading more profiles...
              </div>
            )}
          </>
        )}
      </div>

      <Footer></Footer>

      {showOfferPopup && popupOffer && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          backgroundColor: "rgba(0,0,0,0.6)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          zIndex: 9999,
          backdropFilter: "blur(5px)"
        }}>
          <div style={{
            backgroundColor: "#fff",
            borderRadius: "16px",
            width: "90%",
            maxWidth: "450px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
            padding: "24px",
            position: "relative",
            animation: "slideUp 0.3s ease-out",
            overflow: "hidden"
          }}>
            <button 
              onClick={() => setShowOfferPopup(false)}
              style={{
                position: "absolute",
                top: "12px",
                right: "12px",
                background: "rgba(0,0,0,0.05)",
                border: "none",
                borderRadius: "50%",
                width: "30px",
                height: "30px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "18px",
                color: "#666",
                transition: "background 0.2s"
              }}
            >
              <X size={18} />
            </button>

            {popupOffer.offer_image ? (
              <div style={{
                width: "100%",
                borderRadius: "12px",
                overflow: "hidden",
                marginBottom: "16px",
                backgroundColor: "#f5f5f5",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}>
                <img 
                  src={resolveImageUrl(popupOffer.offer_image)} 
                  alt={popupOffer.name} 
                  style={{
                    width: "100%",
                    height: "auto",
                    maxHeight: "350px",
                    objectFit: "contain"
                  }}
                />
              </div>
            ) : popupOffer.logo_image ? (
              <div style={{
                width: "100%",
                height: "150px",
                borderRadius: "12px",
                overflow: "hidden",
                marginBottom: "16px",
                backgroundColor: "#fff8f5",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid #ffe0d0"
              }}>
                <img 
                  src={resolveImageUrl(popupOffer.logo_image)} 
                  alt={popupOffer.name} 
                  style={{
                    maxWidth: "120px",
                    maxHeight: "120px",
                    objectFit: "contain"
                  }}
                />
              </div>
            ) : null}

            <h3 style={{
              fontSize: "20px",
              fontWeight: "700",
              color: "#333",
              margin: "0 0 8px 0",
              textAlign: "center"
            }}>{popupOffer.name}</h3>

            {popupOffer.description && (
              <p style={{
                fontSize: "14px",
                color: "#666",
                margin: "0 0 16px 0",
                textAlign: "center",
                lineHeight: "1.4"
              }}>{popupOffer.description}</p>
            )}

            {popupOffer.features && popupOffer.features.length > 0 && (
              <div style={{
                backgroundColor: "#f9f9f9",
                borderRadius: "12px",
                padding: "16px",
                marginBottom: "20px",
                maxHeight: "150px",
                overflowY: "auto"
              }}>
                <h4 style={{
                  fontSize: "13px",
                  fontWeight: "600",
                  color: "#ea650a",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  margin: "0 0 8px 0"
                }}>Key Features</h4>
                <ul style={{
                  margin: 0,
                  paddingLeft: "20px",
                  fontSize: "13px",
                  color: "#444",
                  lineHeight: "1.6"
                }}>
                  {popupOffer.features.map((feature, i) => (
                    <li key={i} style={{ marginBottom: "4px" }}>{feature}</li>
                  ))}
                </ul>
              </div>
            )}

            <div style={{
              display: "flex",
              gap: "12px",
              marginTop: "20px"
            }}>
              <button
                onClick={() => setShowOfferPopup(false)}
                style={{
                  flex: 1,
                  padding: "12px",
                  borderRadius: "8px",
                  border: "1px solid #ccc",
                  backgroundColor: "#fff",
                  color: "#666",
                  fontWeight: "600",
                  cursor: "pointer",
                  fontSize: "14px",
                  transition: "background 0.2s"
                }}
              >
                Dismiss
              </button>
              
              <a
                href={popupOffer.url || "#"}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  handlePopupCheckNow(popupOffer._id);
                  setShowOfferPopup(false);
                }}
                style={{
                  flex: 2,
                  padding: "12px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: "#ea650a",
                  color: "#fff",
                  fontWeight: "600",
                  cursor: "pointer",
                  fontSize: "14px",
                  textAlign: "center",
                  textDecoration: "none",
                  boxShadow: "0 4px 12px rgba(234, 101, 10, 0.25)",
                  transition: "all 0.2s"
                }}
              >
                Check Now
              </a>
            </div>
          </div>
          )}
        </div>
      )}
    </div>
  );
}
