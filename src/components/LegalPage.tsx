import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileText,
  Keyboard,
  Lock,
  Mail,
  Scale,
  ShieldCheck,
  Smartphone,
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
 * GOOGLE PLAY STORE LEGAL CONFIGURATION (com.android.smarttools)
 * ============================================================================
 */
export const LEGAL_INFO = {
  appName: "Smart Tools",
  packageId: "com.android.smarttools",
  developerName: "incgo",
  effectiveDate: "November 27, 2026",
  contactEmail: "vibodachamiduyt@gmail.com",
};

function openGmailContact() {
  const addr = ["vibodachamiduyt", "gmail.com"].join("@") || LEGAL_INFO.contactEmail;
  window.location.href = `mailto:${addr}`;
}

const APPLE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export type LegalSection = "privacy" | "terms";

type AnchorId =
  | "legal-overview"
  | "privacy-policy"
  | "privacy-local"
  | "privacy-keyboard"
  | "privacy-permissions"
  | "privacy-online"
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
    id: "privacy-local",
    label: "1. Local Storage",
    group: "privacy",
    indent: true,
  },
  {
    id: "privacy-keyboard",
    label: "2. Native Keyboard",
    group: "privacy",
    indent: true,
  },
  {
    id: "privacy-permissions",
    label: "3. Android Permissions",
    group: "privacy",
    indent: true,
  },
  {
    id: "privacy-online",
    label: "4. Online & Third-Party",
    group: "privacy",
    indent: true,
  },
  {
    id: "privacy-clauses",
    label: "5–8. Data & Contact",
    group: "privacy",
    indent: true,
  },
  { id: "terms-of-service", label: "Terms of Use", group: "terms" },
  {
    id: "tos-provisions",
    label: "1–5. App Terms",
    group: "terms",
    indent: true,
  },
];

interface PermissionRow {
  permission: string;
  purpose: string;
}

const PERMISSION_ROWS: PermissionRow[] = [
  {
    permission: "CAMERA",
    purpose:
      "Used only when you open QR Generator/Scanner, Document Scanner, or OCR Text Scanner.",
  },
  {
    permission: "RECORD_AUDIO",
    purpose:
      "Used only when you open Sound Meter or Audio utilities; audio is measured locally and never uploaded.",
  },
  {
    permission: "READ_MEDIA_AUDIO (or legacy READ_EXTERNAL_STORAGE)",
    purpose:
      "Used only in Music Player / Audio Cutter to list and play audio files you choose on your device.",
  },
  {
    permission:
      "BLUETOOTH_SCAN, BLUETOOTH_CONNECT, BLUETOOTH_ADVERTISE, NEARBY_WIFI_DEVICES, ACCESS_WIFI_STATE, CHANGE_WIFI_STATE",
    purpose:
      "Used strictly for local peer-to-peer file transfers in Nearby Share (never used for background location tracking).",
  },
  {
    permission: "MANAGE_EXTERNAL_STORAGE (Optional)",
    purpose:
      "Requested optionally only if you grant File Manager / Cleaner / Status Saver access to manage user files locally.",
  },
  {
    permission: "POST_NOTIFICATIONS & RECEIVE_BOOT_COMPLETED",
    purpose: "Used to deliver local Calendar reminder notifications you schedule.",
  },
  {
    permission: "USE_BIOMETRIC & VIBRATE",
    purpose:
      "Used to unlock your local Photo & Video Vault and provide optional tactile keypad feedback.",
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
    const ids: AnchorId[] = SIDEBAR_ITEMS.map((item) => item.id);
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
            } else if (id !== "legal-overview") {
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
                {LEGAL_INFO.packageId} · Effective {LEGAL_INFO.effectiveDate}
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
              Terms of Use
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
            <div className="rounded-[22px] border liquid-glass p-4">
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
              <div className="mt-4 hidden lg:block space-y-2 border-t border-[var(--border-subtle)] pt-3.5 text-[11px] text-[var(--text-secondary)]">
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-muted)]">App Name</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {LEGAL_INFO.appName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Package ID</span>
                  <code className="font-mono text-[10px] font-semibold text-[var(--text-primary)]">
                    {LEGAL_INFO.packageId}
                  </code>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Effective</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {LEGAL_INFO.effectiveDate}
                  </span>
                </div>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={openGmailContact}
                    aria-label="Contact developer via Gmail"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-2xs transition-colors hover:bg-[var(--bg-surface-muted)] cursor-pointer whitespace-nowrap"
                  >
                    <Mail className="h-3.5 w-3.5 text-[#EA4335]" />
                    <span>Gmail</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.aside>

          {/* Right Primary Document Canvas */}
          <main className="lg:col-span-9 space-y-12">
            {/* Hero Overview Banner */}
            <section
              id="legal-overview"
              className="scroll-mt-24 rounded-[28px] border liquid-glass p-7 sm:p-10"
            >
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-2xl space-y-3">
                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.42, ease: APPLE_EASE }}
                    className="text-xs font-bold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#38BDF8]"
                  >
                    Google Play Compliance · {LEGAL_INFO.packageId}
                  </motion.p>
                  <motion.h1
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.48, delay: 0.06, ease: APPLE_EASE }}
                    className="font-display-vice text-4xl font-bold tracking-[-0.025em] leading-[1.06] text-[var(--text-primary)] sm:text-5xl text-balance"
                  >
                    Privacy Policy &amp; Terms of Use
                  </motion.h1>
                  <motion.p
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.48, delay: 0.12, ease: APPLE_EASE }}
                    className="text-[15px] leading-[1.65] text-[var(--text-secondary)]"
                  >
                    <strong>App Name:</strong> {LEGAL_INFO.appName} &nbsp;|&nbsp;{" "}
                    <strong>Package ID:</strong>{" "}
                    <code className="rounded bg-[var(--bg-surface-muted)] px-1.5 py-0.5 font-mono text-xs text-[var(--text-primary)]">
                      {LEGAL_INFO.packageId}
                    </code>{" "}
                    &nbsp;|&nbsp; <strong>Effective Date:</strong>{" "}
                    {LEGAL_INFO.effectiveDate}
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
              className="scroll-mt-24 space-y-10 rounded-[28px] border liquid-glass p-7 sm:p-10"
            >
              <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-center">
                <PrivacyShieldIcon className="h-14 w-14 shrink-0" />
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#38BDF8]">
                    Section 01 · Privacy Policy
                  </p>
                  <h2 className="font-display-vice text-3xl font-bold tracking-[-0.02em] leading-[1.12] text-[var(--text-primary)]">
                    Privacy Policy
                  </h2>
                  <p className="text-sm font-medium text-[var(--text-secondary)]">
                    App Name: {LEGAL_INFO.appName} · Package ID:{" "}
                    <code className="font-mono text-xs">{LEGAL_INFO.packageId}</code> ·
                    Effective Date: {LEGAL_INFO.effectiveDate}
                  </p>
                </div>
              </div>

              <p className="text-[15px] leading-[1.7] text-[var(--text-secondary)]">
                This Privacy Policy explains how{" "}
                <strong className="font-semibold text-[var(--text-primary)]">
                  Smart Tools
                </strong>{" "}
                handles information on your Android device and when connecting to optional
                online services. Smart Tools is designed around a local-first architecture:
                nearly all utilities execute directly on your device without creating a user
                account or uploading personal files.
              </p>

              {/* 1. Information Stored Locally on Your Device */}
              <div id="privacy-local" className="scroll-mt-24 space-y-4">
                <h3 className="font-display-vice text-2xl font-bold tracking-[-0.018em] text-[var(--text-primary)]">
                  1. Information Stored Locally on Your Device
                </h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {[
                    {
                      title: "App Preferences & Themes",
                      color: "text-[#0284C7] dark:text-[#38BDF8]",
                      icon: Smartphone,
                      body: "Selected app appearance (White Mode, Midnight Amber, Titanium Glass, Obsidian Liquid), keypad styles, haptic preferences, and display name are stored locally via Android DataStore/SharedPreferences and Room.",
                    },
                    {
                      title: "User-Created Utility Content",
                      color: "text-emerald-600 dark:text-emerald-400",
                      icon: CheckCircle2,
                      body: "Quick Notes, To-Do tasks, Calendar reminders, Favorites, tool history, and saved wallpapers remain strictly on your device and can be cleared inside the app or by uninstalling.",
                    },
                    {
                      title: "Photo & Video Vault",
                      color: "text-[#7C3AED] dark:text-[#C084FC]",
                      icon: Lock,
                      body: "Media imported into the Vault is stored privately in app-scoped storage and protected locally using Android Biometric authentication.",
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
                        className="rounded-2xl border liquid-glass-subtle p-5"
                      >
                        <p
                          className={`flex items-center gap-2 text-xs font-bold tracking-tight ${item.color}`}
                        >
                          <BadgeIcon className="h-4 w-4 shrink-0" />
                          {item.title}
                        </p>
                        <p className="mt-2.5 text-[13.5px] leading-[1.62] text-[var(--text-secondary)]">
                          {item.body}
                        </p>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* 2. Native Keyboard Privacy (Zero Keylogging) */}
              <div id="privacy-keyboard" className="scroll-mt-24 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-[#0284C7] dark:text-[#38BDF8]">
                    <Keyboard className="h-5 w-5" />
                  </div>
                  <h3 className="font-display-vice text-2xl font-bold tracking-[-0.018em] text-[var(--text-primary)]">
                    2. Native Keyboard Privacy (Zero Keylogging)
                  </h3>
                </div>

                <div className="rounded-2xl border liquid-glass-subtle p-6 space-y-4">
                  <p className="text-[14.5px] leading-[1.65] text-[var(--text-secondary)]">
                    Smart Tools includes an optional system input method (
                    <code className="rounded bg-[var(--bg-surface-muted)] px-1.5 py-0.5 font-mono text-xs text-[var(--text-primary)]">
                      SmartToolsImeService
                    </code>
                    ) supporting English, Sinhala, and Singlish layouts.
                  </p>
                  <ul className="space-y-2.5 text-[14px] leading-[1.62] text-[var(--text-secondary)]">
                    <li className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0284C7] dark:bg-[#38BDF8]" />
                      <span>
                        All typing, transliteration, and word suggestions are processed{" "}
                        <strong className="font-semibold text-[var(--text-primary)]">
                          100% locally on your device
                        </strong>
                        .
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0284C7] dark:bg-[#38BDF8]" />
                      <span>
                        Typed text, passwords, credit card fields, messages, and clipboard
                        entries are{" "}
                        <strong className="font-semibold text-[var(--text-primary)]">
                          never recorded, logged, or transmitted
                        </strong>{" "}
                        to any server.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0284C7] dark:bg-[#38BDF8]" />
                      <span>
                        If you browse the Keyboard Theme Store, only read-only public
                        theme definitions and wallpaper assets are downloaded over HTTPS.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0284C7] dark:bg-[#38BDF8]" />
                      <span>
                        Custom keyboard backgrounds are selected via the zero-permission
                        Android Photo Picker.
                      </span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* 3. Android Permissions & Purpose */}
              <div id="privacy-permissions" className="scroll-mt-24 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="font-display-vice text-2xl font-bold tracking-[-0.018em] text-[var(--text-primary)]">
                      3. Android Permissions &amp; Purpose
                    </h3>
                    <p className="text-[14.5px] leading-[1.6] text-[var(--text-secondary)]">
                      Exact Android manifest permissions used by {LEGAL_INFO.appName} (
                      <code className="font-mono text-xs">{LEGAL_INFO.packageId}</code>):
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <CameraApertureIcon className="h-10 w-10" />
                    <MicrophoneWaveIcon className="h-10 w-10" />
                    <FilesStorageIcon className="h-10 w-10" />
                    <SensorsGyroIcon className="h-10 w-10" />
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border liquid-glass-subtle">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60">
                          <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                            Permission
                          </th>
                          <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                            When Requested &amp; Purpose
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]">
                        {PERMISSION_ROWS.map((row) => (
                          <tr
                            key={row.permission}
                            className="transition-colors hover:bg-[var(--bg-surface-muted)]/35"
                          >
                            <td className="px-5 py-4 align-top sm:w-[40%]">
                              <code className="font-mono text-xs font-semibold leading-relaxed text-[#0284C7] dark:text-[#38BDF8] break-words">
                                {row.permission}
                              </code>
                            </td>
                            <td className="px-5 py-4 align-top text-[13.5px] leading-[1.6] text-[var(--text-secondary)]">
                              {row.purpose}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* 4. Optional Online Features & Third-Party Services */}
              <div id="privacy-online" className="scroll-mt-24 space-y-4">
                <div className="space-y-1">
                  <h3 className="font-display-vice text-2xl font-bold tracking-[-0.018em] text-[var(--text-primary)]">
                    4. Optional Online Features &amp; Third-Party Services
                  </h3>
                  <p className="text-[14.5px] leading-[1.6] text-[var(--text-secondary)]">
                    Certain tools require an active internet connection only when you
                    explicitly use them:
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <motion.div
                    whileHover={{ y: -3 }}
                    className="rounded-2xl border liquid-glass-subtle p-5 space-y-2.5"
                  >
                    <h4 className="text-[15px] font-bold text-[var(--text-primary)]">
                      Advertising (Unity Ads)
                    </h4>
                    <p className="text-[13.5px] leading-[1.62] text-[var(--text-secondary)]">
                      Smart Tools displays banner, interstitial, and optional rewarded ads
                      via Unity Technologies. Unity Ads may process device advertising ID,
                      IP address, device model, and ad interaction events to serve and
                      measure ads.
                    </p>
                    <a
                      href="https://unity.com/legal/privacy-policy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                    >
                      Unity Privacy Policy
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </motion.div>

                  <motion.div
                    whileHover={{ y: -3 }}
                    className="rounded-2xl border liquid-glass-subtle p-5 space-y-2.5"
                  >
                    <h4 className="text-[15px] font-bold text-[var(--text-primary)]">
                      Supabase Backend
                    </h4>
                    <p className="text-[13.5px] leading-[1.62] text-[var(--text-secondary)]">
                      Used for public read-only app updates, keyboard theme catalog
                      metadata, and user-initiated Smart Share P2P room signaling.
                    </p>
                    <a
                      href="https://supabase.com/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                    >
                      Supabase Privacy Policy
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </motion.div>

                  <motion.div
                    whileHover={{ y: -3 }}
                    className="rounded-2xl border liquid-glass-subtle p-5 space-y-2.5"
                  >
                    <h4 className="text-[15px] font-bold text-[var(--text-primary)]">
                      Network Utilities &amp; Smart AI
                    </h4>
                    <p className="text-[13.5px] leading-[1.62] text-[var(--text-secondary)]">
                      Smart AI prompts, Currency Converter rates, Speed Test, Internet
                      Archive search, URL Shortener, Temp Mail, Wallpapers Gallery, and
                      Social Downloader send requests only when triggered by your action.
                    </p>
                  </motion.div>
                </div>
              </div>

              {/* 5–8. Standard Privacy Disclosures & Contact */}
              <div id="privacy-clauses" className="scroll-mt-24 space-y-5">
                <h3 className="font-display-vice text-2xl font-bold tracking-[-0.018em] text-[var(--text-primary)]">
                  Data Sharing, Children&apos;s Privacy &amp; Contact
                </h3>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {[
                    {
                      title: "5. Data Sharing, Retention & Deletion",
                      body: "We do not sell personal data. Local app data is deleted immediately when you clear app storage or uninstall Smart Tools from Android Settings. For any third-party ad identifiers, you can reset or delete your Android Advertising ID anytime in Android Settings → Privacy → Ads.",
                    },
                    {
                      title: "6. Children's Privacy",
                      body: "Smart Tools is a general-audience productivity utility suite and does not knowingly collect personal information from children under 13.",
                    },
                    {
                      title: "7. Changes to This Policy",
                      body: "We may update this Privacy Policy as new tools or compliance updates are released. Any updates will be published on this page with an updated effective date.",
                    },
                  ].map((clause, idx) => (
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
                      className="rounded-2xl border liquid-glass-subtle p-6 space-y-2.5"
                    >
                      <h4 className="text-[16px] font-bold tracking-[-0.01em] text-[var(--text-primary)]">
                        {clause.title}
                      </h4>
                      <p className="text-[14px] leading-[1.65] text-[var(--text-secondary)]">
                        {clause.body}
                      </p>
                    </motion.div>
                  ))}

                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.42, delay: 0.06, ease: APPLE_EASE }}
                    whileHover={{ y: -2 }}
                    className="rounded-2xl border liquid-glass-subtle p-6 space-y-2.5"
                  >
                    <h4 className="text-[16px] font-bold tracking-[-0.01em] text-[var(--text-primary)]">
                      8. Contact Us
                    </h4>
                    <p className="text-[14px] leading-[1.65] text-[var(--text-secondary)]">
                      If you have questions about this Privacy Policy or data practices,
                      contact the developer at:
                    </p>
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={openGmailContact}
                        aria-label="Contact developer via Gmail"
                        className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-[var(--bg-surface-muted)] cursor-pointer whitespace-nowrap"
                      >
                        <Mail className="h-3.5 w-3.5 text-[#EA4335]" />
                        <span>Gmail</span>
                      </button>
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.section>

            {/* ================================================================
                SECTION 2: TERMS OF USE
               ================================================================ */}
            <motion.section
              id="terms-of-service"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.52, ease: APPLE_EASE }}
              className="scroll-mt-24 space-y-10 rounded-[28px] border liquid-glass p-7 sm:p-10"
            >
              <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-center">
                <LegalScaleIcon className="h-14 w-14 shrink-0" />
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7C3AED] dark:text-[#C084FC]">
                    Section 02 · Terms of Use
                  </p>
                  <h2 className="font-display-vice text-3xl font-bold tracking-[-0.02em] leading-[1.12] text-[var(--text-primary)]">
                    Terms of Use
                  </h2>
                  <p className="text-sm font-medium text-[var(--text-secondary)]">
                    Smart Tools (<code className="font-mono text-xs">{LEGAL_INFO.packageId}</code>) ·
                    Last updated: {LEGAL_INFO.effectiveDate}
                  </p>
                </div>
              </div>

              <div id="tos-provisions" className="scroll-mt-24 space-y-5">
                {/* 1. Acceptance of Terms */}
                <motion.article
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.4, ease: APPLE_EASE }}
                  className="rounded-2xl border liquid-glass-subtle p-6 space-y-2"
                >
                  <h3 className="font-display-vice text-xl font-bold tracking-[-0.015em] text-[var(--text-primary)]">
                    1. Acceptance of Terms
                  </h3>
                  <p className="text-[14.5px] leading-[1.65] text-[var(--text-secondary)]">
                    By downloading or using Smart Tools, you agree to these Terms of Use
                    and our{" "}
                    <button
                      type="button"
                      onClick={() => jumpToAnchor("privacy-policy")}
                      className="font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline cursor-pointer"
                    >
                      Privacy Policy
                    </button>
                    .
                  </p>
                </motion.article>

                {/* 2. Permitted Use */}
                <motion.article
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.4, delay: 0.05, ease: APPLE_EASE }}
                  className="rounded-2xl border liquid-glass-subtle p-6 space-y-3"
                >
                  <h3 className="font-display-vice text-xl font-bold tracking-[-0.015em] text-[var(--text-primary)]">
                    2. Permitted Use
                  </h3>
                  <ul className="space-y-2.5 text-[14px] leading-[1.65] text-[var(--text-secondary)]">
                    <li className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7C3AED] dark:bg-[#C084FC]" />
                      <span>
                        Smart Tools provides productivity, media, file management, sensor,
                        and keyboard utilities for personal, lawful use.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7C3AED] dark:bg-[#C084FC]" />
                      <span>
                        When using tools such as Status Saver, Social Downloader, or
                        Internet Archive Search, you are solely responsible for respecting
                        copyrights and third-party terms of service.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7C3AED] dark:bg-[#C084FC]" />
                      <span>
                        Sensor utilities (Metal Detector, Hidden Camera Detector, Compass,
                        Lux Meter, Sound Meter, Ruler) depend on your device hardware and
                        are provided for informational convenience, not certified medical
                        or safety measurement.
                      </span>
                    </li>
                  </ul>
                </motion.article>

                {/* 3, 4, 5 Grid */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                  <motion.article
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.42, ease: APPLE_EASE }}
                    whileHover={{ y: -2 }}
                    className="rounded-2xl border liquid-glass-subtle p-6 space-y-2.5"
                  >
                    <h4 className="flex items-center gap-2 text-[16px] font-bold tracking-[-0.01em] text-[var(--text-primary)]">
                      <ShieldCheck className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                      3. Advertising &amp; Availability
                    </h4>
                    <p className="text-[14px] leading-[1.65] text-[var(--text-secondary)]">
                      The app is free to use and supported by Unity Ads. Online tools
                      depend on third-party endpoints and may vary by network
                      availability.
                    </p>
                  </motion.article>

                  <motion.article
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.42, delay: 0.06, ease: APPLE_EASE }}
                    whileHover={{ y: -2 }}
                    className="rounded-2xl border liquid-glass-subtle p-6 space-y-2.5"
                  >
                    <h4 className="flex items-center gap-2 text-[16px] font-bold tracking-[-0.01em] text-[var(--text-primary)]">
                      <Scale className="h-4 w-4 text-[#7C3AED] dark:text-[#C084FC]" />
                      4. Disclaimer
                    </h4>
                    <p className="text-[14px] leading-[1.65] text-[var(--text-secondary)]">
                      Smart Tools is provided &ldquo;as is&rdquo; without warranties of
                      any kind. Always keep backups of important files before deleting or
                      moving items using file management or cleaner tools.
                    </p>
                  </motion.article>

                  <motion.article
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.42, delay: 0.12, ease: APPLE_EASE }}
                    whileHover={{ y: -2 }}
                    className="rounded-2xl border liquid-glass-subtle p-6 space-y-2.5"
                  >
                    <h4 className="flex items-center gap-2 text-[16px] font-bold tracking-[-0.01em] text-[var(--text-primary)]">
                      <Mail className="h-4 w-4 text-[#DB2777] dark:text-[#F472B6]" />
                      5. Contact
                    </h4>
                    <p className="text-[14px] leading-[1.65] text-[var(--text-secondary)]">
                      Questions? Contact the developer directly:
                    </p>
                    <div>
                      <button
                        type="button"
                        onClick={openGmailContact}
                        aria-label="Contact developer via Gmail"
                        className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-[var(--bg-surface-muted)] cursor-pointer whitespace-nowrap"
                      >
                        <Mail className="h-3.5 w-3.5 text-[#EA4335]" />
                        <span>Gmail</span>
                      </button>
                    </div>
                  </motion.article>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6 text-xs font-medium text-[var(--text-muted)]">
                <span>
                  Smart Tools ({LEGAL_INFO.packageId}) · Effective{" "}
                  {LEGAL_INFO.effectiveDate}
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
