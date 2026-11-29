import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Clock, Smartphone, X } from "lucide-react";

export interface ApkStatusInfo {
  ready: boolean;
  mode: "coming_soon" | "token" | "public" | "needs_token" | "token_error";
  version: string;
  filename: string;
  repo: string;
  sizeBytes?: number;
  directUrl?: string;
  message?: string;
}

interface ApkDownloadModalProps {
  open: boolean;
  loading?: boolean;
  status?: ApkStatusInfo | null;
  onClose: () => void;
  onRetryDownload?: () => void;
}

export function ApkDownloadModal({
  open,
  onClose,
}: ApkDownloadModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="apk-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="apk-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="vice-gradient-border liquid-glass relative w-full max-w-md overflow-hidden rounded-3xl border"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-500/15 text-[#0284C7] dark:text-[#38BDF8]">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h3
                    id="apk-modal-title"
                    className="font-display-vice text-xl font-bold text-[var(--text-primary)]"
                  >
                    App Coming Soon
                  </h3>
                  <p className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">
                    Android APK &amp; Google Play · com.android.smarttools
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close download modal"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="space-y-4 p-6 text-sm text-[var(--text-secondary)]">
              <div className="rounded-2xl border liquid-glass-subtle p-4 space-y-2">
                <p className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                  <Smartphone className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                  Smart Tools for Android is Coming Soon
                </p>
                <p className="text-xs leading-relaxed">
                  The public Android APK release and Google Play Store listing are currently in
                  preparation and will be published right here at launch.
                </p>
              </div>

              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                Meanwhile, all browser utilities, 4K Media Studio, and AI Web Browser are live and
                ready to use directly on the web.
              </p>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                <a
                  href="#tools"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] whitespace-nowrap"
                >
                  Explore Web Tools
                  <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="vice-gradient-btn rounded-xl px-5 py-2.5 text-xs font-semibold text-white shadow-sm cursor-pointer whitespace-nowrap"
                >
                  Got it
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
