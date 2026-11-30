"use client";

import React, { useState } from "react";
import Link from "next/link";
import "./page.css";

interface NavItem {
  label: string;
  href: string;
  external?: boolean;
}

const MENU_ITEMS: NavItem[] = [
  { label: "Play Bloxd.io", href: "https://bloxd.io", external: true },
  { label: "Bloxd.io API's", href: "/api" },
  { label: "Commands", href: "/commands" },
  { label: "AI chatbot", href: "/chatbot" },
  { label: "CHAT", href: "/chat" },
  { label: "WorkShop", href: "/workshop" },
  { label: "World Code", href: "/code" },
  { label: "Picture maker", href: "/picture-maker" },
  { label: "Privacy and Policy", href: "/policy" },
  { label: "Blog / Announcements", href: "/blog" },
];

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(true);

  return (
    <div className="bwc-wrapper">
      {/* Top Navigation Bar */}
      <header className="bwc-header">
        <div
          className="bwc-menu-container"
          onMouseEnter={() => setMenuOpen(true)}
          onMouseLeave={() => setMenuOpen(false)}
        >
          <button
            type="button"
            className="bwc-menu-btn"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
          >
            MENU <span className={`bwc-arrow ${menuOpen ? "open" : ""}`}>▼</span>
          </button>

          {menuOpen && (
            <nav className="bwc-dropdown" aria-label="Main Navigation">
              {MENU_ITEMS.map((item) =>
                item.external ? (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bwc-dropdown-link"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="bwc-dropdown-link"
                  >
                    {item.label}
                  </Link>
                )
              )}
            </nav>
          )}
        </div>

        <button
          type="button"
          className="bwc-updates-trigger"
          onClick={() => setShowAnnouncement(true)}
        >
          What&apos;s New in 4.0V ✨
        </button>
      </header>

      {/* What's New Modal */}
      {showAnnouncement && (
        <div
          className="bwc-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="whats-new-title"
        >
          <div className="bwc-modal">
            <button
              type="button"
              className="bwc-modal-close"
              onClick={() => setShowAnnouncement(false)}
              aria-label="Close announcement"
            >
              ✕
            </button>

            <h2 id="whats-new-title" className="bwc-modal-heading">
              Welcome to BWC 4.0V ✨
            </h2>

            <span className="bwc-badge">VERSION 4.0V LIVE</span>

            <ul className="bwc-update-list">
              <li>
                <strong>■ Rebuilt in React + TSX:</strong> Faster navigation and
                smoother tools across all of BloxdWorldCode!
              </li>
              <li>
                <strong>■ Official Blog:</strong> BWC now has an announcements
                page!
              </li>
              <li>
                <strong>■ New Themed Logo:</strong> Fanmade logos accepted +
                BWC&apos;s Logo was changed to match BWC&apos;s theme!
              </li>
              <li>
                <strong>■ Picture maker:</strong> Make pictures for Bloxd fast
                and easy!
              </li>
            </ul>

            <div className="bwc-partner-box">
              <h3>Official Partner Spotlight!</h3>
              <p>
                We are officially teaming up with <strong>CinderHex_YT</strong>!
                Check out their incredible sandbox gaming content and support
                them!
              </p>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noopener noreferrer"
                className="bwc-partner-btn"
              >
                Visit Their Channel now!
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Main Hero Section */}
      <main className="bwc-main">
        <div className="bwc-hero-card">
          <div className="bwc-logo-box" aria-hidden="true">
            <span className="bwc-logo-block">BWC</span>
          </div>

          <h1 className="bwc-title">BloxdWorldCode 4.0V</h1>

          <Link href="/main" className="bwc-enter-btn">
            ENTER
          </Link>

          <p className="bwc-subtitle">
            See lots of World code and Commands for bloxd.io by clicking ENTER.
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="bwc-footer">
        <p>💬 Shahadah Studios Elite -DO NOT USE THE WEB TITLE WITHOUT LICENSE-</p>
      </footer>
    </div>
  );
}
