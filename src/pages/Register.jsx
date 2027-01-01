import React, { useState, useEffect } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import logo from "../../src/assets/image/connect_logo.png"
import mobileIcon from "../../src/assets/image/mobile.png";
import { useNavigate, useLocation } from "react-router-dom";
import API_BASE_URL from "../utils/config";
import Header from "../component/Header";
import Footer from "../component/Footer";
import DynamicAuthImage from "../component/DynamicAuthImage";
import { peekLoginRedirect, saveLoginRedirect } from "../utils/auth";
import { resolveImageUrl } from "../utils/avatarHelper";

const Register = ({ isBusiness = false }) => {
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const isBusinessFlow = Boolean(
    isBusiness ||
    location.pathname.toLowerCase().includes("/register/business") ||
    location.pathname.toLowerCase().includes("/business-registration")
  );

  useEffect(() => {
    if (!isBusinessFlow) return undefined;

    const prevTitle = document.title;
    document.title = "Register Your Business Online | Showcase Your Business – Connect.in";

    const createdNodes = [];
    const modifiedNodes = [];

    const setMetaTag = (attrName, attrValue, content) => {
      let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
      if (el) {
        modifiedNodes.push({ el, prevContent: el.getAttribute("content") });
        el.setAttribute("content", content);
      } else {
        el = document.createElement("meta");
        el.setAttribute(attrName, attrValue);
        el.setAttribute("content", content);
        document.head.appendChild(el);
        createdNodes.push(el);
      }
    };

    const setCanonicalLink = (href) => {
      let el = document.head.querySelector('link[rel="canonical"]');
      if (el) {
        modifiedNodes.push({ el, prevHref: el.getAttribute("href"), isLink: true });
        el.setAttribute("href", href);
      } else {
        el = document.createElement("link");
        el.setAttribute("rel", "canonical");
        el.setAttribute("href", href);
        document.head.appendChild(el);
        createdNodes.push(el);
      }
    };

    const applyBannerImageMeta = (imageUrl) => {
      setMetaTag("property", "og:image", imageUrl);
      setMetaTag("name", "twitter:image", imageUrl);
    };

    const defaultBannerUrl = "https://connect.in/logo512.png";

    setMetaTag(
      "name",
      "description",
      "Create your free business profile on Connect.in. Showcase your products and services, connect with potential customers and professionals, and grow your business online."
    );
    setMetaTag(
      "name",
      "keywords",
      "register business online, business registration, showcase your business, business listing, business profile, promote business online, find customers, business networking, service providers, freelancer registration, Connect.in"
    );
    setMetaTag("name", "robots", "index, follow");
    setCanonicalLink("https://connect.in/business-registration");

    setMetaTag("property", "og:type", "website");
    setMetaTag("property", "og:title", "Showcase Your Business on Connect.in");
    setMetaTag(
      "property",
      "og:description",
      "Create your business profile, showcase your services and get discovered by more customers."
    );
    setMetaTag("property", "og:url", "https://connect.in/business-registration");
    setMetaTag("property", "og:site_name", "Connect.in");

    setMetaTag("name", "twitter:card", "summary_large_image");
    setMetaTag("name", "twitter:title", "Showcase Your Business on Connect.in");
    setMetaTag(
      "name",
      "twitter:description",
      "Create your business profile and connect with more customers and professionals."
    );

    applyBannerImageMeta(defaultBannerUrl);

    let cancelled = false;
    fetch(`${API_BASE_URL}/api/list/auth-banners`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        const banners = data?.success ? data?.data?.banners || [] : [];
        const bizBanner =
          banners.find((b) => b.type === "business_desktop") ||
          banners.find((b) => b.type === "business_mobile");
        if (bizBanner?.imageUrl) {
          const resolved = resolveImageUrl(bizBanner.imageUrl);
          if (resolved) {
            applyBannerImageMeta(resolved);
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      document.title = prevTitle;
      createdNodes.forEach((node) => {
        if (node.parentNode) node.parentNode.removeChild(node);
      });
      modifiedNodes.forEach(({ el, prevContent, prevHref, isLink }) => {
        if (isLink) {
          if (prevHref === null) el.removeAttribute("href");
          else el.setAttribute("href", prevHref);
        } else if (prevContent === null) {
          el.removeAttribute("content");
        } else {
          el.setAttribute("content", prevContent);
        }
      });
    };
  }, [isBusinessFlow]);

  const scrollToFirstError = () => {
    setTimeout(() => {
      const errorElement = document.querySelector(
        ".input-error, .field-error-message, .message-error, .error-message, .error"
      );
      if (errorElement) {
        errorElement.scrollIntoView({ behavior: "smooth", block: "center" });
        const input =
          errorElement.tagName === "INPUT" ||
          errorElement.tagName === "SELECT" ||
          errorElement.tagName === "TEXTAREA"
            ? errorElement
            : errorElement.querySelector("input, select, textarea");
        if (input && typeof input.focus === "function") {
          input.focus({ preventScroll: true });
        }
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }, 100);
  };

  // Fixed country code for India
  const FIXED_COUNTRY_CODE = "+91";

  // Validation schema using Yup
  const validationSchema = Yup.object().shape({
    phoneNumber: Yup.string()
      .required("Mobile number is required")
      .test("phone-format", "Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9", function (value) {
        if (!value) return false;

        // Remove all non-digit characters
        const digits = value.replace(/\D/g, "");

        // India-specific validation: should be exactly 10 digits and start with 6, 7, 8, or 9
        if (digits.length !== 10) return false;
        return /^[6-9]\d{9}$/.test(digits);
      }),
  });

  // Format phone number (only digits)
  const formatPhoneNumber = (value) => {
    // Remove all non-digit characters
    const digits = value.replace(/\D/g, "");
    return digits;
  };

  const formik = useFormik({
    initialValues: {
      phoneNumber: "",
    },
    validationSchema: validationSchema,
    onSubmit: async (values, { setSubmitting, setFieldError }) => {
      setApiError("");
      setSuccess("");
      setLoading(true);
      setSubmitting(true);

      try {
        // Combine fixed country code and phone number
        const fullPhoneNumber = `${FIXED_COUNTRY_CODE}${values.phoneNumber}`;

        // Validate that we have phone number
        if (!values.phoneNumber) {
          throw new Error("Please enter phone number");
        }

        console.log("Sending OTP to:", fullPhoneNumber); // Debug log

        const response = await fetch(`${API_BASE_URL}/api/auth/send-otp`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            phoneNumber: fullPhoneNumber,
          }),
        });

        // Check if response is ok before parsing JSON
        if (!response.ok) {
          let errorMessage = "Failed to send OTP. Please try again.";
          try {
            const errorData = await response.json();
            errorMessage = errorData.message || errorMessage;
          } catch (parseError) {
            // If JSON parsing fails, use status text
            errorMessage = response.statusText || errorMessage;
          }
          throw new Error(errorMessage);
        }

        const data = await response.json();

        // Success
        setSuccess("OTP sent successfully! Please check your phone.");

        // Store full phone number in localStorage (fullPhoneNumber already declared above)
        localStorage.setItem("phoneNumber", fullPhoneNumber);
        if (isBusinessFlow) {
          localStorage.setItem("registrationType", "business");
        } else {
          localStorage.removeItem("registrationType");
        }

        // Redirect after a short delay to show success message
        const returnUrl = peekLoginRedirect(location.state?.from, location.search);
        if (returnUrl) {
          saveLoginRedirect(returnUrl);
        }
        setTimeout(() => {
          navigate("/otp-verification", {
            state: {
              phoneNumber: fullPhoneNumber,
              from: returnUrl,
              registrationType: isBusinessFlow ? "business" : "individual",
            }
          });
        }, 1500);

      } catch (err) {
        // Handle network errors (Failed to fetch)
        if (err.message === "Failed to fetch" || err.name === "TypeError") {
          setApiError(`Unable to connect to server. Please check if the server is running on ${API_BASE_URL}`);
          setFieldError("phoneNumber", "Server connection failed. Please try again later.");
        } else {
          setApiError(err.message || "Something went wrong. Please try again.");
          setFieldError("phoneNumber", err.message || "Failed to send OTP");
        }
      } finally {
        setLoading(false);
        setSubmitting(false);
        scrollToFirstError();
      }
    },
  });

  useEffect(() => {
    if (apiError || (formik.submitCount > 0 && !formik.isValid)) {
      scrollToFirstError();
    }
  }, [apiError, formik.submitCount, formik.isValid]);

  return (
    <div className="auth-page-wrapper">
      <Header></Header>
      <div className="login-page">
        <DynamicAuthImage variant={isBusinessFlow ? "business" : "default"} />
        <div className="login-container">
          {/* <div className="login-header">
            <img src={logo} alt="Connect Logo"></img>
          </div> */}

          <div className="login-content">
            <h1 className="login-title">{isBusinessFlow ? "Register Your Business" : "Register / Login"}</h1>
            <p className="login-subtitle">
              {isBusinessFlow
                ? "Create your business profile on Connect.in and connect with customers & professionals."
                : "Join India's fastest growing professional and social network."}
            </p>
            <form className="login-form" onSubmit={formik.handleSubmit}>
              <div className="form-group">
                <div className="input-wrapper">
                  <div className="input-icon">
                    <img src={mobileIcon} alt="Mobile"></img>
                  </div>
                  <div className="input-content">
                    <label className="input-label">
                      Mobile Number
                    </label>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      <div
                        style={{
                          padding: "12px 16px",
                          fontSize: "14px",
                          fontWeight: "500",
                          color: "#081332",
                          backgroundColor: "#f5f5f5",
                          // border: "1px solid #DDE2EE",
                          // borderRadius: "8px",
                          flexShrink: 0,
                          display: "flex",
                          alignItems: "center",
                          gap: "4px"
                        }}
                      >
                        🇮🇳 {FIXED_COUNTRY_CODE}
                      </div>
                      <input
                        type="text"
                        name="phoneNumber"
                        className={`form-input ${formik.touched.phoneNumber && formik.errors.phoneNumber ? "input-error" : ""}`}
                        value={formik.values.phoneNumber}
                        onChange={(e) => {
                          const formatted = formatPhoneNumber(e.target.value);
                          formik.setFieldValue("phoneNumber", formatted);
                          setApiError("");
                          setSuccess("");
                        }}
                        onBlur={formik.handleBlur}
                        maxLength={10}
                        disabled={loading || formik.isSubmitting}
                        placeholder="Mobile Number"
                        style={{ flex: 1 }}
                      />
                    </div>
                    {formik.touched.phoneNumber && formik.errors.phoneNumber && (
                      <div className="field-error-message">
                        {formik.errors.phoneNumber}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* API Error Message */}
              {apiError && (
                <div className="message-error">
                  {apiError}
                </div>
              )}

              {/* Success Message */}
              {success && (
                <div className="message-success">
                  {success}
                </div>
              )}

              <button
                type="submit"
                className="login-button"
                disabled={loading || formik.isSubmitting}
              >
                {loading || formik.isSubmitting ? (
                  <>
                    <span className="spinner"></span>
                    Sending OTP...
                  </>
                ) : (
                  "Submit"
                )}
              </button>
            </form>

            {/* <div className="register-link-container">
            <span className="register-link-text">Already have an account? </span>
            <button
              type="button"
              className="register-link-button"
              onClick={() => navigate("/")}
            >
              Login with email
            </button>
          </div> */}
          </div>
        </div>
      </div>
      <Footer></Footer>
    </div>

  );
};

export default Register;
