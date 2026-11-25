import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import {
  CameraApertureIcon,
  FilesStorageIcon,
  LegalScaleIcon,
  MicrophoneWaveIcon,
  PrivacyShieldIcon,
  SensorsGyroIcon,
} from "./LegalAnimatedIcons";

/**
 * ============================================================================
 * GOOGLE PLAY STORE LEGAL CONFIGURATION
 * ============================================================================
 */
export const LEGAL_PLACEHOLDERS = {
  appName: "Smart Tools",
  developerName: "incgo",
  effectiveDate: "November 25, 2026",
  governingLaw: "Sri Lanka",
};

export type LegalSection = "privacy" | "terms";

interface LegalPageProps {
  initialSection?: LegalSection;
  onBackToApp: () => void;
  onNavigateSection?: (section: LegalSection) => void;
}

export function LegalPage({
  initialSection = "privacy",
  onBackToApp,
  onNavigateSection,
}: LegalPageProps) {
  const [activeTab, setActiveTab] = useState<LegalSection>(initialSection);
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [config, setConfig] = useState(LEGAL_PLACEHOLDERS);

  // Sync active tab and smooth scroll when initialSection changes
  useEffect(() => {
    setActiveTab(initialSection);
    const targetId = initialSection === "terms" ? "terms-of-service" : "privacy-policy";
    const timer = window.setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [initialSection]);

  // Lightweight scroll-spy to highlight active section in sticky navigation
  useEffect(() => {
    const privacyEl = document.getElementById("privacy-policy");
    const termsEl = document.getElementById("terms-of-service");
    if (!privacyEl || !termsEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (entry.target.id === "terms-of-service") {
              setActiveTab("terms");
            } else if (entry.target.id === "privacy-policy") {
              setActiveTab("privacy");
            }
          }
        }
      },
      { rootMargin: "-35% 0px -50% 0px", threshold: 0.05 }
    );

    observer.observe(privacyEl);
    observer.observe(termsEl);
    return () => observer.disconnect();
  }, []);

  const jumpToSection = (section: LegalSection) => {
    setActiveTab(section);
    onNavigateSection?.(section);
    const targetId = section === "terms" ? "terms-of-service" : "privacy-policy";
    document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
  };

  const permissions = [
    {
      id: "microphone",
      title: "Microphone",
      subtitle: "Audio Input & Recording",
      icon: MicrophoneWaveIcon,
      purpose:
        "Used exclusively when you activate audio recording, voice input, or media capture features inside the app.",
      handling:
        "Audio streams are processed locally on your device in real time and are never recorded passively in the background.",
    },
    {
      id: "camera",
      title: "Camera",
      subtitle: "Photos, Video & Scanning",
      icon: CameraApertureIcon,
      purpose:
        "Required only when you capture photos, record video clips, or scan QR codes and barcodes using in-app tools.",
      handling:
        "Visual frames remain under your direct control; nothing is captured or uploaded without your explicit action.",
    },
    {
      id: "storage",
      title: "Files & Media Storage",
      subtitle: "Reading, Saving & Exporting",
      icon: FilesStorageIcon,
      purpose:
        "Allows you to select documents, images, audio, or video files for conversion, compression, and local export.",
      handling:
        "Access is scoped strictly to files and folders you pick via Android system file pickers and saved outputs.",
    },
    {
      id: "sensors",
      title: "Device Sensors",
      subtitle: "Motion, Gyro & Orientation",
      icon: SensorsGyroIcon,
      purpose:
        "Enables accelerometer, gyroscope, proximity, and orientation readings for measurement utilities and motion UI.",
      handling:
        "Sensor telemetry is evaluated instantaneously in volatile device memory and is never logged or transmitted.",
    },
  ];

  return (
    <div className="relative z-10 min-h-screen text-[var(--text-primary)]">
      {/* Apple-Inspired Sticky Frosted Glass Legal Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] glass-surface">
        <div className="mx-auto flex max-w-[1040px] flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToApp}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-2xs transition-colors hover:bg-[var(--bg-surface-muted)] cursor-pointer shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                {config.appName}
              </p>
              <p className="truncate text-[11px] font-medium text-[var(--text-muted)]">
                Effective Date: {config.effectiveDate}
              </p>
            </div>
          </div>

          {/* Smooth Segmented Legal Switcher */}
          <nav
            aria-label="Legal document navigation"
            className="inline-flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-1"
          >
            <button
              type="button"
              onClick={() => jumpToSection("privacy")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "privacy"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => jumpToSection("terms")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "terms"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Terms of Service
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowCustomizer((prev) => !prev)}
              aria-expanded={showCustomizer}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Customize</span>
            </button>
            <ThemeToggle />
          </div>
        </div>

        {/* Optional Customizer Drawer */}
        {showCustomizer && (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-5 py-4 sm:px-6">
            <div className="mx-auto max-w-[1040px] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  App &amp; Developer Legal Details
                </p>
                <button
                  type="button"
                  onClick={() => setConfig(LEGAL_PLACEHOLDERS)}
                  className="text-xs font-medium text-[#0284C7] dark:text-[#38BDF8] hover:underline cursor-pointer"
                >
                  Reset to Default
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  value={config.appName}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, appName: e.target.value }))
                  }
                  aria-label="App Name"
                  placeholder="Smart Tools"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[#0284C7] focus:outline-none"
                />
                <input
                  type="text"
                  value={config.developerName}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, developerName: e.target.value }))
                  }
                  aria-label="Developer or Company Name"
                  placeholder="incgo"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[#0284C7] focus:outline-none"
                />
                <input
                  type="text"
                  value={config.effectiveDate}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, effectiveDate: e.target.value }))
                  }
                  aria-label="Effective Date"
                  placeholder="November 25, 2026"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[#0284C7] focus:outline-none"
                />
                <input
                  type="text"
                  value={config.governingLaw}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, governingLaw: e.target.value }))
                  }
                  aria-label="Governing Country"
                  placeholder="Sri Lanka"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[#0284C7] focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Centered Legal Document Column */}
      <main className="mx-auto max-w-[1040px] space-y-16 px-5 py-12 sm:px-6 sm:py-16">
        {/* Hero Legal Header */}
        <section className="mx-auto max-w-2xl text-center space-y-4">
          <div className="mx-auto inline-flex justify-center">
            <PrivacyShieldIcon className="h-16 w-16" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#38BDF8]">
            Legal &amp; Google Play Compliance
          </p>
          <h1 className="font-display-vice text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl text-balance">
            Privacy &amp; Terms for {config.appName}
          </h1>
          <p className="text-base leading-relaxed text-[var(--text-secondary)]">
            Clear, transparent commitments on Android device permissions, local-first data
            protection, and terms governing your use of {config.appName}.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-xs font-medium text-[var(--text-muted)]">
            <span>Developer: {config.developerName}</span>
            <span aria-hidden="true">·</span>
            <span>Effective Date: {config.effectiveDate}</span>
            <span aria-hidden="true">·</span>
            <span>Country: {config.governingLaw}</span>
          </div>
        </section>

        {/* ================================================================
            SECTION 1: PRIVACY POLICY (GOOGLE PLAY STORE COMPLIANT)
           ================================================================ */}
        <section
          id="privacy-policy"
          className="scroll-mt-24 space-y-8 rounded-[28px] border border-[var(--border-subtle)] glass-surface p-6 shadow-[var(--shadow-card)] sm:p-10"
        >
          <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-center">
            <PrivacyShieldIcon className="h-14 w-14 shrink-0" />
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0284C7] dark:text-[#38BDF8]">
                Section 01 · Privacy Policy
              </p>
              <h2 className="font-display-vice text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                Privacy Policy
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Published by {config.developerName} · Last Updated: {config.effectiveDate}
              </p>
            </div>
          </div>

          {/* Core Privacy Commitments Strip */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <p className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Zero Data Selling
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {config.developerName} never sells, rents, or trades your personal
                information, media, or sensor readings to advertisers or data brokers.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <p className="flex items-center gap-2 text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                Local-First &amp; Encrypted
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                Media tools run locally on your Android device whenever possible. Any
                optional web or cloud requests use TLS-encrypted HTTPS transport.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <p className="flex items-center gap-2 text-xs font-semibold text-[#7C3AED] dark:text-[#C084FC]">
                <SlidersHorizontal className="h-4 w-4 shrink-0" />
                Revocable Anytime
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                Every runtime permission is optional and user-initiated. Revoke access
                anytime in Android System Settings → Apps → {config.appName}.
              </p>
            </div>
          </div>

          {/* Android Permissions Bento Grid */}
          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="font-display-vice text-2xl font-bold text-[var(--text-primary)]">
                Android App Permissions Explained
              </h3>
              <p className="text-sm text-[var(--text-secondary)]">
                {config.appName} requests explicit runtime permissions only when you launch
                the specific utility that relies on them:
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {permissions.map((perm) => {
                const Icon = perm.icon;
                return (
                  <article
                    key={perm.id}
                    className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xs transition-shadow hover:shadow-md"
                  >
                    <div className="space-y-4">
                      <Icon className="h-12 w-12" />
                      <div>
                        <h4 className="text-base font-bold tracking-tight text-[var(--text-primary)]">
                          {perm.title}
                        </h4>
                        <p className="text-xs font-medium text-[var(--text-muted)]">
                          {perm.subtitle}
                        </p>
                      </div>
                      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                        {perm.purpose}
                      </p>
                    </div>
                    <p className="mt-4 border-t border-[var(--border-subtle)] pt-3 text-xs leading-relaxed text-[var(--text-muted)]">
                      {perm.handling}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Standard Google Play Privacy Sections */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-2">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                1. Data Collection &amp; Usage
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {config.appName} collects only the minimum operational information required
                to deliver app features you actively invoke (such as search queries you
                submit or user-selected files processed locally). We do not harvest
                contacts, background location, or hidden device identifiers.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-2">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                2. Third-Party Services
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                When distributed through Google Play, standard platform services such as
                Google Play Services or anonymized crash diagnostics may process basic
                app integrity and installation metrics according to Google&apos;s Privacy
                Policy. Optional web search or cloud extraction requests transmit only the
                URL or query you enter.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-2">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                3. Data Security &amp; Retention
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                We apply industry-standard encryption in transit (HTTPS/TLS) and strict
                scoped storage isolation on Android. Temporary server-side buffers used for
                media processing or web lookups are automatically purged immediately after
                delivery or short expiration windows.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-2">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                4. Children&apos;s Privacy
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {config.appName} is not directed to children under the age of 13 (or the
                applicable digital consent age in your jurisdiction). {config.developerName}{" "}
                does not knowingly collect personal data from children. If you believe a
                child has provided personal data, contact us for prompt deletion.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-2">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                5. Changes to This Policy
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                We may update this Privacy Policy periodically to reflect new utilities,
                Android platform updates, or legal requirements. Any revisions take effect
                upon posting with an updated Effective Date at the top of this page.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-2">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                6. Developer &amp; Jurisdiction
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {config.appName} is developed and maintained by {config.developerName} in{" "}
                {config.governingLaw}. Privacy questions or support inquiries may be
                submitted via the official Google Play Store listing or in-app support
                channels provided by {config.developerName}.
              </p>
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION 2: TERMS OF SERVICE (STRICT LIMITATION OF LIABILITY)
           ================================================================ */}
        <section
          id="terms-of-service"
          className="scroll-mt-24 space-y-8 rounded-[28px] border border-[var(--border-subtle)] glass-surface p-6 shadow-[var(--shadow-card)] sm:p-10"
        >
          <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-center">
            <LegalScaleIcon className="h-14 w-14 shrink-0" />
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7C3AED] dark:text-[#C084FC]">
                Section 02 · Terms of Service (ToS)
              </p>
              <h2 className="font-display-vice text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                Terms of Service &amp; Limitation of Liability
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Agreement between you and {config.developerName} · Effective{" "}
                {config.effectiveDate}
              </p>
            </div>
          </div>

          {/* Highlighted Core Legal Protection Clauses */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <article className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
              <p className="font-mono text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                CLAUSE 01
              </p>
              <h3 className="font-display-vice text-xl font-bold text-[var(--text-primary)]">
                &ldquo;As-Is&rdquo; &amp; &ldquo;As-Available&rdquo; Basis
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {config.appName} is provided strictly on an &ldquo;AS IS&rdquo; and
                &ldquo;AS AVAILABLE&rdquo; basis without warranties of any kind, whether
                express, implied, or statutory, including without limitation implied
                warranties of merchantability, fitness for a particular purpose, accuracy,
                uninterrupted availability, or non-infringement.
              </p>
            </article>

            <article className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
              <p className="font-mono text-xs font-semibold text-[#DB2777] dark:text-[#F472B6]">
                CLAUSE 02
              </p>
              <h3 className="font-display-vice text-xl font-bold text-[var(--text-primary)]">
                Zero Developer Liability
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                To the maximum extent permitted by applicable law,{" "}
                {config.developerName} assumes zero responsibility or liability for any
                direct, indirect, incidental, consequential, special, or punitive damages,
                including data loss, file corruption, device malfunctions, lost profits, or
                outcomes resulting from using or the inability to use {config.appName}.
              </p>
            </article>

            <article className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
              <p className="font-mono text-xs font-semibold text-[#7C3AED] dark:text-[#C084FC]">
                CLAUSE 03
              </p>
              <h3 className="font-display-vice text-xl font-bold text-[var(--text-primary)]">
                100% User Responsibility
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                You are 100% solely responsible for how you use {config.appName}, for all
                content, recordings, downloads, conversions, or files you create, access,
                or process with it, and for ensuring your usage complies with all applicable
                local, national, and international laws, copyright rules, and third-party
                terms.
              </p>
            </article>
          </div>

          {/* Additional Standard ToS Provisions */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-2">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Intellectual Property
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                All software architecture, UI designs, graphics, trademarks, and brand
                elements in {config.appName} remain the exclusive property of{" "}
                {config.developerName} or its licensors. You retain full ownership of any
                original files or content you process using the app.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-2">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Termination of Access
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {config.developerName} reserves the right to suspend, modify, or
                discontinue access to any feature or online service of {config.appName} at
                any time without prior notice if these Terms are violated or for
                operational maintenance.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-2">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Governing Law
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                These Terms of Service are governed by and construed in accordance with the
                laws of {config.governingLaw}, without regard to conflict-of-law
                principles. Any disputes shall be resolved exclusively in the competent
                courts of {config.governingLaw}.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-muted)]">
            <span>
              By installing or using {config.appName}, you confirm that you have read and
              accepted both the Privacy Policy and Terms of Service.
            </span>
            <button
              type="button"
              onClick={onBackToApp}
              className="font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline cursor-pointer"
            >
              Return to {config.appName}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
