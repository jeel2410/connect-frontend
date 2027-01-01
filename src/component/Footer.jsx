import React from 'react';
import { Home, Mail, Linkedin, Twitter } from 'lucide-react';
import "../styles/style.css"
import logo from "../../src/assets/image/connect_black_logo.png"
import facebookIcon from "../../src/assets/image/social/facebook.png"
import twitterIcon from "../../src/assets/image/social/twitter.png"
import instagramIcon from "../../src/assets/image/social/instagram.png"
import linkedIcon from "../../src/assets/image/social/linkedin.png"

const Footer = () => {
  return (
    <footer className="footer-container">
      <div className="footer-content new-footer-layout">
        {/* <div className="footer-logo">
          <img src={logo}></img>
        </div> */}
        {/* <nav className="footer-nav center-nav">
      {isLoggedIn ? (
        <>
          <a href="/" className="footer-link">Home</a>
          <a href="/offer" className="footer-link">Offers</a>
        </>
      ) : (
        <>
          <a href="/features" className="footer-link">Features</a>
          <a href="/resources" className="footer-link">Resources</a>
          <a href="/download-app" className="footer-link">Download App</a>
        </>
      )}
    </nav> */}
        <div className="footer-bottom-row">
          <div className="left-section">
            <p className="copyright">
              copyright © 2027 <span className="highlight">Connect.in</span> All Rights Reserved
            </p>
          </div>
          <div className="legal-links">
            <a href="/register/business" className="legal-link">Register Your Business</a>
            <span className="separator">•</span>
            <a href="/directory" className="legal-link">Directory</a>
            <span className="separator">•</span>
            <a href="/privacy-policy" className="legal-link">Privacy</a>
            <span className="separator">•</span>
            <a href="/terms-of-use" className="legal-link">Terms</a>
            <span className="separator">•</span>
            <a href="/cookie-policy" className="legal-link">Cookies</a>
            <span className="separator">•</span>
            <a href="/inquiry" className="legal-link">Enquiry</a>
          </div>
        </div>

      </div>
    </footer>

  );
};

export default Footer;