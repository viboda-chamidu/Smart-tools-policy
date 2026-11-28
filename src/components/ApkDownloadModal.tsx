import { AnimatePresence, motion } from "motion/react";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  KeyRound,
  Lock,
  Smartphone,
  X,
} from "lucide-react";

export interface ApkStatusInfo {
  ready: boolean;
  mode: "token" | "public" | "needs_token" | "token_error";
  version: string;
  filename: string;
  repo: string;
  sizeBytes?: number;
  directUrl: string;
  message?: string;
}

interface ApkDownloadModalProps {
  open: boolean;
  loading: boolean;
  status: ApkStatusInfo | null;
  onClose: () => void;
  onRetryDownload: () => void;
}

function formatFileSize(bytes?: number): string | null {
  if (!bytes || bytes <= 0) return null;
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export function ApkDownloadModal({
  open,
  loading,
  status,
  onClose,
  onRetryDownload,
}: ApkDownloadModalProps) {
  const filename = status?.filename || "SmartTools-v1.0.2-release.apk";
  const version = status?.version || "v1.0.2";
  const directUrl =
    status?.directUrl ||
    "https://github.com/viboda-chamidu/Smart-tools-/releases/download/v1.0.2/SmartTools-v1.0.2-release.apk";
  const sizeLabel = formatFileSize(status?.sizeBytes);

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
            className="vice-gradient-border liquid-glass relative w-full max-w-lg overflow-hidden rounded-3xl border"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-500/15 text-[#0284C7] dark:text-[#38BDF8]">
                  {loading ? (
                    <Download className="h-5 w-5 animate-bounce" />
                  ) : status?.ready ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  ) : (
                    <Lock className="h-5 w-5 text-amber-500" />
                  )}
                </div>
                <div>
                  <h3
                    id="apk-modal-title"
                    className="font-display-vice text-xl font-bold text-[var(--text-primary)]"
                  >
                    {loading
                      ? "Preparing Android APK..."
                      : status?.ready
                        ? `Downloading Smart Tools ${version}`
                        : "Private GitHub Release Setup"}
                  </h3>
                  <p className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">
                    {filename}
                    {sizeLabel ? ` · ${sizeLabel}` : ""}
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
              {loading ? (
                <div className="flex items-center gap-3 rounded-2xl border liquid-glass-subtle p-4">
                  <Smartphone className="h-5 w-5 shrink-0 text-[#0284C7] dark:text-[#38BDF8]" />
                  <p className="text-xs leading-relaxed">
                    Checking release asset availability from{" "}
                    <code className="font-mono text-[var(--text-primary)]">
                      viboda-chamidu/Smart-tools-
                    </code>
                    ...
                  </p>
                </div>
              ) : status?.ready ? (
                <>
                  <div className="rounded-2xl border liquid-glass-subtle p-4 space-y-2">
                    <p className="font-semibold text-[var(--text-primary)]">
                      Your APK download has started.
                    </p>
                    <p className="text-xs leading-relaxed">
                      {status.mode === "token"
                        ? "Served securely via the server-side release proxy so your private repository credentials never leave the backend."
                        : "Fetched directly from the GitHub release endpoint."}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <a
                      href="/api/apk/download"
                      download={filename}
                      className="vice-gradient-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-white shadow-sm whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download APK Again
                    </a>
                    <button
                      type="button"
                      onClick={onClose}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-2xl border liquid-glass-subtle p-4 space-y-2">
                    <p className="flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400">
                      <KeyRound className="h-3.5 w-3.5" />
                      {status?.mode === "token_error"
                        ? "Token Check Failed"
                        : "Private Repository Detected"}
                    </p>
                    <p className="text-xs leading-relaxed">
                      {status?.message ||
                        "Because viboda-chamidu/Smart-tools- is private, GitHub blocks unauthenticated downloads."}
                    </p>
                  </div>

                  <div className="rounded-2xl border liquid-glass-subtle p-4 space-y-2.5 text-xs">
                    <p className="font-bold text-[var(--text-primary)]">
                      How to enable 1-click APK downloads safely:
                    </p>
                    <ol className="list-decimal space-y-1.5 pl-4 leading-relaxed">
                      <li>
                        Create a GitHub{" "}
                        <strong className="text-[var(--text-primary)]">
                          Fine-grained Personal Access Token
                        </strong>{" "}
                        with{" "}
                        <code className="rounded bg-[var(--bg-surface-muted)] px-1 py-0.5 font-mono text-[11px] text-[var(--text-primary)]">
                          Contents: Read-only
                        </code>{" "}
                        for{" "}
                        <code className="font-mono text-[11px] text-[var(--text-primary)]">
                          Smart-tools-
                        </code>
                        .
                      </li>
                      <li>
                        Add it as{" "}
                        <code className="rounded bg-[var(--bg-surface-muted)] px-1 py-0.5 font-mono text-[11px] text-[var(--text-primary)]">
                          GITHUB_RELEASE_TOKEN
                        </code>{" "}
                        in{" "}
                        <strong className="text-[var(--text-primary)]">
                          Settings → Secrets
                        </strong>{" "}
                        (or <code className="font-mono text-[11px]">.env</code>). The
                        server proxy{" "}
                        <code className="font-mono text-[11px]">/api/apk/download</code>{" "}
                        uses it automatically without exposing it to visitors.
                      </li>
                      <li>
                        <span className="text-[var(--text-muted)]">
                          Tip for GitHub Pages:
                        </span>{" "}
                        For static-only hosting with no server, mirror only compiled{" "}
                        <code className="font-mono text-[11px]">.apk</code> releases to
                        a dedicated public repo while keeping source code private.
                      </li>
                    </ol>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={onRetryDownload}
                      className="vice-gradient-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Retry Server Download
                    </button>
                    <a
                      href={directUrl}
                      download={filename}
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] whitespace-nowrap"
                    >
                      Direct GitHub Link
                      <ExternalLink className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    </a>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
