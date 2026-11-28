import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeftRight,
  Compass,
  Download,
  FileCode2,
  Minimize2,
  Moon,
  QrCode,
  Scale,
  ScanText,
  Search,
  ShieldCheck,
  Sun,
  Video,
  X,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import type { ToolId } from "./ToolModal";
import type { LegalSection } from "./LegalPage";

interface CommandItem {
  id: string;
  label: string;
  description: string;
  category: string;
  shortcut?: string;
  icon: typeof QrCode;
  run: () => void;
}

interface CommandDeckModalProps {
  open: boolean;
  onClose: () => void;
  onLaunchTool: (toolId: ToolId) => void;
  onOpenBrowser: () => void;
  onJumpToSection: (sectionId: string) => void;
  onOpenLegal: (section: LegalSection) => void;
}

export function CommandDeckModal({
  open,
  onClose,
  onLaunchTool,
  onOpenBrowser,
  onJumpToSection,
  onOpenLegal,
}: CommandDeckModalProps) {
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items: CommandItem[] = useMemo(
    () => [
      {
        id: "browser",
        label: "Open Fullscreen AI Web Browser",
        description: "Search the live web with AI summaries & source links",
        category: "Navigation",
        shortcut: "Ctrl+Shift+B",
        icon: Compass,
        run: () => {
          onClose();
          onOpenBrowser();
        },
      },
      {
        id: "media-studio",
        label: "Jump to 4K Media Studio",
        description: "Extract video & lossless audio from supported links",
        category: "Navigation",
        icon: Download,
        run: () => {
          onClose();
          onJumpToSection("downloader");
        },
      },
      {
        id: "qr-studio",
        label: "QR & Barcode Studio",
        description: "Generate 512px QR codes with Vice City palettes",
        category: "Smart Tool",
        icon: QrCode,
        run: () => {
          onClose();
          onLaunchTool("qr-studio");
        },
      },
      {
        id: "image-compressor",
        label: "Image Compressor",
        description: "Compress PNG & JPEG files locally with live KB savings",
        category: "Smart Tool",
        icon: Minimize2,
        run: () => {
          onClose();
          onLaunchTool("image-compressor");
        },
      },
      {
        id: "file-converter",
        label: "File & JSON-CSV Converter",
        description: "Convert JSON arrays into clean CSV spreadsheets",
        category: "Smart Tool",
        icon: FileCode2,
        run: () => {
          onClose();
          onLaunchTool("file-converter");
        },
      },
      {
        id: "unit-converter",
        label: "Unit & Currency Converter",
        description: "Convert currencies, lengths, and data units instantly",
        category: "Smart Tool",
        icon: ArrowLeftRight,
        run: () => {
          onClose();
          onLaunchTool("unit-converter");
        },
      },
      {
        id: "screen-recorder",
        label: "Screen & Clip Recorder",
        description: "Capture browser tab or screen video in WebM format",
        category: "Smart Tool",
        icon: Video,
        run: () => {
          onClose();
          onLaunchTool("screen-recorder");
        },
      },
      {
        id: "ai-extractor",
        label: "Text & Entity Extractor",
        description: "Extract structured summaries and entities from messy text",
        category: "Smart Tool",
        icon: ScanText,
        run: () => {
          onClose();
          onLaunchTool("ai-extractor");
        },
      },
      {
        id: "privacy-policy",
        label: "Privacy Policy (com.android.smarttools)",
        description: "Local storage, keyboard zero-keylogging, permissions & Unity Ads",
        category: "Legal",
        icon: ShieldCheck,
        run: () => {
          onClose();
          onOpenLegal("privacy");
        },
      },
      {
        id: "terms-of-service",
        label: "Terms of Use (Smart Tools)",
        description: "Acceptance of terms, permitted use, advertising & disclaimer",
        category: "Legal",
        icon: Scale,
        run: () => {
          onClose();
          onOpenLegal("terms");
        },
      },
      {
        id: "toggle-theme",
        label: `Switch to ${theme === "light" ? "Dark" : "Light"} Mode`,
        description: "Update workspace palette and save preference locally",
        category: "Preferences",
        shortcut: "Alt+T",
        icon: theme === "light" ? Moon : Sun,
        run: () => {
          toggleTheme();
          onClose();
        },
      },
    ],
    [
      theme,
      toggleTheme,
      onClose,
      onLaunchTool,
      onOpenBrowser,
      onJumpToSection,
      onOpenLegal,
    ]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setSelectedIndex(0);
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (selectedIndex >= filtered.length) {
      setSelectedIndex(Math.max(0, filtered.length - 1));
    }
  }, [filtered.length, selectedIndex]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filtered.length ? (prev + 1) % filtered.length : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === "Enter" && filtered[selectedIndex]) {
      e.preventDefault();
      filtered[selectedIndex].run();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="command-deck-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/55 p-4 pt-16 sm:pt-24 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Smart Tool Command Deck"
        >
          <motion.div
            key="command-deck-card"
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="vice-gradient-border w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
          >
        {/* Search Input Row */}
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-[#FF2A85]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Search Smart Tool Command Deck..."
            aria-label="Search commands and tools"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command deck"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Command Results */}
        <div className="max-h-[380px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              No matching tools or commands found.
            </div>
          ) : (
            <ul className="space-y-1">
              {filtered.map((item, idx) => {
                const Icon = item.icon;
                const active = idx === selectedIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={item.run}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                        active
                          ? "bg-[var(--bg-surface-muted)]"
                          : "hover:bg-[var(--bg-surface-elevated)]"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[#0284C7] dark:text-[#38BDF8]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                            {item.label}
                          </p>
                          <p className="truncate text-xs text-[var(--text-muted)]">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.shortcut && (
                          <kbd className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)]">
                            {item.shortcut}
                          </kbd>
                        )}
                        <span className="text-[11px] font-medium text-[var(--text-muted)]">
                          {item.category}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer Shortcut Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-4 py-2.5 text-[11px] text-[var(--text-muted)]">
          <span>Smart Tool Command Deck</span>
          <div className="flex items-center gap-3 font-mono">
            <span>↑↓ Navigate</span>
            <span>↵ Launch</span>
            <span>Esc Close</span>
          </div>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
