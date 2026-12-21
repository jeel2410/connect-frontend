import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../component/Header";
import Sidebar from "../component/Sidebar";
import Footer from "../component/Footer";
import ProfilecardHeader from "../component/ProfilecardHeader";
import mobileIcon from "../../src/assets/image/mobile.png";
import emailIcon from "../../src/assets/image/email.png";
import calenderIcon from "../../src/assets/image/calender.png";
import cityIcon from "../../src/assets/image/city.png";
import locationIcon from "../../src/assets/image/location.png";
import removeIcom from "../../src/assets/image/removeIcon.png";
import dropdownIcon from "../../src/assets/image/dropdownIcon.png";
import { getCookie, setCookie } from "../utils/auth";
import API_BASE_URL from "../utils/config";
import { resolveImageUrl } from "../utils/avatarHelper";

export default function EditProfile() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const [data, setData] = useState({
    fullName: "",
    phoneNumber: "",
    email: "",
    birthDate: "",
    city: "",
    pincode: "",
    gender: "",
    religion: "",
    status: "",
    preferredLanguage: [],
    fastConnect: false,
    isPrivateProfile: false,
  });

  const [interests, setInterests] = useState([]);
  const [habits, setHabits] = useState([]);
  const [skills, setSkills] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [profileImage, setProfileImage] = useState(null);
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [coverImage, setCoverImage] = useState(null);
  const [coverImageFile, setCoverImageFile] = useState(null);
  const [businessDocumentFile, setBusinessDocumentFile] = useState(null);

  const handleDocumentChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const allowedTypes = ["application/pdf", "image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setError("Please upload a PDF, JPG, PNG, or WEBP file for business document");
      scrollToFirstError();
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Business document size must be less than 10MB");
      scrollToFirstError();
      return;
    }
    setBusinessDocumentFile(file);
    setError("");
  };
  const [profileId, setProfileId] = useState(null);
  const [industry, setIndustry] = useState("");
  const [company, setCompany] = useState("");
  const [position, setPosition] = useState("");
  const [aboutMe, setAboutMe] = useState("");
  const [generatingAboutMe, setGeneratingAboutMe] = useState(false);
  const [industriesList, setIndustriesList] = useState([]);
  const [companiesList, setCompaniesList] = useState([]);
  const [loadingIndustries, setLoadingIndustries] = useState(false);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [citiesList, setCitiesList] = useState([]);
  const [loadingCities, setLoadingCities] = useState(false);

  // Dropdown states for interests, habits, skills
  const [interestsList, setInterestsList] = useState([]);
  const [habitsList, setHabitsList] = useState([]);
  const [skillsList, setSkillsList] = useState([]);
  const [showInterestsDropdown, setShowInterestsDropdown] = useState(false);
  const [showHabitsDropdown, setShowHabitsDropdown] = useState(false);
  const [showSkillsDropdown, setShowSkillsDropdown] = useState(false);
  const [showLanguagesDropdown, setShowLanguagesDropdown] = useState(false);
  const [loadingInterests, setLoadingInterests] = useState(false);
  const [loadingHabits, setLoadingHabits] = useState(false);
  const [loadingSkills, setLoadingSkills] = useState(false);
  const [sports, setSports] = useState([]);
  const [sportsList, setSportsList] = useState([]);
  const [showSportsDropdown, setShowSportsDropdown] = useState(false);
  const [loadingSports, setLoadingSports] = useState(false);
  const [businessCategories, setBusinessCategories] = useState([]);
  const [loadingBusinessCategories, setLoadingBusinessCategories] = useState(false);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      const target = event.target;
      // Check if click is outside all dropdown containers
      if (!target.closest('.edit-profile-tags-row') &&
        !target.closest('.edit-profile-dropdown-menu')) {
        setShowInterestsDropdown(false);
        setShowHabitsDropdown(false);
        setShowSkillsDropdown(false);
        setShowLanguagesDropdown(false);
        setShowSportsDropdown(false);
      }
    };

    if (showInterestsDropdown || showHabitsDropdown || showSkillsDropdown || showSportsDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showInterestsDropdown, showHabitsDropdown, showSkillsDropdown, showSportsDropdown]);

  // Store raw profile data
  const [rawProfileData, setRawProfileData] = useState(null);
  const [cityMatched, setCityMatched] = useState(false);
  const [industryMatched, setIndustryMatched] = useState(false);
  const [companyMatched, setCompanyMatched] = useState(false);
  const [positionsList, setPositionsList] = useState([]);
  const [loadingPositions, setLoadingPositions] = useState(false);
  const [positionMatched, setPositionMatched] = useState(false);

  // Load current profile data
  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchProfile = async () => {
      try {
        const token = getCookie("authToken");
        if (!token) {
          setError("Please login to edit your profile");
          setLoading(false);
          return;
        }

        const response = await fetch(`${API_BASE_URL}/api/user/profile`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          if (response.status === 401) {
            setError("Unauthorized: Please login again");
            setLoading(false);
            return;
          }
          throw new Error("Failed to fetch profile");
        }

        const result = await response.json();

        if (result.success && result.data && result.data.profile) {
          const profile = result.data.profile;

          // Store raw profile data for later matching
          setRawProfileData(profile);

          // Normalize religion value (handle both lowercase and capitalized)
          let normalizedReligion = profile.religion || "";
          if (normalizedReligion) {
            const lowerReligion = normalizedReligion.toLowerCase();
            if (lowerReligion === "christianity" || lowerReligion === "christian") {
              normalizedReligion = "Christianity";
            } else if (lowerReligion === "hindu" || lowerReligion === "hinduism") {
              normalizedReligion = "Hinduism";
            } else if (lowerReligion === "muslim" || lowerReligion === "islam") {
              normalizedReligion = "Islam";
            } else if (lowerReligion === "sikh" || lowerReligion === "sikhism") {
              normalizedReligion = "Sikhism";
            } else if (lowerReligion === "buddhism" || lowerReligion === "buddhist") {
              normalizedReligion = "Buddhism";
            } else if (lowerReligion === "jainism" || lowerReligion === "jain") {
              normalizedReligion = "Jainism";
            } else {
              // Capitalize first letter if not matching
              normalizedReligion = normalizedReligion.charAt(0).toUpperCase() + normalizedReligion.slice(1).toLowerCase();
            }
          }

          // Handle preferred language - can be string or array
          let languageArray = [];
          if (profile.preferredLanguage) {
            if (Array.isArray(profile.preferredLanguage)) {
              languageArray = profile.preferredLanguage;
            } else {
              // Convert single string to array
              languageArray = [profile.preferredLanguage];
            }
          }

          let normalizedStatus = profile.status || "";
          if (normalizedStatus === "Unmarried") {
            normalizedStatus = "Single";
          }

          setData({
            fullName: profile.fullName || "",
            phoneNumber: profile.phoneNumber || "",
            email: profile.email || "",
            birthDate: profile.dateOfBirth ? new Date(profile.dateOfBirth).toISOString().split('T')[0] : "",
            city: "", // Will be set after cities list loads
            pincode: profile.pincode || "",
            gender: profile.gender || "",
            religion: normalizedReligion,
            status: normalizedStatus,
            preferredLanguage: [],
            fastConnect: profile.fastConnect || false,
            isPrivateProfile: profile.isPrivateProfile || false,
            isBusinessProfile: profile.isBusinessProfile || false,
            businessName: profile.businessName || "",
            contactPerson: profile.contactPerson || "",
            whatsappNumber: profile.whatsappNumber || "",
            website: profile.website || "",
            businessTagline: profile.businessTagline || "",
            businessDescription: profile.businessDescription || "",
            businessCategory: profile.businessCategoryId || "",
            businessDocument: profile.businessDocument || "",
            facebook: profile.facebook || "",
            instagram: profile.instagram || "",
            linkedIn: profile.linkedIn || "",
            youtube: profile.youtube || "",
            twitter: profile.twitter || "",
          });

          setInterests(profile.interests || []);
          setHabits(profile.habits || []);
          setSkills(profile.skills || []);
          setSports(profile.sports || []);
          setLanguages(languageArray);
          setIndustry(""); // Will be set after industries list loads
          setCompany(""); // Will be set after companies list loads
          setPosition(profile.position || "");
          setAboutMe(profile.aboutMe || "");
          if (profile.profileImage) {
            setProfileImage(profile.profileImage);
          }
          if (profile.coverImage) {
            setCoverImage(profile.coverImage);
          }
          setProfileId(profile.originalid || profile._id);
        }
      } catch (err) {
        console.error("Error fetching profile:", err);
        setError(err.message || "Failed to load profile");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // Fetch cities on component mount
  useEffect(() => {
    const fetchCities = async () => {
      try {
        setLoadingCities(true);
        const token = getCookie("authToken");
        const response = await fetch(`${API_BASE_URL}/api/list/city`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data && result.data.city) {
            setCitiesList(result.data.city);
          }
        }
      } catch (err) {
        console.error("Error fetching cities:", err);
      } finally {
        setLoadingCities(false);
      }
    };

    fetchCities();
  }, []);

  // Fetch business categories on component mount
  useEffect(() => {
    const fetchBusinessCategories = async () => {
      try {
        setLoadingBusinessCategories(true);
        const token = getCookie("authToken");
        const response = await fetch(`${API_BASE_URL}/api/list/business-categories`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data && result.data.categories) {
            setBusinessCategories(result.data.categories);
          }
        }
      } catch (err) {
        console.error("Error fetching business categories:", err);
      } finally {
        setLoadingBusinessCategories(false);
      }
    };

    fetchBusinessCategories();
  }, []);

  // Match city name to ID after cities list loads
  useEffect(() => {
    if (rawProfileData && rawProfileData.city && citiesList.length > 0 && !cityMatched) {
      const cityName = rawProfileData.city;
      // Find city by name (case-insensitive)
      const matchedCity = citiesList.find(
        city => city.name.toLowerCase() === cityName.toLowerCase()
      );
      if (matchedCity) {
        setData(prev => ({ ...prev, city: matchedCity._id }));
        setCityMatched(true);
      }
    }
  }, [citiesList, rawProfileData, cityMatched]);

  // Fetch industries on component mount
  useEffect(() => {
    const fetchIndustries = async () => {
      try {
        setLoadingIndustries(true);
        const token = getCookie("authToken");
        const response = await fetch(`${API_BASE_URL}/api/list/industries`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data && result.data.industries) {
            setIndustriesList(result.data.industries);
          }
        }
      } catch (err) {
        console.error("Error fetching industries:", err);
      } finally {
        setLoadingIndustries(false);
      }
    };

    fetchIndustries();
  }, []);

  // Match industry name to ID after industries list loads
  useEffect(() => {
    if (rawProfileData && rawProfileData.industry && industriesList.length > 0 && !industryMatched) {
      const industryName = rawProfileData.industry;
      // Find industry by name (case-insensitive)
      const matchedIndustry = industriesList.find(
        ind => ind.name.toLowerCase() === industryName.toLowerCase()
      );
      if (matchedIndustry) {
        setIndustry(matchedIndustry._id);
        setIndustryMatched(true);
      }
    }
  }, [industriesList, rawProfileData, industryMatched]);

  // Fetch positions on component mount
  useEffect(() => {
    const fetchPositions = async () => {
      try {
        setLoadingPositions(true);
        const token = getCookie("authToken");
        const response = await fetch(`${API_BASE_URL}/api/list/positions`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data && result.data.positions) {
            setPositionsList(result.data.positions);
          }
        }
      } catch (err) {
        console.error("Error fetching positions:", err);
      } finally {
        setLoadingPositions(false);
      }
    };

    fetchPositions();
  }, []);

  // Match position name to ID after positions list loads
  useEffect(() => {
    if (rawProfileData && rawProfileData.position && positionsList.length > 0 && !positionMatched) {
      const positionName = rawProfileData.position;
      // Check if rawProfileData.position is already an ID (24 char hex string)
      const isObjectId = /^[0-9a-fA-F]{24}$/.test(positionName);
      if (isObjectId) {
        setPosition(positionName);
        setPositionMatched(true);
      } else {
        // Find position by name (case-insensitive)
        const matchedPosition = positionsList.find(
          pos => pos.name.toLowerCase() === positionName.toLowerCase()
        );
        if (matchedPosition) {
          setPosition(matchedPosition._id);
          setPositionMatched(true);
        }
      }
    }
  }, [positionsList, rawProfileData, positionMatched]);

  // Fetch companies when industry is selected
  useEffect(() => {
    const fetchCompanies = async () => {
      if (!industry) {
        setCompaniesList([]);
        return;
      }

      try {
        setLoadingCompanies(true);
        const token = getCookie("authToken");
        const response = await fetch(`${API_BASE_URL}/api/list/companies?industryId=${industry}`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data && result.data.companies) {
            setCompaniesList(result.data.companies);
          }
        }
      } catch (err) {
        console.error("Error fetching companies:", err);
      } finally {
        setLoadingCompanies(false);
      }
    };

    fetchCompanies();
  }, [industry]);

  // Match company name to ID after companies list loads
  useEffect(() => {
    if (rawProfileData && rawProfileData.company && companiesList.length > 0 && industry && !companyMatched) {
      const companyName = rawProfileData.company;
      // Find company by name (case-insensitive)
      const matchedCompany = companiesList.find(
        comp => comp.name.toLowerCase() === companyName.toLowerCase()
      );
      if (matchedCompany) {
        setCompany(matchedCompany._id);
        setCompanyMatched(true);
      }
    }
  }, [companiesList, rawProfileData, industry, companyMatched]);

  // Fetch interests list
  useEffect(() => {
    const fetchInterestsList = async () => {
      try {
        setLoadingInterests(true);
        const token = getCookie("authToken");
        const response = await fetch(`${API_BASE_URL}/api/list/interest`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data && result.data.interests) {
            setInterestsList(result.data.interests);
          }
        }
      } catch (err) {
        console.error("Error fetching interests:", err);
      } finally {
        setLoadingInterests(false);
      }
    };

    fetchInterestsList();
  }, []);

  // Fetch habits list
  useEffect(() => {
    const fetchHabitsList = async () => {
      try {
        setLoadingHabits(true);
        const token = getCookie("authToken");
        const response = await fetch(`${API_BASE_URL}/api/list/habits`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data && result.data.habits) {
            setHabitsList(result.data.habits);
          }
        }
      } catch (err) {
        console.error("Error fetching habits:", err);
      } finally {
        setLoadingHabits(false);
      }
    };

    fetchHabitsList();
  }, []);

  // Fetch skills list
  useEffect(() => {
    const fetchSkillsList = async () => {
      try {
        setLoadingSkills(true);
        const token = getCookie("authToken");
        const response = await fetch(`${API_BASE_URL}/api/list/skill`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data && result.data.skills) {
            setSkillsList(result.data.skills);
          }
        }
      } catch (err) {
        console.error("Error fetching skills:", err);
      } finally {
        setLoadingSkills(false);
      }
    };

    fetchSkillsList();
  }, []);

  // Fetch sports list
  useEffect(() => {
    const fetchSportsList = async () => {
      try {
        setLoadingSports(true);
        const token = getCookie("authToken");
        const response = await fetch(`${API_BASE_URL}/api/list/sport`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data && result.data.sports) {
            setSportsList(result.data.sports);
          }
        }
      } catch (err) {
        console.error("Error fetching sports:", err);
      } finally {
        setLoadingSports(false);
      }
    };

    fetchSportsList();
  }, []);

  const updateData = (field, value) => {
    setData(prev => ({ ...prev, [field]: value }));
  };

  const removeInterest = (index) => {
    setInterests(interests.filter((_, i) => i !== index));
  };

  const removeHabit = (index) => {
    setHabits(habits.filter((_, i) => i !== index));
  };

  const removeSkill = (index) => {
    setSkills(skills.filter((_, i) => i !== index));
  };

  const removeSport = (index) => {
    setSports(sports.filter((_, i) => i !== index));
  };

  const removeLanguage = (index) => {
    setLanguages(languages.filter((_, i) => i !== index));
    // Clear error when user removes a language
    if (fieldErrors.preferredLanguage) {
      setFieldErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.preferredLanguage;
        return newErrors;
      });
    }
  };

  const toggleLanguage = (languageName) => {
    if (languages.includes(languageName)) {
      setLanguages(languages.filter(l => l !== languageName));
    } else {
      setLanguages([...languages, languageName]);
    }
    // Clear error when user selects/deselects a language
    if (fieldErrors.preferredLanguage) {
      setFieldErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.preferredLanguage;
        return newErrors;
      });
    }
  };

  const toggleInterest = (interestName) => {
    if (interests.includes(interestName)) {
      setInterests(interests.filter(i => i !== interestName));
    } else {
      setInterests([...interests, interestName]);
    }
    // Clear error when user selects/deselects an interest
    if (fieldErrors.interests) {
      setFieldErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.interests;
        return newErrors;
      });
    }
  };

  const toggleHabit = (habitName) => {
    if (habits.includes(habitName)) {
      setHabits(habits.filter(h => h !== habitName));
    } else {
      setHabits([...habits, habitName]);
    }
    // Clear error when user selects/deselects a habit
    if (fieldErrors.habits) {
      setFieldErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.habits;
        return newErrors;
      });
    }
  };

  const toggleSkill = (skillName) => {
    if (skills.includes(skillName)) {
      setSkills(skills.filter(s => s !== skillName));
    } else {
      setSkills([...skills, skillName]);
    }
    // Clear error when user selects/deselects a skill
    if (fieldErrors.skills) {
      setFieldErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.skills;
        return newErrors;
      });
    }
  };

  const toggleSport = (sportName) => {
    if (sports.includes(sportName)) {
      setSports(sports.filter(s => s !== sportName));
    } else {
      setSports([...sports, sportName]);
    }
    // Clear error when user selects/deselects a sport
    if (fieldErrors.sports) {
      setFieldErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.sports;
        return newErrors;
      });
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfileImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCoverImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const token = getCookie("authToken");
    if (!token) {
      setError("Authentication required. Please login again.");
      return;
    }

    const formData = new FormData();
    formData.append("coverImage", file);

    try {
      setSaving(true);
      setError("");
      setSuccess("");
      
      const response = await fetch(`${API_BASE_URL}/api/user/profile`, {
        method: "PUT",
        headers: {
          "Authorization": `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();
      if (response.ok && result.success && result.data && result.data.profile) {
        setCoverImage(result.data.profile.coverImage);
        setSuccess("Cover image updated successfully!");
      } else {
        setError(result.message || "Failed to update cover image");
      }
    } catch (err) {
      console.error("Error uploading cover image:", err);
      setError("Error uploading cover image");
    } finally {
      setSaving(false);
    }
  };

  // Function to clean up error message - remove quotes and format properly
  const cleanErrorMessage = (errorMessage) => {
    if (!errorMessage) return errorMessage;

    // Remove escaped quotes and quotes around field names
    // Example: "\"city\" is not allowed to be empty" -> "City is not allowed to be empty"
    let cleaned = errorMessage.replace(/\\?"([^"]+)"\\?/g, (match, fieldName) => {
      // Capitalize first letter of field name
      const capitalized = fieldName.charAt(0).toUpperCase() + fieldName.slice(1);
      return capitalized;
    });

    // Also handle cases like "city" (without escaped quotes)
    cleaned = cleaned.replace(/"([^"]+)"/g, (match, fieldName) => {
      const capitalized = fieldName.charAt(0).toUpperCase() + fieldName.slice(1);
      return capitalized;
    });

    // Handle common field name variations
    cleaned = cleaned.replace(/\bfullname\b/gi, 'Full name');
    cleaned = cleaned.replace(/\bfull name\b/gi, 'Full name');
    cleaned = cleaned.replace(/\bdateofbirth\b/gi, 'Date of birth');
    cleaned = cleaned.replace(/\bdate of birth\b/gi, 'Date of birth');
    cleaned = cleaned.replace(/\bpreferredlanguage\b/gi, 'Preferred language');
    cleaned = cleaned.replace(/\bpreferred language\b/gi, 'Preferred language');
    cleaned = cleaned.replace(/\bbusinessname\b/gi, 'Business name');
    cleaned = cleaned.replace(/\bbusiness name\b/gi, 'Business name');
    cleaned = cleaned.replace(/\bcontactperson\b/gi, 'Contact person');
    cleaned = cleaned.replace(/\bcontact person\b/gi, 'Contact person');
    cleaned = cleaned.replace(/\bbusinesscategory\b/gi, 'Business category');
    cleaned = cleaned.replace(/\bbusiness category\b/gi, 'Business category');
    cleaned = cleaned.replace(/\bwhatsappnumber\b/gi, 'WhatsApp number');
    cleaned = cleaned.replace(/\bwhatsapp number\b/gi, 'WhatsApp number');
    cleaned = cleaned.replace(/\bbusinessdescription\b/gi, 'Business description');
    cleaned = cleaned.replace(/\bbusiness description\b/gi, 'Business description');

    return cleaned;
  };

  // Function to parse error message and map to field
  const parseFieldError = (errorMessage) => {
    const fieldErrorMap = {};

    // Clean the error message first
    const cleanedMessage = cleanErrorMessage(errorMessage);

    // Check for common field-specific error patterns
    if (errorMessage.toLowerCase().includes("city")) {
      fieldErrorMap.city = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("pincode")) {
      fieldErrorMap.pincode = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("email")) {
      fieldErrorMap.email = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("full name") || errorMessage.toLowerCase().includes("fullname")) {
      fieldErrorMap.fullName = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("businessname") || errorMessage.toLowerCase().includes("business name")) {
      fieldErrorMap.businessName = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("contactperson") || errorMessage.toLowerCase().includes("contact person")) {
      fieldErrorMap.contactPerson = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("businesscategory") || errorMessage.toLowerCase().includes("business category")) {
      fieldErrorMap.businessCategory = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("whatsapp")) {
      fieldErrorMap.whatsappNumber = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("website")) {
      fieldErrorMap.website = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("businessdescription") || errorMessage.toLowerCase().includes("business description")) {
      fieldErrorMap.businessDescription = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("gender")) {
      fieldErrorMap.gender = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("date of birth") || errorMessage.toLowerCase().includes("birthdate")) {
      fieldErrorMap.birthDate = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("religion")) {
      fieldErrorMap.religion = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("status") || errorMessage.toLowerCase().includes("marital")) {
      fieldErrorMap.status = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("language") || errorMessage.toLowerCase().includes("preferred")) {
      fieldErrorMap.preferredLanguage = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("industry")) {
      fieldErrorMap.industry = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("company")) {
      fieldErrorMap.company = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("habit")) {
      fieldErrorMap.habits = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("interest")) {
      fieldErrorMap.interests = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("skill")) {
      fieldErrorMap.skills = cleanedMessage;
    } else if (errorMessage.toLowerCase().includes("sport")) {
      fieldErrorMap.sports = cleanedMessage;
    }

    return fieldErrorMap;
  };

  const scrollToFirstError = () => {
    setTimeout(() => {
      const errorElement = document.querySelector(".input-error, .field-error-message, .message-error");
      if (errorElement) {
        errorElement.scrollIntoView({ behavior: "smooth", block: "center" });
        const input = errorElement.tagName === "INPUT" || errorElement.tagName === "SELECT"
          ? errorElement
          : errorElement.querySelector("input, select");
        if (input && typeof input.focus === "function") {
          input.focus({ preventScroll: true });
        }
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }, 100);
  };

  const handleSave = async () => {
    try {
      setError("");
      setSuccess("");
      setFieldErrors({});
      setSaving(true);

      const token = getCookie("authToken");
      if (!token) {
        throw new Error("Authentication required. Please login again.");
      }

      // Client-side validations
      const errors = {};
      if (data.isBusinessProfile) {
        if (!data.businessName || data.businessName.trim().length < 2) {
          errors.businessName = "Business name must be at least 2 characters";
        }
        if (!data.contactPerson || data.contactPerson.trim().length < 2) {
          errors.contactPerson = "Contact person name must be at least 2 characters";
        }
        if (!data.businessCategory) {
          errors.businessCategory = "Business category is required";
        }
      } else {
        if (!data.fullName || data.fullName.trim().length < 2) {
          errors.fullName = "Full name must be at least 2 characters";
        }
      }

      if (!data.city) {
        errors.city = "City is required";
      }

      if (!data.pincode) {
        errors.pincode = "Pincode is required";
      } else if (!/^[1-9][0-9]{5}$/.test(data.pincode)) {
        errors.pincode = "Pincode must be a valid 6-digit number";
      }

      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        setSaving(false);
        scrollToFirstError();
        return;
      }

      // Prepare FormData for file upload
      const formData = new FormData();

      // Add text fields
      if (data.isBusinessProfile) {
        formData.append("isBusinessProfile", "true");
        formData.append("businessName", data.businessName || "");
        formData.append("businessCategory", data.businessCategory || "");
        formData.append("businessTagline", data.businessTagline || "");
        formData.append("contactPerson", data.contactPerson || "");
        formData.append("whatsappNumber", data.whatsappNumber || "");
        formData.append("website", data.website || "");
        formData.append("businessDescription", data.businessDescription || "");
        formData.append("facebook", data.facebook || "");
        formData.append("instagram", data.instagram || "");
        formData.append("linkedIn", data.linkedIn || "");
        formData.append("youtube", data.youtube || "");
        formData.append("twitter", data.twitter || "");
        if (data.fullName) {
          formData.append("fullName", data.fullName);
        }
        if (data.city) formData.append("city", data.city);
        if (data.pincode) formData.append("pincode", data.pincode);
        if (data.email) formData.append("email", data.email);
        formData.append("fastConnect", data.fastConnect ? "true" : "false");
        formData.append("isPrivateProfile", data.isPrivateProfile ? "true" : "false");
      } else {
        formData.append("isBusinessProfile", "false");
        if (data.fullName) formData.append("fullName", data.fullName);
        if (data.city) formData.append("city", data.city);
        if (data.pincode) formData.append("pincode", data.pincode);
        if (data.religion) formData.append("religion", data.religion);
        if (data.status) formData.append("status", data.status);
        if (data.gender) formData.append("gender", data.gender);
        if (data.birthDate) formData.append("dateOfBirth", data.birthDate);
        formData.append("habits", habits.join(","));
        formData.append("interests", interests.join(","));
        formData.append("skills", skills.join(","));
        formData.append("sports", sports.join(","));
        formData.append("preferredLanguage", languages.join(","));
        if (data.email) formData.append("email", data.email);
        if (industry) formData.append("industry", industry);
        if (company) formData.append("company", company);
        if (position) formData.append("position", position);
        formData.append("aboutMe", aboutMe || "");
        formData.append("fastConnect", data.fastConnect ? "true" : "false");
        formData.append("isPrivateProfile", data.isPrivateProfile ? "true" : "false");
      }

      // Add profile image if it's a new file
      if (profileImageFile) {
        formData.append("profileImage", profileImageFile);
      }
      if (businessDocumentFile) {
        formData.append("businessDocument", businessDocumentFile);
      }

      const response = await fetch(`${API_BASE_URL}/api/user/profile`, {
        method: "PUT",
        headers: {
          "Authorization": `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        const errorMessage = result.message || "Failed to update profile. Please try again.";
        // Try to parse field-specific errors
        const parsedErrors = parseFieldError(errorMessage);

        if (Object.keys(parsedErrors).length > 0) {
          // Field-specific error found
          setFieldErrors(parsedErrors);
          scrollToFirstError();
        } else {
          // General error - show at top
          setError(errorMessage);
          scrollToFirstError();
        }
        throw new Error(errorMessage);
      }

      // Update profile in cookies
      if (result.success && result.data && result.data.profile) {
        setCookie("userProfile", JSON.stringify(result.data.profile), 7);
        if (result.data.profile.fullName) {
          setCookie("userFullName", result.data.profile.fullName, 7);
        }
        if (result.data.profile.email) {
          setCookie("userEmail", result.data.profile.email, 7);
        }
        if (result.data.profile.profileImage) {
          setCookie("userProfileImage", result.data.profile.profileImage, 7);
        }

        // Dispatch custom event to notify Header to refresh
        window.dispatchEvent(new CustomEvent('profileUpdated'));
      }

      setSuccess("Profile updated successfully!");

      // Redirect to profile page after a short delay
      setTimeout(() => {
        navigate("/profile");
      }, 1500);

    } catch (err) {
      console.error("Error updating profile:", err);
      // Only set general error if no field-specific errors were set
      if (Object.keys(fieldErrors).length === 0) {
        setError(err.message || "Something went wrong. Please try again.");
        scrollToFirstError();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    navigate("/profile");
  };
  if (loading) {
    return (
      <>
        <Header></Header>
        <div className="dating-profile-wrapper">
          {/* <Sidebar></Sidebar> */}
          <div className="edit-profile-container">
            <div style={{ textAlign: "center", padding: "60px 20px", color: "#666" }}>
              Loading profile...
            </div>
          </div>
        </div>
        <Footer></Footer>
      </>
    );
  }

  return (
    <>
      <Header></Header>
      <div className="dating-profile-wrapper">
        {/* <Sidebar profileData={data.fullName ? { fullName: data.fullName, profileImage } : null}></Sidebar> */}

        <div className="edit-profile-container">
          <div className="edit-profile-card">
            {/* Header with Avatar */}
            <ProfilecardHeader
              showChangePassword={false}
              profileData={data.fullName ? {
                originalid: profileId,
                fullName: data.fullName,
                profileImage,
                coverImage,
                gender: data.gender,
                birthDate: data.birthDate,
                isBusinessProfile: data.isBusinessProfile,
                businessName: data.businessName,
                businessLogo: profileImage,
                businessCoverImage: coverImage
              } : null}
              onImageChange={handleImageChange}
              onCoverImageChange={handleCoverImageChange}
              showImageUpload={true}
            ></ProfilecardHeader>

            {/* Error Message */}
            {error && (
              <div className="message-error" style={{ margin: "20px" }}>
                {error}
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="message-success" style={{ margin: "20px" }}>
                {success}
              </div>
            )}

            {/* Profile Mode Toggle */}
            <div className="profile-mode-toggle-container" style={{ margin: "20px", padding: "15px 20px", background: "#F5F7FB", borderRadius: "12px", display: "flex", justifyContent: "space-between", alignItems: "center", border: "1px solid #E3E8F2" }}>
              <div>
                <h4 style={{ margin: 0, fontSize: "16px", fontWeight: "600", color: "#081332" }}>Profile Type</h4>
                <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#777E90" }}>Choose whether to show your personal details or represent a business.</p>
              </div>
              <label className="switch-label" style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", fontWeight: "600", color: "#EA650A" }}>
                <input
                  type="checkbox"
                  checked={data.isBusinessProfile || false}
                  onChange={(e) => {
                    updateData("isBusinessProfile", e.target.checked);
                  }}
                  style={{ width: "20px", height: "20px", accentColor: "#EA650A", cursor: "pointer" }}
                />
                Business Profile
              </label>
            </div>

            {/* Profile Privacy Toggle */}
            <div className="profile-privacy-toggle-container" style={{ margin: "20px", padding: "15px 20px", background: "#F5F7FB", borderRadius: "12px", display: "flex", justifyContent: "space-between", alignItems: "center", border: "1px solid #E3E8F2" }}>
              <div>
                <h4 style={{ margin: 0, fontSize: "16px", fontWeight: "600", color: "#081332" }}>Keep Profile Private</h4>
                <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#777E90" }}>
                  By default all profiles are public. When checked, your profile details cannot be accessed by the public or listed in member directories.
                </p>
              </div>
              <label className="switch-label" style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", fontWeight: "600", color: "#EA650A", whiteSpace: "nowrap" }}>
                <input
                  type="checkbox"
                  checked={data.isPrivateProfile || false}
                  onChange={(e) => {
                    updateData("isPrivateProfile", e.target.checked);
                  }}
                  style={{ width: "20px", height: "20px", accentColor: "#EA650A", cursor: "pointer" }}
                />
                Keep Profile Private
              </label>
            </div>

            {/* Contact Information */}
            {data.isBusinessProfile ? (
              <div className="edit-profile-contact-grid">
                {/* Business Name */}
                <div className="edit-form-group">
                  <div className="edit-input-wrapper">
                    <div className="input-icon">
                      <img src={mobileIcon} alt="Business Name"></img>
                    </div>
                    <div className="input-content">
                      <label className="input-label">Business Name <span style={{ color: "#dc2626" }}>*</span></label>
                      <input
                        type="text"
                        value={data.businessName || ""}
                        onChange={(e) => {
                          updateData("businessName", e.target.value);
                          if (fieldErrors.businessName) {
                            setFieldErrors(prev => {
                              const newErrors = { ...prev };
                              delete newErrors.businessName;
                              return newErrors;
                            });
                          }
                        }}
                        placeholder="Enter business name"
                        className={`form-input ${fieldErrors.businessName ? "input-error" : ""}`}
                      />
                    </div>
                  </div>
                  {fieldErrors.businessName && (
                    <div className="field-error-message" style={{ marginTop: "4px", fontSize: "12px", color: "#dc2626", paddingLeft: "60px" }}>
                      {fieldErrors.businessName}
                    </div>
                  )}
                </div>

                {/* Contact Person */}
                <div className="edit-form-group">
                  <div className="edit-input-wrapper">
                    <div className="input-icon">
                      <img src={mobileIcon} alt="Contact Person"></img>
                    </div>
                    <div className="input-content">
                      <label className="input-label">Contact Person <span style={{ color: "#dc2626" }}>*</span></label>
                      <input
                        type="text"
                        value={data.contactPerson || ""}
                        onChange={(e) => {
                          updateData("contactPerson", e.target.value);
                          if (fieldErrors.contactPerson) {
                            setFieldErrors(prev => {
                              const newErrors = { ...prev };
                              delete newErrors.contactPerson;
                              return newErrors;
                            });
                          }
                        }}
                        placeholder="Enter contact person name"
                        className={`form-input ${fieldErrors.contactPerson ? "input-error" : ""}`}
                      />
                    </div>
                  </div>
                  {fieldErrors.contactPerson && (
                    <div className="field-error-message" style={{ marginTop: "4px", fontSize: "12px", color: "#dc2626", paddingLeft: "60px" }}>
                      {fieldErrors.contactPerson}
                    </div>
                  )}
                </div>

                {/* Mobile Number */}
                <div className="edit-form-group">
                  <div className="edit-input-wrapper">
                    <div className="input-icon">
                      <img src={mobileIcon} alt="Mobile"></img>
                    </div>
                    <div className="input-content">
                      <label className="input-label">Mobile Number</label>
                      <input
                        type="text"
                        value={data.phoneNumber || ""}
                        placeholder="+91 6789067890"
                        className="form-input"
                        disabled
                      />
                    </div>
                  </div>
                </div>

                {/* Email Id */}
                <div className="edit-form-group">
                  <div className="edit-input-wrapper">
                    <div className="input-icon">
                      <img src={emailIcon} alt="Email"></img>
                    </div>
                    <div className="input-content">
                      <label className="input-label">Email Id</label>
                      <input
                        type="email"
                        value={data.email || ""}
                        onChange={(e) => {
                          updateData("email", e.target.value);
                          if (fieldErrors.email) {
                            setFieldErrors(prev => {
                              const newErrors = { ...prev };
                              delete newErrors.email;
                              return newErrors;
                            });
                          }
                        }}
                        placeholder="example@email.com"
                        className={`form-input ${fieldErrors.email ? "input-error" : ""}`}
                      />
                    </div>
                  </div>
                  {fieldErrors.email && (
                    <div className="field-error-message" style={{ marginTop: "4px", fontSize: "12px", color: "#dc2626", paddingLeft: "60px" }}>
                      {fieldErrors.email}
                    </div>
                  )}
                </div>

                {/* Business Category */}
                <div className="edit-form-group">
                  <div className="edit-input-wrapper">
                    <div className="input-icon">
                      <img src={dropdownIcon} alt="Category" style={{ width: "16px", opacity: 0.5 }}></img>
                    </div>
                    <div className="input-content">
                      <label className="input-label">Business Category <span style={{ color: "#dc2626" }}>*</span></label>
                      <select
                        value={data.businessCategory || ""}
                        onChange={(e) => {
                          updateData("businessCategory", e.target.value);
                          if (fieldErrors.businessCategory) {
                            setFieldErrors(prev => {
                              const newErrors = { ...prev };
                              delete newErrors.businessCategory;
                              return newErrors;
                            });
                          }
                        }}
                        className={`form-input ${fieldErrors.businessCategory ? "input-error" : ""}`}
                        disabled={loadingBusinessCategories}
                      >
                        <option value="">{loadingBusinessCategories ? "Loading categories..." : "Select Category"}</option>
                        {businessCategories.map((cat) => (
                          <option key={cat._id} value={cat._id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {fieldErrors.businessCategory && (
                    <div className="field-error-message" style={{ marginTop: "4px", fontSize: "12px", color: "#dc2626", paddingLeft: "60px" }}>
                      {fieldErrors.businessCategory}
                    </div>
                  )}
                </div>

                {/* City */}
                <div className="edit-form-group">
                  <div className="edit-input-wrapper">
                    <div className="input-icon">
                      <img src={cityIcon} alt="City"></img>
                    </div>
                    <div className="input-content">
                      <label className="input-label">City</label>
                      <select
                        value={data.city || ""}
                        onChange={(e) => {
                          updateData("city", e.target.value);
                          if (fieldErrors.city) {
                            setFieldErrors(prev => {
                              const newErrors = { ...prev };
                              delete newErrors.city;
                              return newErrors;
                            });
                          }
                        }}
                        className={`form-input ${fieldErrors.city ? "input-error" : ""}`}
                        disabled={loadingCities}
                      >
                        <option value="">{loadingCities ? "Loading cities..." : "Select City"}</option>
                        {citiesList.map((city) => (
                          <option key={city._id} value={city._id}>
                            {city.name.charAt(0).toUpperCase() + city.name.slice(1)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {fieldErrors.city && (
                    <div className="field-error-message" style={{ marginTop: "4px", fontSize: "12px", color: "#dc2626", paddingLeft: "60px" }}>
                      {fieldErrors.city}
                    </div>
                  )}
                </div>

                {/* Pincode */}
                <div className="edit-form-group">
                  <div className="edit-input-wrapper">
                    <div className="input-icon">
                      <img src={locationIcon} alt="Pincode"></img>
                    </div>
                    <div className="input-content">
                      <label className="input-label">Pincode</label>
                      <input
                        type="text"
                        value={data.pincode || ""}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "").slice(0, 6);
                          updateData("pincode", val);
                          if (fieldErrors.pincode) {
                            setFieldErrors(prev => {
                              const newErrors = { ...prev };
                              delete newErrors.pincode;
                              return newErrors;
                            });
                          }
                        }}
                        placeholder="Enter Pincode"
                        className={`form-input ${fieldErrors.pincode ? "input-error" : ""}`}
                      />
                    </div>
                  </div>
                  {fieldErrors.pincode && (
                    <div className="field-error-message" style={{ marginTop: "4px", fontSize: "12px", color: "#dc2626", paddingLeft: "60px" }}>
                      {fieldErrors.pincode}
                    </div>
                  )}
                </div>

                {/* WhatsApp Number */}
                <div className="edit-form-group">
                  <div className="edit-input-wrapper">
                    <div className="input-icon">
                      <svg width="18" height="18" fill="#555" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.717-1.456L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.42 9.864-9.858.002-2.634-1.02-5.11-2.881-6.974-1.861-1.864-4.339-2.891-6.986-2.892-5.44 0-9.865 4.42-9.869 9.858-.001 1.699.453 3.359 1.314 4.816L1.879 21.05l4.768-1.25.001-.001-.001-.001zM18.06 14.7c-.327-.164-1.933-.954-2.231-1.063-.298-.11-.517-.164-.735.164-.218.328-.844 1.063-1.035 1.281-.19.219-.381.246-.708.082-1.296-.649-2.213-1.127-3.096-2.641-.237-.406-.237-.406.115-.811.238-.274.526-.642.668-.823.143-.182.164-.328.082-.492-.082-.164-.735-1.77-.923-2.231-.253-.615-.558-.508-.735-.515-.17-.006-.364-.007-.559-.007-.195 0-.514.073-.783.37-.269.296-1.027 1.006-1.027 2.454 0 1.448 1.054 2.846 1.202 3.044.148.197 2.073 3.167 5.023 4.444.702.304 1.25.485 1.678.621.705.224 1.347.193 1.854.117.565-.084 1.933-.791 2.205-1.556.272-.765.272-1.42.19-1.556-.081-.137-.298-.218-.625-.382z"/></svg>
                    </div>
                    <div className="input-content">
                      <label className="input-label">WhatsApp Number</label>
                      <input
                        type="text"
                        value={data.whatsappNumber || ""}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                          updateData("whatsappNumber", val);
                        }}
                        placeholder="10 digit number"
                        className="form-input"
                      />
                    </div>
                  </div>
                </div>

                {/* Website */}
                <div className="edit-form-group">
                  <div className="edit-input-wrapper">
                    <div className="input-icon">
                      <svg width="18" height="18" fill="#555" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
                    </div>
                    <div className="input-content">
                      <label className="input-label">Website URL</label>
                      <input
                        type="text"
                        value={data.website || ""}
                        onChange={(e) => updateData("website", e.target.value)}
                        placeholder="https://example.com"
                        className="form-input"
                      />
                    </div>
                  </div>
                </div>

                {/* Business Tagline */}
                <div className="edit-form-group" style={{ gridColumn: "span 2" }}>
                  <div className="edit-input-wrapper">
                    <div className="input-icon">
                      <span style={{ fontSize: "18px", color: "#555", fontWeight: "bold" }}>“</span>
                    </div>
                    <div className="input-content">
                      <label className="input-label">Business Tagline</label>
                      <input
                        type="text"
                        value={data.businessTagline || ""}
                        onChange={(e) => updateData("businessTagline", e.target.value)}
                        placeholder="Enter a tagline for your business"
                        className="form-input"
                      />
                    </div>
                  </div>
                </div>

                {/* Business Verification Document */}
                <div className="edit-form-group" style={{ gridColumn: "span 2", marginTop: "12px" }}>
                  <label className="input-label" style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "#081332" }}>
                    Business Document <span style={{ fontWeight: 400, color: "#777E90", fontSize: "12px" }}>(Optional — GST certificate, registration certificate, PDF, PNG, JPG)</span>
                  </label>
                  <div
                    style={{
                      border: "2px dashed #DDE2EE",
                      borderRadius: "12px",
                      padding: "16px 20px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "16px",
                      flexWrap: "wrap",
                      backgroundColor: "#FAFBFC",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      <div style={{
                        width: "40px",
                        height: "40px",
                        borderRadius: "8px",
                        backgroundColor: "#FFEFE5",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#EA650A"
                      }}>
                        📄
                      </div>
                      <div>
                        <div style={{ fontSize: "14px", fontWeight: "600", color: "#081332" }}>
                          {businessDocumentFile
                            ? businessDocumentFile.name
                            : data.businessDocument
                            ? "Document Attached"
                            : "No Document Attached Yet"}
                        </div>
                        <div style={{ fontSize: "12px", color: "#777E90" }}>
                          {businessDocumentFile
                            ? `${(businessDocumentFile.size / 1024 / 1024).toFixed(2)} MB (Selected — will upload on save)`
                            : data.businessDocument
                            ? "Your business verification document is on file."
                            : "Attach proof of business registration or identity to get verified."}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      {data.businessDocument && !businessDocumentFile && (
                        <a
                          href={resolveImageUrl(data.businessDocument)}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            fontSize: "13px",
                            fontWeight: "600",
                            color: "#3b82f6",
                            textDecoration: "none",
                            padding: "8px 16px",
                            border: "1px solid #3b82f6",
                            borderRadius: "8px",
                            backgroundColor: "#fff",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px"
                          }}
                        >
                          View Current Document
                        </a>
                      )}
                      <label
                        htmlFor="edit-business-document-upload"
                        style={{
                          fontSize: "13px",
                          fontWeight: "600",
                          color: "#fff",
                          backgroundColor: "#EA650A",
                          cursor: "pointer",
                          padding: "8px 16px",
                          borderRadius: "8px",
                          display: "inline-block",
                          transition: "all 0.2s"
                        }}
                      >
                        {businessDocumentFile || data.businessDocument ? "Upload New File" : "Choose File"}
                      </label>
                      <input
                        type="file"
                        id="edit-business-document-upload"
                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                        onChange={handleDocumentChange}
                        style={{ display: "none" }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="edit-profile-contact-grid">
                <div className="edit-form-group">
                  <div className="edit-input-wrapper">
                    <div className="input-icon">
                      <img src={mobileIcon} alt="Mobile"></img>
                    </div>
                    <div className="input-content">
                      <label className="input-label">Full Name</label>
                      <input
                        type="text"
                        value={data.fullName || ""}
                        onChange={(e) => {
                          updateData("fullName", e.target.value);
                          // Clear error when user starts typing
                          if (fieldErrors.fullName) {
                            setFieldErrors(prev => {
                              const newErrors = { ...prev };
                              delete newErrors.fullName;
                              return newErrors;
                            });
                          }
                        }}
                        placeholder="Enter full name"
                        className={`form-input ${fieldErrors.fullName ? "input-error" : ""}`}
                      />
                    </div>
                  </div>
                  {fieldErrors.fullName && (
                    <div className="field-error-message" style={{ marginTop: "4px", fontSize: "12px", color: "#dc2626", paddingLeft: "60px" }}>
                      {fieldErrors.fullName}
                    </div>
                  )}
                </div>

                <div className="edit-form-group">
                  <div className="edit-input-wrapper">
                    <div className="input-icon">
                      <img src={mobileIcon} alt="Mobile"></img>
                    </div>
                    <div className="input-content">
                      <label className="input-label">Mobile Number</label>
                      <input
                        type="text"
                        value={data.phoneNumber || ""}
                        onChange={(e) => updateData("phoneNumber", e.target.value)}
                        placeholder="+91 6789067890"
                        className="form-input"
                        disabled
                      />
                    </div>
                  </div>
                </div>

                <div className="edit-form-group">
                  <div className="edit-input-wrapper">
                    <div className="input-icon">
                      <img src={emailIcon} alt="Email"></img>
                    </div>
                    <div className="input-content">
                      <label className="input-label">Email Id</label>
                      <input
                        type="email"
                        value={data.email || ""}
                        onChange={(e) => {
                          updateData("email", e.target.value);
                          if (fieldErrors.email) {
                            setFieldErrors(prev => {
                              const newErrors = { ...prev };
                              delete newErrors.email;
                              return newErrors;
                            });
                          }
                        }}
                        placeholder="example@email.com"
                        className={`form-input ${fieldErrors.email ? "input-error" : ""}`}
                      />
                    </div>
                  </div>
                  {fieldErrors.email && (
                    <div className="field-error-message" style={{ marginTop: "4px", fontSize: "12px", color: "#dc2626", paddingLeft: "60px" }}>
                      {fieldErrors.email}
                    </div>
                  )}
                </div>
                <div className="edit-form-group">
                  <div className="edit-input-wrapper">
                    <div className="input-icon">
                      <img src={calenderIcon} alt="Calendar"></img>
                    </div>
                    <div className="input-content">
                      <label className="input-label">Date of birth</label>
                      <input
                        type="date"
                        value={data.birthDate || ""}
                        onChange={(e) => {
                          const selectedDate = e.target.value;
                          // Validate 18+ on change
                          if (selectedDate) {
                            const birthDate = new Date(selectedDate);
                            const today = new Date();
                            let age = today.getFullYear() - birthDate.getFullYear();
                            const monthDiff = today.getMonth() - birthDate.getMonth();
                            if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                              age--;
                            }
                            if (age < 18) {
                              alert("You must be at least 18 years old");
                              return;
                            }
                          }
                          updateData("birthDate", selectedDate);
                          if (fieldErrors.birthDate) {
                            setFieldErrors(prev => {
                              const newErrors = { ...prev };
                              delete newErrors.birthDate;
                              return newErrors;
                            });
                          }
                        }}
                        max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split('T')[0]}
                        className={`form-input ${fieldErrors.birthDate ? "input-error" : ""}`}
                      />
                    </div>
                  </div>
                  {fieldErrors.birthDate && (
                    <div className="field-error-message" style={{ marginTop: "4px", fontSize: "12px", color: "#dc2626", paddingLeft: "60px" }}>
                      {fieldErrors.birthDate}
                    </div>
                  )}
                </div>
                <div className="edit-form-group">
                  <div className="edit-input-wrapper">
                    <div className="input-icon">
                      <img src={cityIcon} alt="City"></img>
                    </div>
                    <div className="input-content">
                      <label className="input-label">City</label>
                      <select
                        value={data.city || ""}
                        onChange={(e) => {
                          updateData("city", e.target.value);
                          if (fieldErrors.city) {
                            setFieldErrors(prev => {
                              const newErrors = { ...prev };
                              delete newErrors.city;
                              return newErrors;
                            });
                          }
                        }}
                        className={`form-input ${fieldErrors.city ? "input-error" : ""}`}
                        disabled={loadingCities}
                      >
                        <option value="">{loadingCities ? "Loading cities..." : "Select City"}</option>
                        {citiesList.map((city) => (
                          <option key={city._id} value={city._id}>
                            {city.name.charAt(0).toUpperCase() + city.name.slice(1)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {fieldErrors.city && (
                    <div className="field-error-message" style={{ marginTop: "4px", fontSize: "12px", color: "#dc2626", paddingLeft: "60px" }}>
                      {fieldErrors.city}
                    </div>
                  )}
                </div>

                <div className="edit-form-group">
                  <div className="edit-input-wrapper">
                    <div className="input-icon">
                      <img src={locationIcon} alt="Pincode"></img>
                    </div>
                    <div className="input-content">
                      <label className="input-label">Pincode</label>
                      <input
                        type="text"
                        value={data.pincode || ""}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "").slice(0, 6);
                          updateData("pincode", val);
                          if (fieldErrors.pincode) {
                            setFieldErrors(prev => {
                              const newErrors = { ...prev };
                              delete newErrors.pincode;
                              return newErrors;
                            });
                          }
                        }}
                        placeholder="Enter Pincode"
                        className={`form-input ${fieldErrors.pincode ? "input-error" : ""}`}
                      />
                    </div>
                  </div>
                  {fieldErrors.pincode && (
                    <div className="field-error-message" style={{ marginTop: "4px", fontSize: "12px", color: "#dc2626", paddingLeft: "60px" }}>
                      {fieldErrors.pincode}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* More Information Section */}
            {data.isBusinessProfile ? (
              <>
                {/* Business Description */}
                <div className="edit-profile-more-info" style={{ marginTop: "20px" }}>
                  <h3>About the Business</h3>
                  <div className="edit-profile-section" style={{ padding: "0" }}>
                    <textarea
                      value={data.businessDescription || ""}
                      onChange={(e) => updateData("businessDescription", e.target.value)}
                      placeholder="Describe your business, products, or services..."
                      style={{
                        width: "100%",
                        minHeight: "120px",
                        padding: "12px 16px",
                        border: "1px solid #E8EDF3",
                        borderRadius: "8px",
                        fontSize: "14px",
                        fontFamily: "Inter, sans-serif",
                        lineHeight: "1.6",
                        resize: "vertical",
                        outline: "none"
                      }}
                    />
                  </div>
                </div>

                {/* Business Social Links */}
                <div className="edit-profile-more-info" style={{ marginTop: "30px" }}>
                  <h3>Social Media Links</h3>
                  <div className="edit-profile-section">
                    <div className="edit-profile-info-grid">
                      {/* Facebook */}
                      <div className="edit-profile-field-inline" style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                        <label style={{ minWidth: "120px", margin: 0 }}>Facebook</label>
                        <input
                          type="text"
                          value={data.facebook || ""}
                          onChange={(e) => updateData("facebook", e.target.value)}
                          placeholder="Facebook profile URL"
                          style={{ flex: 1, padding: "10px", borderRadius: "6px", border: "1px solid #E8EDF3" }}
                        />
                      </div>

                      {/* Instagram */}
                      <div className="edit-profile-field-inline" style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                        <label style={{ minWidth: "120px", margin: 0 }}>Instagram</label>
                        <input
                          type="text"
                          value={data.instagram || ""}
                          onChange={(e) => updateData("instagram", e.target.value)}
                          placeholder="Instagram profile URL"
                          style={{ flex: 1, padding: "10px", borderRadius: "6px", border: "1px solid #E8EDF3" }}
                        />
                      </div>

                      {/* LinkedIn */}
                      <div className="edit-profile-field-inline" style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                        <label style={{ minWidth: "120px", margin: 0 }}>LinkedIn</label>
                        <input
                          type="text"
                          value={data.linkedIn || ""}
                          onChange={(e) => updateData("linkedIn", e.target.value)}
                          placeholder="LinkedIn profile URL"
                          style={{ flex: 1, padding: "10px", borderRadius: "6px", border: "1px solid #E8EDF3" }}
                        />
                      </div>

                      {/* YouTube */}
                      <div className="edit-profile-field-inline" style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                        <label style={{ minWidth: "120px", margin: 0 }}>YouTube</label>
                        <input
                          type="text"
                          value={data.youtube || ""}
                          onChange={(e) => updateData("youtube", e.target.value)}
                          placeholder="YouTube channel URL"
                          style={{ flex: 1, padding: "10px", borderRadius: "6px", border: "1px solid #E8EDF3" }}
                        />
                      </div>

                      {/* Twitter */}
                      <div className="edit-profile-field-inline" style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                        <label style={{ minWidth: "120px", margin: 0 }}>Twitter / X</label>
                        <input
                          type="text"
                          value={data.twitter || ""}
                          onChange={(e) => updateData("twitter", e.target.value)}
                          placeholder="Twitter profile URL"
                          style={{ flex: 1, padding: "10px", borderRadius: "6px", border: "1px solid #E8EDF3" }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="edit-profile-more-info">
              <h3>More Information</h3>
              <div className="edit-profile-section">
                <div className="edit-profile-tags-container">
                  <div className="edit-profile-label">Interest</div>
                  <div className="edit-profile-tags-row" style={{ position: "relative" }}>
                    <div className="edit-profile-tags">
                      {interests.map((interest, index) => (
                        <span key={index} className="edit-profile-tag">
                          {interest}
                          <button
                            className="edit-profile-tag-remove"
                            onClick={() => removeInterest(index)}
                          >
                            <img src={removeIcom} alt="Remove"></img>
                          </button>
                        </span>
                      ))}
                    </div>
                    <button
                      className="edit-profile-dropdown-toggle"
                      onClick={() => setShowInterestsDropdown(!showInterestsDropdown)}
                    >
                      <img src={dropdownIcon} alt="Dropdown"></img>
                    </button>
                    {showInterestsDropdown && (
                      <div className="edit-profile-dropdown-menu" style={{
                        position: "absolute",
                        top: "100%",
                        right: 0,
                        backgroundColor: "white",
                        border: "1px solid #E8EDF3",
                        borderRadius: "8px",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                        maxHeight: "300px",
                        overflowY: "auto",
                        zIndex: 1000,
                        minWidth: "200px",
                        marginTop: "8px"
                      }}>
                        {loadingInterests ? (
                          <div style={{ padding: "12px", textAlign: "center", color: "#666" }}>
                            Loading...
                          </div>
                        ) : interestsList.length === 0 ? (
                          <div style={{ padding: "12px", textAlign: "center", color: "#666" }}>
                            No interests available
                          </div>
                        ) : (
                          interestsList.map((interest) => (
                            <div
                              key={interest._id}
                              onClick={() => {
                                toggleInterest(interest.name);
                              }}
                              style={{
                                padding: "10px 16px",
                                cursor: "pointer",
                                backgroundColor: interests.includes(interest.name) ? "#F0F4F8" : "white",
                                borderBottom: "1px solid #E8EDF3"
                              }}
                              onMouseEnter={(e) => {
                                if (!interests.includes(interest.name)) {
                                  e.target.style.backgroundColor = "#F9FBFE";
                                }
                              }}
                              onMouseLeave={(e) => {
                                if (!interests.includes(interest.name)) {
                                  e.target.style.backgroundColor = "white";
                                }
                              }}
                            >
                              {interest.name}
                              {interests.includes(interest.name) && (
                                <span style={{ marginLeft: "8px", color: "#EA650A" }}>✓</span>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              {fieldErrors.interests && (
                <div style={{
                  marginTop: "8px",
                  marginBottom: "16px",
                  fontSize: "12px",
                  color: "#dc2626",
                  display: "block",
                  width: "100%",
                  paddingLeft: "0"
                }}>
                  {fieldErrors.interests}
                </div>
              )}
              <div className="edit-profile-section">
                <div className="edit-profile-tags-container">
                  <div className="edit-profile-label">Habits</div>
                  <div className="edit-profile-tags-row" style={{ position: "relative" }}>
                    <div className="edit-profile-tags">
                      {habits.map((habit, index) => (
                        <span key={index} className="edit-profile-tag">
                          {habit}
                          <button
                            className="edit-profile-tag-remove"
                            onClick={() => removeHabit(index)}
                          >
                            <img src={removeIcom} alt="Remove"></img>
                          </button>
                        </span>
                      ))}
                    </div>
                    <button
                      className="edit-profile-dropdown-toggle"
                      onClick={() => setShowHabitsDropdown(!showHabitsDropdown)}
                    >
                      <img src={dropdownIcon} alt="Dropdown"></img>
                    </button>
                    {showHabitsDropdown && (
                      <div className="edit-profile-dropdown-menu" style={{
                        position: "absolute",
                        top: "100%",
                        right: 0,
                        backgroundColor: "white",
                        border: "1px solid #E8EDF3",
                        borderRadius: "8px",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                        maxHeight: "300px",
                        overflowY: "auto",
                        zIndex: 1000,
                        minWidth: "200px",
                        marginTop: "8px"
                      }}>
                        {loadingHabits ? (
                          <div style={{ padding: "12px", textAlign: "center", color: "#666" }}>
                            Loading...
                          </div>
                        ) : habitsList.length === 0 ? (
                          <div style={{ padding: "12px", textAlign: "center", color: "#666" }}>
                            No habits available
                          </div>
                        ) : (
                          habitsList.map((habit) => (
                            <div
                              key={habit._id}
                              onClick={() => {
                                toggleHabit(habit.name);
                              }}
                              style={{
                                padding: "10px 16px",
                                cursor: "pointer",
                                backgroundColor: habits.includes(habit.name) ? "#F0F4F8" : "white",
                                borderBottom: "1px solid #E8EDF3"
                              }}
                              onMouseEnter={(e) => {
                                if (!habits.includes(habit.name)) {
                                  e.target.style.backgroundColor = "#F9FBFE";
                                }
                              }}
                              onMouseLeave={(e) => {
                                if (!habits.includes(habit.name)) {
                                  e.target.style.backgroundColor = "white";
                                }
                              }}
                            >
                              {habit.name}
                              {habits.includes(habit.name) && (
                                <span style={{ marginLeft: "8px", color: "#EA650A" }}>✓</span>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              {fieldErrors.habits && (
                <div style={{
                  marginTop: "8px",
                  marginBottom: "16px",
                  fontSize: "12px",
                  color: "#dc2626",
                  display: "block",
                  width: "100%",
                  paddingLeft: "0"
                }}>
                  {fieldErrors.habits}
                </div>
              )}

              <div className="edit-profile-section">
                <div className="edit-profile-tags-container">
                  <div className="edit-profile-label">Skills</div>
                  <div className="edit-profile-tags-row" style={{ position: "relative" }}>
                    <div className="edit-profile-tags">
                      {skills.map((skill, index) => (
                        <span key={index} className="edit-profile-tag">
                          {skill}
                          <button
                            className="edit-profile-tag-remove"
                            onClick={() => removeSkill(index)}
                          >
                            <img src={removeIcom} alt="Remove"></img>
                          </button>
                        </span>
                      ))}
                    </div>
                    <button
                      className="edit-profile-dropdown-toggle"
                      onClick={() => setShowSkillsDropdown(!showSkillsDropdown)}
                    >
                      <img src={dropdownIcon} alt="Dropdown"></img>
                    </button>
                    {showSkillsDropdown && (
                      <div className="edit-profile-dropdown-menu" style={{
                        position: "absolute",
                        top: "100%",
                        right: 0,
                        backgroundColor: "white",
                        border: "1px solid #E8EDF3",
                        borderRadius: "8px",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                        maxHeight: "300px",
                        overflowY: "auto",
                        zIndex: 1000,
                        minWidth: "200px",
                        marginTop: "8px"
                      }}>
                        {loadingSkills ? (
                          <div style={{ padding: "12px", textAlign: "center", color: "#666" }}>
                            Loading...
                          </div>
                        ) : skillsList.length === 0 ? (
                          <div style={{ padding: "12px", textAlign: "center", color: "#666" }}>
                            No skills available
                          </div>
                        ) : (
                          skillsList.map((skill) => (
                            <div
                              key={skill._id}
                              onClick={() => {
                                toggleSkill(skill.name);
                              }}
                              style={{
                                padding: "10px 16px",
                                cursor: "pointer",
                                backgroundColor: skills.includes(skill.name) ? "#F0F4F8" : "white",
                                borderBottom: "1px solid #E8EDF3"
                              }}
                              onMouseEnter={(e) => {
                                if (!skills.includes(skill.name)) {
                                  e.target.style.backgroundColor = "#F9FBFE";
                                }
                              }}
                              onMouseLeave={(e) => {
                                if (!skills.includes(skill.name)) {
                                  e.target.style.backgroundColor = "white";
                                }
                              }}
                            >
                              {skill.name}
                              {skills.includes(skill.name) && (
                                <span style={{ marginLeft: "8px", color: "#EA650A" }}>✓</span>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              {fieldErrors.skills && (
                <div style={{
                  marginTop: "8px",
                  marginBottom: "16px",
                  fontSize: "12px",
                  color: "#dc2626",
                  display: "block",
                  width: "100%",
                  paddingLeft: "0"
                }}>
                  {fieldErrors.skills}
                </div>
              )}

              <div className="edit-profile-section">
                <div className="edit-profile-tags-container">
                  <div className="edit-profile-label">Sports</div>
                  <div className="edit-profile-tags-row" style={{ position: "relative" }}>
                    <div className="edit-profile-tags">
                      {sports.map((sport, index) => (
                        <span key={index} className="edit-profile-tag">
                          {sport}
                          <button
                            className="edit-profile-tag-remove"
                            onClick={() => removeSport(index)}
                          >
                            <img src={removeIcom} alt="Remove"></img>
                          </button>
                        </span>
                      ))}
                    </div>
                    <button
                      className="edit-profile-dropdown-toggle"
                      onClick={() => setShowSportsDropdown(!showSportsDropdown)}
                    >
                      <img src={dropdownIcon} alt="Dropdown"></img>
                    </button>
                    {showSportsDropdown && (
                      <div className="edit-profile-dropdown-menu" style={{
                        position: "absolute",
                        top: "100%",
                        right: 0,
                        backgroundColor: "white",
                        border: "1px solid #E8EDF3",
                        borderRadius: "8px",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                        maxHeight: "300px",
                        overflowY: "auto",
                        zIndex: 1000,
                        minWidth: "200px",
                        marginTop: "8px"
                      }}>
                        {loadingSports ? (
                          <div style={{ padding: "12px", textAlign: "center", color: "#666" }}>
                            Loading...
                          </div>
                        ) : sportsList.length === 0 ? (
                          <div style={{ padding: "12px", textAlign: "center", color: "#666" }}>
                            No sports available
                          </div>
                        ) : (
                          sportsList.map((sport) => (
                            <div
                              key={sport._id}
                              onClick={() => {
                                toggleSport(sport.name);
                              }}
                              style={{
                                padding: "10px 16px",
                                cursor: "pointer",
                                backgroundColor: sports.includes(sport.name) ? "#F0F4F8" : "white",
                                borderBottom: "1px solid #E8EDF3"
                              }}
                              onMouseEnter={(e) => {
                                if (!sports.includes(sport.name)) {
                                  e.target.style.backgroundColor = "#F9FBFE";
                                }
                              }}
                              onMouseLeave={(e) => {
                                if (!sports.includes(sport.name)) {
                                  e.target.style.backgroundColor = "white";
                                }
                              }}
                            >
                              {sport.name}
                              {sports.includes(sport.name) && (
                                <span style={{ marginLeft: "8px", color: "#EA650A" }}>✓</span>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              {fieldErrors.sports && (
                <div style={{
                  marginTop: "8px",
                  marginBottom: "16px",
                  fontSize: "12px",
                  color: "#dc2626",
                  display: "block",
                  width: "100%",
                  paddingLeft: "0"
                }}>
                  {fieldErrors.sports}
                </div>
              )}

              {/* Additional Info Grid */}
              <div className="edit-profile-info-grid">
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <div className="edit-profile-field-inline">
                    <label>Gender</label>
                    <select
                      value={data.gender || ""}
                      onChange={(e) => {
                        updateData("gender", e.target.value);
                        if (fieldErrors.gender) {
                          setFieldErrors(prev => {
                            const newErrors = { ...prev };
                            delete newErrors.gender;
                            return newErrors;
                          });
                        }
                      }}
                      className={fieldErrors.gender ? "input-error" : ""}
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                    <span className="edit-profile-select-arrow">
                      <img src={dropdownIcon} alt="Dropdown"></img>
                    </span>
                  </div>
                  {fieldErrors.gender && (
                    <div style={{ marginTop: "4px", fontSize: "12px", color: "#dc2626", paddingLeft: "20px" }}>
                      {fieldErrors.gender}
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <div className="edit-profile-field-inline">
                    <label>Religion</label>
                    <select
                      value={data.religion || ""}
                      onChange={(e) => {
                        updateData("religion", e.target.value);
                        if (fieldErrors.religion) {
                          setFieldErrors(prev => {
                            const newErrors = { ...prev };
                            delete newErrors.religion;
                            return newErrors;
                          });
                        }
                      }}
                      className={fieldErrors.religion ? "input-error" : ""}
                    >
                      <option value="">Select Religion</option>
                      <option value="Hinduism">Hinduism</option>
                      <option value="Islam">Islam</option>
                      <option value="Christianity">Christianity</option>
                      <option value="Sikhism">Sikhism</option>
                      <option value="Buddhism">Buddhism</option>
                      <option value="Jainism">Jainism</option>
                    </select>
                    <span className="edit-profile-select-arrow">
                      <img src={dropdownIcon} alt="Dropdown"></img>
                    </span>
                  </div>
                  {fieldErrors.religion && (
                    <div style={{ marginTop: "4px", fontSize: "12px", color: "#dc2626", paddingLeft: "20px" }}>
                      {fieldErrors.religion}
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <div className="edit-profile-field-inline">
                    <label>Marital Status</label>
                    <select
                      value={data.status || ""}
                      onChange={(e) => {
                        updateData("status", e.target.value);
                        if (fieldErrors.status) {
                          setFieldErrors(prev => {
                            const newErrors = { ...prev };
                            delete newErrors.status;
                            return newErrors;
                          });
                        }
                      }}
                      className={fieldErrors.status ? "input-error" : ""}
                    >
                      <option value="">Select Marital Status</option>
                      <option value="Single">Single</option>
                      <option value="Married">Married</option>
                      <option value="Divorced">Divorced</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                    <span className="edit-profile-select-arrow">
                      <img src={dropdownIcon} alt="Dropdown"></img>
                    </span>
                  </div>
                  {fieldErrors.status && (
                    <div style={{ marginTop: "4px", fontSize: "12px", color: "#dc2626", paddingLeft: "20px" }}>
                      {fieldErrors.status}
                    </div>
                  )}
                </div>
                <div className="edit-profile-section">
                  <div className="edit-profile-tags-container">
                    <div className="edit-profile-label">Languages Spoken</div>
                    <div className="edit-profile-tags-row" style={{ position: "relative" }}>
                      <div className="edit-profile-tags">
                        {languages.map((language, index) => (
                          <span key={index} className="edit-profile-tag">
                            {language}
                            <button
                              className="edit-profile-tag-remove"
                              onClick={() => removeLanguage(index)}
                            >
                              <img src={removeIcom} alt="Remove"></img>
                            </button>
                          </span>
                        ))}
                      </div>
                      <button className="edit-profile-dropdown-toggle" onClick={() => setShowLanguagesDropdown(!showLanguagesDropdown)}>
                        <img src={dropdownIcon} alt="Dropdown"></img>
                      </button>
                      {showLanguagesDropdown && (
                        <div className="edit-profile-dropdown-menu" style={{ position: "absolute", top: "100%", right: 0, backgroundColor: "white", border: "1px solid #E8EDF3", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)", maxHeight: "300px", overflowY: "auto", zIndex: 1000, minWidth: "200px", marginTop: "8px" }}>
                          {["Hindi", "Bengali", "Marathi", "Telugu", "Tamil", "Gujarati", "Urdu", "Kannada", "Odia", "Malayalam", "English", "Spanish"].map((language) => (
                            <div
                              key={language}
                              onClick={() => {
                                toggleLanguage(language);
                              }}
                              style={{
                                padding: "10px 16px",
                                cursor: "pointer",
                                backgroundColor: languages.includes(language) ? "#F0F4F8" : "white",
                                borderBottom: "1px solid #E8EDF3"
                              }}
                              onMouseEnter={(e) => {
                                if (!languages.includes(language)) {
                                  e.target.style.backgroundColor = "#F9FBFE";
                                }
                              }}
                              onMouseLeave={(e) => {
                                if (!languages.includes(language)) {
                                  e.target.style.backgroundColor = "white";
                                }
                              }}
                            >
                              {language}
                              {languages.includes(language) && (
                                <span style={{ marginLeft: "8px", color: "#EA650A" }}>✓</span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  {fieldErrors.preferredLanguage && (
                    <div className="field-error-message" style={{ marginTop: "8px", fontSize: "12px", color: "#dc2626" }}>
                      {fieldErrors.preferredLanguage}
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <div className="edit-profile-field-inline">
                    <label>Industry <span className="required">*</span></label>
                    <select
                      value={industry || ""}
                      onChange={(e) => {
                        setIndustry(e.target.value);
                        setCompany(""); // Clear company when industry changes
                        if (fieldErrors.industry) {
                          setFieldErrors(prev => {
                            const newErrors = { ...prev };
                            delete newErrors.industry;
                            return newErrors;
                          });
                        }
                      }}
                      disabled={loadingIndustries}
                      className={fieldErrors.industry ? "input-error" : ""}
                    >
                      <option value="">Select Industry</option>
                      {industriesList.map((ind) => (
                        <option key={ind._id} value={ind._id}>
                          {ind.name}
                        </option>
                      ))}
                    </select>
                    <span className="edit-profile-select-arrow">
                      <img src={dropdownIcon} alt="Dropdown"></img>
                    </span>
                  </div>
                  {fieldErrors.industry && (
                    <div style={{ marginTop: "4px", fontSize: "12px", color: "#dc2626", paddingLeft: "20px" }}>
                      {fieldErrors.industry}
                    </div>
                  )}
                </div>
                {industry && (
                  <div className="edit-profile-field-inline">
                    <label>Company</label>
                    <select
                      value={company || ""}
                      onChange={(e) => setCompany(e.target.value)}
                      disabled={loadingCompanies}
                    >
                      <option value="">Select Company</option>
                      {companiesList.map((comp) => (
                        <option key={comp._id} value={comp._id}>
                          {comp.name}
                        </option>
                      ))}
                    </select>
                    <span className="edit-profile-select-arrow">
                      <img src={dropdownIcon} alt="Dropdown"></img>
                    </span>
                  </div>
                )}
                {industry && (
                  <div className="edit-profile-field-inline">
                    <label>Position</label>
                    <select
                      value={position || ""}
                      onChange={(e) => setPosition(e.target.value)}
                      disabled={loadingPositions}
                    >
                      <option value="">Select Position</option>
                      {positionsList.map((pos) => (
                        <option key={pos._id} value={pos._id}>
                          {pos.name}
                        </option>
                      ))}
                    </select>
                    <span className="edit-profile-select-arrow">
                      <img src={dropdownIcon} alt="Dropdown"></img>
                    </span>
                  </div>
                )}

                <div
                  className="edit-profile-field-inline"
                  style={{ gridColumn: "1 / -1", padding: "14px 20px" }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap", marginBottom: "4px" }}>
                    <label style={{ margin: 0 }}>About Me</label>
                    <button
                      type="button"
                      disabled={generatingAboutMe}
                      onClick={async () => {
                        try {
                          setGeneratingAboutMe(true);
                          const token = getCookie("authToken");
                          if (!token) return;
                          const response = await fetch(`${API_BASE_URL}/api/user/generate-about-me`, {
                            method: "POST",
                            headers: {
                              "Authorization": `Bearer ${token}`,
                              "Content-Type": "application/json",
                            },
                            body: JSON.stringify({
                              fullName: data.fullName,
                              city: data.city,
                              industry,
                              company,
                              position,
                              skills,
                              interests,
                              habits,
                            }),
                          });
                          const resJson = await response.json();
                          if (response.ok && resJson.success && resJson.data?.aboutMe) {
                            setAboutMe(resJson.data.aboutMe);
                          } else {
                            setError(resJson.message || "Failed to generate About Me");
                          }
                        } catch (err) {
                          console.error("Error generating About Me:", err);
                          setError("Failed to generate About Me with AI");
                        } finally {
                          setGeneratingAboutMe(false);
                        }
                      }}
                      style={{
                        padding: "6px 14px",
                        borderRadius: "9999px",
                        border: "1px solid #EA650A",
                        backgroundColor: "#FFF7ED",
                        color: "#EA650A",
                        fontSize: "12.5px",
                        fontWeight: "600",
                        cursor: generatingAboutMe ? "not-allowed" : "pointer",
                        opacity: generatingAboutMe ? 0.7 : 1,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                      }}
                    >
                      <span>✨</span>
                      <span>{generatingAboutMe ? "Generating..." : "Generate with AI"}</span>
                    </button>
                  </div>
                  <textarea
                    value={aboutMe}
                    onChange={(e) => setAboutMe(e.target.value.slice(0, 600))}
                    placeholder="Write a short bio about yourself, your experience, and what you're looking for — or click 'Generate with AI'..."
                    rows={3}
                    maxLength={600}
                    style={{
                      width: "100%",
                      border: "none",
                      borderTop: "1px solid #F0F0F4",
                      paddingTop: "10px",
                      fontSize: "15px",
                      lineHeight: "1.6",
                      color: "#081332",
                      fontWeight: "500",
                      resize: "vertical",
                      boxSizing: "border-box",
                      outline: "none",
                      background: "transparent",
                      fontFamily: "'Inter', sans-serif",
                    }}
                  />
                  <div style={{ textAlign: "right", fontSize: "11.5px", color: "#94A3B8", marginTop: "2px" }}>
                    {aboutMe.length}/600
                  </div>
                </div>
              </div>

            </div>
            )}

            {/* Action Buttons */}
            <div className="edit-profile-actions">
              <button
                className="edit-profile-cancel-btn"
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                className="edit-profile-save-btn"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <Footer></Footer>
    </>
  );
}
