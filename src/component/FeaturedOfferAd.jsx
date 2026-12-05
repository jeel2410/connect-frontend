import React, { useEffect, useState } from "react";
import API_BASE_URL from "../utils/config";
import { getCookie } from "../utils/auth";
import { resolveImageUrl } from "../utils/avatarHelper";

/**
 * Reusable Featured Offer placement component.
 * - variant="banner": Horizontal banner for Ask-Share feed & question detail (image1.png / image2.png)
 * - variant="card": Vertical side card for Profile view (image3.png)
 */
const FeaturedOfferAd = ({ variant = "banner", offer: offerProp = undefined }) => {
  const [fetchedOffer, setFetchedOffer] = useState(null);

  useEffect(() => {
    if (offerProp !== undefined) return;

    let isMounted = true;
    const fetchFeaturedOffer = async () => {
      try {
        const token = getCookie("authToken");
        const headers = { "Content-Type": "application/json" };
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }

        const response = await fetch(`${API_BASE_URL}/api/list/featured-offer`, {
          method: "GET",
          headers,
        });

        if (response.ok) {
          const result = await response.json();
          if (isMounted && result.success && result.data?.offer) {
            setFetchedOffer(result.data.offer);
          }
        }
      } catch (err) {
        console.error("Error fetching featured offer:", err);
      }
    };

    fetchFeaturedOffer();
    return () => {
      isMounted = false;
    };
  }, [offerProp]);

  const offer = offerProp !== undefined ? offerProp : fetchedOffer;
  if (!offer) return null;

  const rawImage = offer.ad_image || offer.offer_image || offer.logo_image;
  const imageUrl = rawImage ? resolveImageUrl(rawImage) : null;
  const targetUrl = offer.url || "#";

  const trackClick = () => {
    try {
      const token = getCookie("authToken");
      const headers = { "Content-Type": "application/json" };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      fetch(`${API_BASE_URL}/api/list/cards/${offer._id}/click`, {
        method: "POST",
        headers,
        body: JSON.stringify({ source: "ad" }),
      }).catch(() => {});
    } catch (err) {
      console.error("Error tracking featured offer click:", err);
    }
  };

  const handleContainerClick = (e) => {
    if (e.target.closest("a")) return;
    trackClick();
    if (targetUrl && targetUrl !== "#") {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    }
  };

  if (variant === "card") {
    return (
      <div
        className="featured-offer-card"
        onClick={handleContainerClick}
        role="region"
        aria-label="Featured Offer"
      >
        <div className="featured-offer-card-body">
          <span className="featured-offer-pill">FEATURED OFFER</span>
          <h4 className="featured-offer-card-title">{offer.name}</h4>
          {offer.description && (
            <p className="featured-offer-card-desc">{offer.description}</p>
          )}
          <a
            href={targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="featured-offer-link"
            onClick={(e) => {
              e.stopPropagation();
              trackClick();
            }}
          >
            Check Now →
          </a>
        </div>
        {imageUrl && (
          <div className="featured-offer-card-image-wrap">
            <img
              src={imageUrl}
              alt={offer.name}
              className="featured-offer-card-image"
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="featured-offer-banner"
      onClick={handleContainerClick}
      role="region"
      aria-label="Featured Offer"
    >
      <div className="featured-offer-banner-content">
        <span className="featured-offer-pill">FEATURED OFFER</span>
        <span className="featured-offer-banner-divider" aria-hidden="true" />
        <div className="featured-offer-banner-text">
          <h4 className="featured-offer-banner-title">{offer.name}</h4>
          <p className="featured-offer-banner-desc">
            {offer.description && <span>{offer.description} </span>}
            <a
              href={targetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="featured-offer-link"
              onClick={(e) => {
                e.stopPropagation();
                trackClick();
              }}
            >
              Check Now
            </a>
          </p>
        </div>
      </div>
      {imageUrl && (
        <div className="featured-offer-banner-image-wrap">
          <img
            src={imageUrl}
            alt={offer.name}
            className="featured-offer-banner-image"
          />
        </div>
      )}
    </div>
  );
};

export default FeaturedOfferAd;
