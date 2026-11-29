import { useState } from "react";
import { motion } from "motion/react";
import { ArrowUp, Check, Download, Mail, Smartphone } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import type { LegalSection } from "./LegalPage";

interface FooterProps {
  onOpenBrowser: () => void;
  onOpenLegal: (section: LegalSection) => void;
  onDownloadApk: () => void;
}

const RELEASE_NOTES = [
  {
    version: "v4.2.0 Smart Tools",
    date: "November 2026",
    items: [
      "Dual-theme Light & Dark glassmorphic workspace with localStorage sync",
      "High-speed 4K Media Studio with lossless audio extraction & muxing",
      "Integrated fullscreen multi-tab AI Browser with Google Search Grounding",
    ],
  },
  {
    version: "v4.1.0 Coastal Sync",
    date: "September 2026",
    items: [
      "Client-side Canvas image compression and offline QR Studio",
      "Instant JSON-to-CSV data conversion and currency swapper",
    ],
  },
];

export function Footer({ onOpenBrowser, onOpenLegal, onDownloadApk }: FooterProps) {
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  const [showChangelog, setShowChangelog] = useState(false);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const platforms = [
    {
      id: "apk",
      title: "Android APK",
      detail: "v1.0.2 Release · Direct Download",
      icon: Smartphone,
    },
    {
      id: "play",
      title: "Google Play",
      detail: "Coming Soon · Android 11+",
      icon: Download,
    },
  ];

  return (
    <footer
      id="releases"
      className="relative z-10 border-t border-[var(--border-subtle)] glass-surface pt-16 pb-24 md:pb-12 transition-colors duration-200"
    >
      <div className="mx-auto max-w-[1200px] px-6">
        {/* GTA-Styled Vice City Release Banner */}
        <motion.div
          initial={{ opacity: 0, y: 26, scale: 0.985 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
          className="vice-gradient-border liquid-glass rounded-3xl border p-6 sm:p-10"
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl space-y-2">
              <button
                type="button"
                onClick={() => setShowChangelog((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[#FF2A85]/50 cursor-pointer"
              >
                <span className="vice-gradient-text font-bold">v4.2.0 Release</span>
                <span aria-hidden="true">·</span>
                <span>{showChangelog ? "Hide Changelog" : "View Changelog"}</span>
              </button>

              <h2 className="font-display-vice text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl">
                Take Smart Tools everywhere
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Follow the upcoming native Android APK package and official Google Play
                Store release right here.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:w-auto">
              {platforms.map((plat) => {
                const Icon = plat.icon;
                const active = selectedPlatform === plat.id;
                return (
                  <button
                    key={plat.id}
                    type="button"
                    onClick={() => {
                      if (plat.id === "apk") {
                        onDownloadApk();
                      } else {
                        setSelectedPlatform(plat.id);
                      }
                    }}
                    className={`liquid-glass-subtle flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-150 cursor-pointer ${
                      active
                        ? "border-[#FF2A85] shadow-sm"
                        : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <Icon className="h-5 w-5 text-[#DB2777] dark:text-[#F472B6]" />
                      {active && <Check className="h-4 w-4 text-emerald-500" />}
                    </div>
                    <div className="mt-4">
                      <p className="text-sm font-bold text-[var(--text-primary)]">
                        {plat.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                        {plat.detail}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedPlatform && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4 text-xs text-[var(--text-secondary)]">
              <span>
                {selectedPlatform === "apk" &&
                  "Smart Tools Android APK is coming soon. Sideloading packages will be published here at launch."}
                {selectedPlatform === "play" &&
                  "Smart Tools on Google Play is coming soon. Official Android release is currently in preparation."}
              </span>
              <button
                type="button"
                onClick={() => setSelectedPlatform(null)}
                className="font-semibold text-[#DB2777] dark:text-[#F472B6] hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {showChangelog && (
            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[var(--border-subtle)] pt-6 md:grid-cols-2">
              {RELEASE_NOTES.map((rel) => (
                <div
                  key={rel.version}
                  className="liquid-glass-subtle rounded-2xl border p-5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[var(--text-primary)]">
                      {rel.version}
                    </span>
                    <span className="text-[var(--text-muted)]">{rel.date}</span>
                  </div>
                  <ul className="mt-3 space-y-1.5 text-xs text-[var(--text-secondary)]">
                    {rel.items.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0284C7] dark:bg-[#38BDF8]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Bottom Legal, Theme Toggle & Scroll-to-Top Row */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-8 text-xs text-[var(--text-muted)] sm:flex-row">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-display-vice text-base font-bold text-[var(--text-primary)]">
              Smart Tools
            </span>
            <span aria-hidden="true">·</span>
            <span>© 2026 incgo</span>
            <span aria-hidden="true">·</span>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onOpenLegal("privacy");
              }}
              className="font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onOpenLegal("terms");
              }}
              className="font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
            >
              Terms of Use
            </a>
            <button
              type="button"
              onClick={() => {
                const addr = ["vibodachamiduyt", "gmail.com"].join("@");
                window.location.href = `mailto:${addr}`;
              }}
              aria-label="Contact developer via Gmail"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer whitespace-nowrap"
            >
              <Mail className="h-3.5 w-3.5 text-[#EA4335]" />
              <span>Gmail</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <ThemeToggle />
            <a href="#tools" className="hover:text-[var(--text-primary)]">
              Utilities
            </a>
            <a href="#downloader" className="hover:text-[var(--text-primary)]">
              Media Studio
            </a>
            <button
              type="button"
              onClick={onOpenBrowser}
              className="hover:text-[var(--text-primary)] cursor-pointer"
            >
              AI Browser
            </button>
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Scroll back to top"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1.5 font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              Top
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
