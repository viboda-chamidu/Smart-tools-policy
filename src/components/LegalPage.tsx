import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Lock,
  Scale,
  ShieldCheck,
} from "lucide-react";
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
export const LEGAL_INFO = {
  appName: "Smart Tools",
  developerName: "incgo",
  effectiveDate: "November 1, 2026",
  governingLaw: "Sri Lanka",
};

const APPLE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export type LegalSection = "privacy" | "terms";

type AnchorId =
  | "legal-overview"
  | "privacy-policy"
  | "privacy-permissions"
  | "privacy-clauses"
  | "terms-of-service"
  | "tos-provisions";

interface SidebarNavItem {
  id: AnchorId;
  label: string;
  group: LegalSection | "overview";
  indent?: boolean;
}

const SIDEBAR_ITEMS: SidebarNavItem[] = [
  { id: "legal-overview", label: "Overview", group: "overview" },
  { id: "privacy-policy", label: "Privacy Policy", group: "privacy" },
  {
    id: "privacy-permissions",
    label: "App Permissions",
    group: "privacy",
    indent: true,
  },
  {
    id: "privacy-clauses",
    label: "Data & Disclosures",
    group: "privacy",
    indent: true,
  },
  { id: "terms-of-service", label: "Terms of Service", group: "terms" },
  {
    id: "tos-provisions",
    label: "Governing Provisions",
    group: "terms",
    indent: true,
  },
];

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
  const [activeAnchor, setActiveAnchor] = useState<AnchorId>(
    initialSection === "terms" ? "terms-of-service" : "privacy-policy"
  );

  // Sync active tab and smooth scroll when initialSection changes
  useEffect(() => {
    setActiveTab(initialSection);
    const targetId: AnchorId =
      initialSection === "terms" ? "terms-of-service" : "privacy-policy";
    setActiveAnchor(targetId);

    const timer = window.setTimeout(() => {
      if (initialSection === "terms") {
        document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [initialSection]);

  // High-precision scroll spy for sticky frosted-glass sidebar + top tabs
  useEffect(() => {
    const ids: AnchorId[] = [
      "legal-overview",
      "privacy-policy",
      "privacy-permissions",
      "privacy-clauses",
      "terms-of-service",
      "tos-provisions",
    ];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id as AnchorId;
            setActiveAnchor(id);
            if (id === "terms-of-service" || id === "tos-provisions") {
              setActiveTab("terms");
            } else if (
              id === "privacy-policy" ||
              id === "privacy-permissions" ||
              id === "privacy-clauses"
            ) {
              setActiveTab("privacy");
            }
          }
        }
      },
      { rootMargin: "-22% 0px -62% 0px", threshold: 0.01 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const jumpToAnchor = (anchorId: AnchorId) => {
    setActiveAnchor(anchorId);
    if (anchorId === "terms-of-service" || anchorId === "tos-provisions") {
      setActiveTab("terms");
      onNavigateSection?.("terms");
    } else if (anchorId !== "legal-overview") {
      setActiveTab("privacy");
      onNavigateSection?.("privacy");
    }
    document.getElementById(anchorId)?.scrollIntoView({ behavior: "smooth" });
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

  const privacyClauses = [
    {
      title: "1. Data Collection & Usage",
      body: `${LEGAL_INFO.appName} collects only the minimum operational information required to deliver app features you actively invoke (such as search queries you submit or user-selected files processed locally). We do not harvest contacts, background location, or hidden device identifiers.`,
    },
    {
      title: "2. Third-Party Services",
      body: "When distributed through Google Play, standard platform services such as Google Play Services or anonymized crash diagnostics may process basic app integrity and installation metrics according to Google's Privacy Policy. Optional web search or media lookup requests transmit only the URL or query you enter.",
    },
    {
      title: "3. Data Security & Retention",
      body: "We apply industry-standard encryption in transit (HTTPS/TLS) and strict scoped storage isolation on Android. Temporary server-side buffers used for media processing or web lookups are automatically purged immediately after delivery or short expiration windows.",
    },
    {
      title: "4. Children's Privacy",
      body: `${LEGAL_INFO.appName} is not directed to children under the age of 13 (or the applicable digital consent age in your jurisdiction). ${LEGAL_INFO.developerName} does not knowingly collect personal data from children. Any reported child data is promptly removed.`,
    },
    {
      title: "5. Changes to This Policy",
      body: "We may update this Privacy Policy periodically to reflect new utilities, Android platform updates, or legal requirements. Any revisions take effect upon posting with an updated Effective Date at the top of this page.",
    },
    {
      title: "6. Developer & Jurisdiction",
      body: `${LEGAL_INFO.appName} is developed and maintained by ${LEGAL_INFO.developerName} in ${LEGAL_INFO.governingLaw}. Privacy questions or support inquiries may be submitted via the official Google Play Store listing or in-app support channels provided by ${LEGAL_INFO.developerName}.`,
    },
  ];

  return (
    <div className="relative z-10 min-h-screen text-[var(--text-primary)]">
      {/* Apple-Inspired Sticky Frosted Glass Legal Top Bar */}
      <motion.header
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: APPLE_EASE }}
        className="sticky top-0 z-40 border-b border-[var(--border-subtle)] glass-surface"
      >
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToApp}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-2xs transition-all duration-150 hover:-translate-x-0.5 hover:bg-[var(--bg-surface-muted)] cursor-pointer shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-[-0.015em] text-[var(--text-primary)]">
                {LEGAL_INFO.appName} Legal Center
              </p>
              <p className="truncate text-[11px] font-medium text-[var(--text-muted)]">
                Effective {LEGAL_INFO.effectiveDate} · {LEGAL_INFO.developerName}
              </p>
            </div>
          </div>

          {/* Smooth Segmented Legal Switcher */}
          <nav
            aria-label="Legal document switcher"
            className="inline-flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-1"
          >
            <button
              type="button"
              onClick={() => jumpToAnchor("privacy-policy")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                activeTab === "privacy"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => jumpToAnchor("terms-of-service")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                activeTab === "terms"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Terms of Service
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
          </div>
        </div>
      </motion.header>

      {/* Main Content Layout: Frosted-Glass Sticky Sidebar + Reading Canvas */}
      <div className="mx-auto max-w-[1200px] px-5 py-10 sm:px-6 sm:py-14">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Desktop Sticky Frosted-Glass Sidebar Navigation */}
          <motion.aside
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.48, delay: 0.08, ease: APPLE_EASE }}
            aria-label="On this page"
            className="lg:col-span-3 lg:sticky lg:top-24 space-y-4"
          >
            <div className="rounded-[22px] border border-[var(--border-subtle)] glass-surface p-4 shadow-[var(--shadow-card)]">
              <div className="mb-3 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0284C7] dark:text-[#38BDF8]">
                    Legal Index
                  </p>
                  <p className="mt-0.5 text-sm font-bold tracking-[-0.01em] text-[var(--text-primary)]">
                    {LEGAL_INFO.appName}
                  </p>
                </div>
                <FileText className="h-4 w-4 text-[var(--text-muted)]" />
              </div>

              <nav className="flex flex-row gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
                {SIDEBAR_ITEMS.map((item) => {
                  const isActive = activeAnchor === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => jumpToAnchor(item.id)}
                      className={`group flex items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] transition-all duration-150 cursor-pointer whitespace-nowrap lg:whitespace-normal ${
                        item.indent ? "lg:pl-6 text-xs" : "font-semibold"
                      } ${
                        isActive
                          ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]/70 hover:text-[var(--text-primary)] border border-transparent"
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      <span
                        className={`hidden lg:inline-block h-1.5 w-1.5 rounded-full transition-opacity ${
                          isActive
                            ? item.group === "terms"
                              ? "bg-[#7C3AED] opacity-100"
                              : "bg-[#0284C7] dark:bg-[#38BDF8] opacity-100"
                            : "opacity-0"
                        }`}
                      />
                    </button>
                  );
                })}
              </nav>

              {/* High-Contrast Document Metadata Footer inside Sidebar */}
              <div className="mt-4 hidden lg:block space-y-1.5 border-t border-[var(--border-subtle)] pt-3.5 text-[11px] text-[var(--text-secondary)]">
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Publisher</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {LEGAL_INFO.developerName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Effective</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {LEGAL_INFO.effectiveDate}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Jurisdiction</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {LEGAL_INFO.governingLaw}
                  </span>
                </div>
              </div>
            </div>
          </motion.aside>

          {/* Right Primary Document Canvas */}
          <main className="lg:col-span-9 space-y-12">
            {/* Hero Overview Banner */}
            <section
              id="legal-overview"
              className="scroll-mt-24 rounded-[28px] border border-[var(--border-subtle)] glass-surface p-7 shadow-[var(--shadow-card)] sm:p-10"
            >
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-2xl space-y-3">
                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.42, ease: APPLE_EASE }}
                    className="text-xs font-bold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#38BDF8]"
                  >
                    Google Play Compliance · Apple-Standard Clarity
                  </motion.p>
                  <motion.h1
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.48, delay: 0.06, ease: APPLE_EASE }}
                    className="font-display-vice text-4xl font-bold tracking-[-0.025em] leading-[1.06] text-[var(--text-primary)] sm:text-5xl text-balance"
                  >
                    Privacy &amp; Terms for {LEGAL_INFO.appName}
                  </motion.h1>
                  <motion.p
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.48, delay: 0.12, ease: APPLE_EASE }}
                    className="text-[15px] leading-[1.65] text-[var(--text-secondary)]"
                  >
                    Transparent commitments on Android device permissions, local-first
                    data handling, and terms governing your use of{" "}
                    <strong className="font-semibold text-[var(--text-primary)]">
                      {LEGAL_INFO.appName}
                    </strong>{" "}
                    by{" "}
                    <strong className="font-semibold text-[var(--text-primary)]">
                      {LEGAL_INFO.developerName}
                    </strong>
                    .
                  </motion.p>
                </div>

                <motion.div
                  initial={{ opacity: 0, scale: 0.88 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.52, delay: 0.1, ease: APPLE_EASE }}
                  className="shrink-0 self-start sm:self-center"
                >
                  <PrivacyShieldIcon className="h-20 w-20" />
                </motion.div>
              </div>
            </section>

            {/* ================================================================
                SECTION 1: PRIVACY POLICY
               ================================================================ */}
            <motion.section
              id="privacy-policy"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.18, ease: APPLE_EASE }}
              className="scroll-mt-24 space-y-10 rounded-[28px] border border-[var(--border-subtle)] glass-surface p-7 shadow-[var(--shadow-card)] sm:p-10"
            >
              <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-center">
                <PrivacyShieldIcon className="h-14 w-14 shrink-0" />
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#38BDF8]">
                    Section 01 · Privacy Policy
                  </p>
                  <h2 className="font-display-vice text-3xl font-bold tracking-[-0.02em] leading-[1.12] text-[var(--text-primary)]">
                    Privacy Policy
                  </h2>
                  <p className="text-sm font-medium text-[var(--text-secondary)]">
                    Published by {LEGAL_INFO.developerName} · Effective{" "}
                    {LEGAL_INFO.effectiveDate}
                  </p>
                </div>
              </div>

              {/* Core Privacy Commitments Strip */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {[
                  {
                    title: "Zero Data Selling",
                    color: "text-emerald-600 dark:text-emerald-400",
                    icon: CheckCircle2,
                    body: `${LEGAL_INFO.developerName} never sells, rents, or trades your personal information, media, or sensor readings to advertisers or data brokers.`,
                  },
                  {
                    title: "Local-First & Encrypted",
                    color: "text-[#0284C7] dark:text-[#38BDF8]",
                    icon: ShieldCheck,
                    body: "Media tools run locally on your Android device whenever possible. Any optional web or cloud requests use TLS-encrypted HTTPS transport.",
                  },
                  {
                    title: "Revocable Anytime",
                    color: "text-[#7C3AED] dark:text-[#C084FC]",
                    icon: Lock,
                    body: `Every runtime permission is optional and user-initiated. Revoke access anytime in Android System Settings → Apps → ${LEGAL_INFO.appName}.`,
                  },
                ].map((item, idx) => {
                  const BadgeIcon = item.icon;
                  return (
                    <motion.div
                      key={item.title}
                      initial={{ opacity: 0, y: 14 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{
                        duration: 0.42,
                        delay: idx * 0.06,
                        ease: APPLE_EASE,
                      }}
                      whileHover={{ y: -3 }}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs transition-shadow hover:shadow-md"
                    >
                      <p
                        className={`flex items-center gap-2 text-xs font-bold tracking-tight ${item.color}`}
                      >
                        <BadgeIcon className="h-4 w-4 shrink-0" />
                        {item.title}
                      </p>
                      <p className="mt-2.5 text-[13px] leading-[1.6] text-[var(--text-secondary)]">
                        {item.body}
                      </p>
                    </motion.div>
                  );
                })}
              </div>

              {/* Android Permissions Bento Grid */}
              <div id="privacy-permissions" className="scroll-mt-24 space-y-5">
                <div className="space-y-1.5">
                  <h3 className="font-display-vice text-2xl font-bold tracking-[-0.018em] text-[var(--text-primary)]">
                    Android App Permissions Explained
                  </h3>
                  <p className="text-[15px] leading-[1.6] text-[var(--text-secondary)]">
                    {LEGAL_INFO.appName} requests explicit runtime permissions only when you
                    launch the specific utility that relies on them:
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {permissions.map((perm, idx) => {
                    const Icon = perm.icon;
                    return (
                      <motion.article
                        key={perm.id}
                        initial={{ opacity: 0, y: 18, scale: 0.985 }}
                        whileInView={{ opacity: 1, y: 0, scale: 1 }}
                        viewport={{ once: true, amount: 0.15 }}
                        transition={{
                          duration: 0.44,
                          delay: idx * 0.06,
                          ease: APPLE_EASE,
                        }}
                        whileHover={{ y: -4 }}
                        className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xs transition-shadow hover:shadow-md"
                      >
                        <div className="space-y-4">
                          <Icon className="h-12 w-12" />
                          <div>
                            <h4 className="text-[17px] font-bold tracking-[-0.015em] text-[var(--text-primary)]">
                              {perm.title}
                            </h4>
                            <p className="text-xs font-semibold text-[var(--text-muted)]">
                              {perm.subtitle}
                            </p>
                          </div>
                          <p className="text-[14px] leading-[1.62] text-[var(--text-secondary)]">
                            {perm.purpose}
                          </p>
                        </div>
                        <p className="mt-4 border-t border-[var(--border-subtle)] pt-3 text-xs leading-[1.55] text-[var(--text-muted)]">
                          {perm.handling}
                        </p>
                      </motion.article>
                    );
                  })}
                </div>
              </div>

              {/* Standard Google Play Privacy Sections */}
              <div id="privacy-clauses" className="scroll-mt-24 space-y-5">
                <h3 className="font-display-vice text-2xl font-bold tracking-[-0.018em] text-[var(--text-primary)]">
                  Data Handling &amp; Play Store Disclosures
                </h3>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {privacyClauses.map((clause, idx) => (
                    <motion.div
                      key={clause.title}
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{
                        duration: 0.42,
                        delay: (idx % 2) * 0.06,
                        ease: APPLE_EASE,
                      }}
                      whileHover={{ y: -2 }}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-2.5 shadow-2xs transition-shadow hover:shadow-md"
                    >
                      <h4 className="text-[16px] font-bold tracking-[-0.01em] text-[var(--text-primary)]">
                        {clause.title}
                      </h4>
                      <p className="text-[14px] leading-[1.65] text-[var(--text-secondary)]">
                        {clause.body}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.section>

            {/* ================================================================
                SECTION 2: TERMS OF SERVICE
               ================================================================ */}
            <motion.section
              id="terms-of-service"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.52, ease: APPLE_EASE }}
              className="scroll-mt-24 space-y-10 rounded-[28px] border border-[var(--border-subtle)] glass-surface p-7 shadow-[var(--shadow-card)] sm:p-10"
            >
              <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-center">
                <LegalScaleIcon className="h-14 w-14 shrink-0" />
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7C3AED] dark:text-[#C084FC]">
                    Section 02 · Terms of Service
                  </p>
                  <h2 className="font-display-vice text-3xl font-bold tracking-[-0.02em] leading-[1.12] text-[var(--text-primary)]">
                    Terms of Service &amp; Limitation of Liability
                  </h2>
                  <p className="text-sm font-medium text-[var(--text-secondary)]">
                    Agreement between you and {LEGAL_INFO.developerName} · Effective{" "}
                    {LEGAL_INFO.effectiveDate}
                  </p>
                </div>
              </div>

              {/* Highlighted Core Legal Protection Clauses */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                {[
                  {
                    tag: "CLAUSE 01",
                    tagColor: "text-[#0284C7] dark:text-[#38BDF8]",
                    title: "“As-Is” & “As-Available” Basis",
                    body: `${LEGAL_INFO.appName} is provided strictly on an “AS IS” and “AS AVAILABLE” basis without warranties of any kind, whether express, implied, or statutory, including without limitation implied warranties of merchantability, fitness for a particular purpose, accuracy, uninterrupted availability, or non-infringement.`,
                  },
                  {
                    tag: "CLAUSE 02",
                    tagColor: "text-[#DB2777] dark:text-[#F472B6]",
                    title: "Zero Developer Liability",
                    body: `To the maximum extent permitted by applicable law, ${LEGAL_INFO.developerName} assumes zero responsibility or liability for any direct, indirect, incidental, consequential, special, or punitive damages, including data loss, file corruption, device malfunctions, lost profits, or outcomes resulting from using or the inability to use ${LEGAL_INFO.appName}.`,
                  },
                  {
                    tag: "CLAUSE 03",
                    tagColor: "text-[#7C3AED] dark:text-[#C084FC]",
                    title: "100% User Responsibility",
                    body: `You are 100% solely responsible for how you use ${LEGAL_INFO.appName}, for all content, recordings, downloads, conversions, or files you create, access, or process with it, and for ensuring your usage complies with all applicable local, national, and international laws, copyright rules, and third-party terms.`,
                  },
                ].map((clause, idx) => (
                  <motion.article
                    key={clause.tag}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      duration: 0.44,
                      delay: idx * 0.07,
                      ease: APPLE_EASE,
                    }}
                    whileHover={{ y: -3 }}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3 shadow-2xs transition-shadow hover:shadow-md"
                  >
                    <p
                      className={`font-mono text-[11px] font-bold tracking-wider ${clause.tagColor}`}
                    >
                      {clause.tag}
                    </p>
                    <h3 className="font-display-vice text-xl font-bold tracking-[-0.015em] text-[var(--text-primary)]">
                      {clause.title}
                    </h3>
                    <p className="text-[14px] leading-[1.65] text-[var(--text-secondary)]">
                      {clause.body}
                    </p>
                  </motion.article>
                ))}
              </div>

              {/* Additional Standard ToS Provisions */}
              <div id="tos-provisions" className="scroll-mt-24 space-y-5">
                <h3 className="font-display-vice text-2xl font-bold tracking-[-0.018em] text-[var(--text-primary)]">
                  Governing Provisions
                </h3>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                  {[
                    {
                      title: "Intellectual Property",
                      body: `All software architecture, UI designs, graphics, trademarks, and brand elements in ${LEGAL_INFO.appName} remain the exclusive property of ${LEGAL_INFO.developerName} or its licensors. You retain full ownership of any original files or content you process using the app.`,
                    },
                    {
                      title: "Termination of Access",
                      body: `${LEGAL_INFO.developerName} reserves the right to suspend, modify, or discontinue access to any feature or online service of ${LEGAL_INFO.appName} at any time without prior notice if these Terms are violated or for operational maintenance.`,
                    },
                    {
                      title: "Governing Law",
                      body: `These Terms of Service are governed by and construed in accordance with the laws of ${LEGAL_INFO.governingLaw}, without regard to conflict-of-law principles. Any disputes shall be resolved exclusively in the competent courts of ${LEGAL_INFO.governingLaw}.`,
                    },
                  ].map((item, idx) => (
                    <motion.div
                      key={item.title}
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{
                        duration: 0.42,
                        delay: idx * 0.07,
                        ease: APPLE_EASE,
                      }}
                      whileHover={{ y: -2 }}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-2.5 shadow-2xs transition-shadow hover:shadow-md"
                    >
                      <h4 className="flex items-center gap-2 text-[16px] font-bold tracking-[-0.01em] text-[var(--text-primary)]">
                        <Scale className="h-4 w-4 text-[var(--text-muted)]" />
                        {item.title}
                      </h4>
                      <p className="text-[14px] leading-[1.65] text-[var(--text-secondary)]">
                        {item.body}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6 text-xs font-medium text-[var(--text-muted)]">
                <span>
                  By installing or using {LEGAL_INFO.appName}, you confirm that you have
                  read and accepted both the Privacy Policy and Terms of Service.
                </span>
                <button
                  type="button"
                  onClick={onBackToApp}
                  className="font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline cursor-pointer"
                >
                  Return to {LEGAL_INFO.appName}
                </button>
              </div>
            </motion.section>
          </main>
        </div>
      </div>
    </div>
  );
}
