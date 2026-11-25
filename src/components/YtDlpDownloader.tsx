import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Check,
  Download,
  Film,
  Link2,
  Loader2,
  Music,
  Sliders,
  XCircle,
} from "lucide-react";
import {
  AUDIO_PRESETS,
  type CliFlags,
  type DownloadCategory,
  type DownloadProgress,
  detectPlatform,
  fetchMediaMetadata,
  getYtDlpStatus,
  type MediaMetadata,
  type QualityPreset,
  startMediaDownload,
  VIDEO_PRESETS,
  type YtDlpStatus,
} from "../services/ytDlpService";

const SAMPLE_URLS = [
  { label: "Vimeo 4K", url: "https://vimeo.com/1084537" },
  { label: "YouTube Clip", url: "https://www.youtube.com/watch?v=aqz-KE-bpKQ" },
  {
    label: "Wikimedia Video",
    url: "https://commons.wikimedia.org/wiki/File:Big_Buck_Bunny_4K.webm",
  },
  { label: "SoundCloud", url: "https://soundcloud.com/forss/flickermood" },
];

export function YtDlpDownloader() {
  const [urlInput, setUrlInput] = useState("https://vimeo.com/1084537");
  const [activeTab, setActiveTab] = useState<DownloadCategory>("video");
  const [selectedVideoPreset, setSelectedVideoPreset] = useState<QualityPreset>(
    VIDEO_PRESETS[0]
  );
  const [selectedAudioPreset, setSelectedAudioPreset] = useState<QualityPreset>(
    AUDIO_PRESETS[0]
  );
  const [flags, setFlags] = useState<CliFlags>({
    embedSubs: false,
    embedThumbnail: true,
    sponsorBlock: false,
    addMetadata: true,
    restrictFilenames: true,
  });

  const [engineStatus, setEngineStatus] = useState<YtDlpStatus | null>(null);
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [metadata, setMetadata] = useState<MediaMetadata | null>({
    id: "initial_preview",
    url: "https://vimeo.com/1084537",
    platform: "Vimeo",
    title: "Big Buck Bunny — Open 4K Animation (Click Fetch Media for Live Info)",
    creator: "Blender Foundation",
    duration: "09:56",
    views: "Ready to inspect",
    publishedAt: "Open Media",
    thumbnailUrl: "/src/assets/images/ytdlp_ocean_drive_thumb_1795627003814.jpg",
    isDemoMode: false,
  });
  const [thumbFailed, setThumbFailed] = useState(false);

  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const [downloading, setDownloading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    getYtDlpStatus().then(setEngineStatus);
  }, []);

  const detectedPlatform = useMemo(() => detectPlatform(urlInput), [urlInput]);
  const activePreset =
    activeTab === "audio" ? selectedAudioPreset : selectedVideoPreset;

  const handleFetchMedia = async (targetUrl?: string) => {
    const urlToFetch = (targetUrl ?? urlInput).trim();
    if (!urlToFetch) {
      setFetchError(
        "Paste a valid media URL from YouTube, Vimeo, TikTok, Instagram, X, or SoundCloud."
      );
      return;
    }
    setFetchError("");
    setThumbFailed(false);
    setProgress(null);
    setFetching(true);

    try {
      const data = await fetchMediaMetadata(urlToFetch);
      setMetadata(data);
    } catch (err: unknown) {
      setFetchError(
        err instanceof Error ? err.message : "Could not inspect media URL."
      );
    } finally {
      setFetching(false);
    }
  };

  const handleStartDownload = async () => {
    if (!metadata || downloading) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setDownloading(true);
    setFetchError("");

    try {
      await startMediaDownload(
        {
          url: metadata.url,
          preset: activePreset,
          category: activeTab,
          flags,
          title: metadata.title,
        },
        (next) => setProgress(next),
        controller.signal
      );
    } catch (err: unknown) {
      if ((err as Error).message !== "Download cancelled") {
        setFetchError(err instanceof Error ? err.message : "Download failed.");
      }
      setProgress(null);
    } finally {
      setDownloading(false);
      abortRef.current = null;
    }
  };

  const handleCancelDownload = () => {
    abortRef.current?.abort();
    setDownloading(false);
    setProgress(null);
  };

  const toggleFlag = (key: keyof CliFlags) => {
    setFlags((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const displayEstimatedMb =
    metadata?.estimatedSourceMb && activeTab !== "audio"
      ? metadata.estimatedSourceMb
      : activePreset.estimatedMb;

  return (
    <section
      id="downloader"
      className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] py-20 transition-colors duration-200"
    >
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-sm font-semibold text-[#0284C7] dark:text-[#38BDF8]">
              02. 4K Media Studio
            </p>
            <h2 className="font-display-vice text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl text-balance">
              4K video &amp; lossless audio extraction
            </h2>
            <p className="text-base text-[var(--text-secondary)]">
              Auto-detects video and audio platforms, extracts live stream metadata, and
              delivers clean muxed MP4, MP3, FLAC, or WAV files.
            </p>
          </div>

          <p className="text-xs font-medium text-[var(--text-muted)] font-mono tabular-nums">
            {engineStatus?.available
              ? `Media Engine v${engineStatus.version} · Ready`
              : "Checking media engine..."}
          </p>
        </div>

        {/* Main Downloader Workstation Card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="vice-gradient-border mt-10 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] sm:p-8"
        >
          {/* URL Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleFetchMedia();
            }}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <div className="relative flex-1">
              <Link2 className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Paste YouTube, Vimeo, TikTok, Instagram, X, or SoundCloud link..."
                aria-label="Media URL"
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] py-3.5 pl-11 pr-32 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#0284C7] focus:bg-[var(--bg-surface)] focus:outline-none"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-white dark:text-slate-950">
                {detectedPlatform}
              </span>
            </div>

            <button
              type="submit"
              disabled={fetching}
              className="vice-gradient-btn inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-transform duration-150 hover:-translate-y-0.5 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {fetching && <Loader2 className="h-4 w-4 animate-spin" />}
              {fetching ? "Inspecting..." : "Fetch Media"}
            </button>
          </form>

          {/* Quick Platform Sample Links */}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[var(--text-muted)]">Quick test URLs:</span>
            {SAMPLE_URLS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => {
                  setUrlInput(sample.url);
                  handleFetchMedia(sample.url);
                }}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1 font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {sample.label}
              </button>
            ))}
          </div>

          {fetchError && (
            <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
              {fetchError}
            </p>
          )}

          {/* Split Controls & Live Preview */}
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left 7 Cols: Format Tabs + Quality Presets + Clean Preferences */}
            <div className="lg:col-span-7 space-y-6">
              {/* Format Category Tabs */}
              <div
                role="tablist"
                aria-label="Download format options"
                className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-1.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "video"}
                  onClick={() => setActiveTab("video")}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === "video"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Film className="h-4 w-4 text-[#DB2777] dark:text-[#F472B6]" />
                  Video
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "audio"}
                  onClick={() => setActiveTab("audio")}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === "audio"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Music className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                  Audio Only
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "cli"}
                  onClick={() => setActiveTab("cli")}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === "cli"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Sliders className="h-4 w-4 text-[#7C3AED] dark:text-[#C084FC]" />
                  Preferences
                </button>
              </div>

              {/* Preset Selector Grid */}
              {activeTab !== "cli" ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {(activeTab === "video" ? VIDEO_PRESETS : AUDIO_PRESETS).map(
                    (preset) => {
                      const selected = activePreset.id === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            activeTab === "video"
                              ? setSelectedVideoPreset(preset)
                              : setSelectedAudioPreset(preset)
                          }
                          className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-150 cursor-pointer ${
                            selected
                              ? "border-[#FF2A85] bg-pink-50/40 dark:bg-pink-950/30 shadow-xs"
                              : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                              {preset.container}
                            </span>
                            <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                              ~{preset.estimatedMb} MB
                            </span>
                          </div>
                          <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                            {preset.label}
                          </p>
                          <p className="mt-1 text-xs text-[var(--text-muted)]">
                            {preset.bitrateLabel}
                          </p>
                        </button>
                      );
                    }
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {[
                    {
                      key: "embedSubs" as const,
                      label: "Include Subtitles",
                      detail: "Mux English captions into video",
                    },
                    {
                      key: "embedThumbnail" as const,
                      label: "Embed Cover Art",
                      detail: "Attach high-res artwork to file",
                    },
                    {
                      key: "sponsorBlock" as const,
                      label: "Skip Sponsored Segments",
                      detail: "Automatically trim sponsor reads",
                    },
                    {
                      key: "addMetadata" as const,
                      label: "Write Media Tags",
                      detail: "Save creator, title & release info",
                    },
                    {
                      key: "restrictFilenames" as const,
                      label: "Safe Cross-OS Filenames",
                      detail: "Clean ASCII-friendly file naming",
                    },
                  ].map((item) => {
                    const checked = flags[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => toggleFlag(item.key)}
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left transition-colors cursor-pointer ${
                          checked
                            ? "border-[#0284C7] bg-sky-50/50 dark:bg-sky-950/35"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface)]"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-semibold text-[var(--text-primary)]">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {item.detail}
                          </p>
                        </div>
                        <span
                          className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs ${
                            checked
                              ? "border-[#0284C7] bg-[#0284C7] text-white"
                              : "border-[var(--border-strong)] bg-[var(--bg-surface)]"
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Active Output Summary Card (Clean, non-CLI summary) */}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Selected Export Profile
                  </span>
                  <span className="font-mono text-xs text-[#0284C7] dark:text-[#38BDF8]">
                    {activePreset.container} · {activePreset.bitrateLabel}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                  {[
                    flags.embedThumbnail ? "Cover Art" : null,
                    flags.addMetadata ? "Media Tags" : null,
                    flags.embedSubs && activeTab !== "audio" ? "English Subtitles" : null,
                    flags.sponsorBlock ? "Sponsor Skip" : null,
                    flags.restrictFilenames ? "Safe Filenames" : null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "Standard stream capture"}
                </p>
              </div>
            </div>

            {/* Right 5 Cols: Live Metadata Preview & Download Progress */}
            <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5">
              {metadata ? (
                <div className="space-y-4">
                  {/* Thumbnail with Fallback Container */}
                  <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-gradient-to-br from-sky-100 via-pink-100 to-amber-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
                    {!thumbFailed && metadata.thumbnailUrl ? (
                      <img
                        src={metadata.thumbnailUrl}
                        alt={metadata.title}
                        referrerPolicy="no-referrer"
                        onError={() => setThumbFailed(true)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center p-4 text-center text-xs font-semibold text-[var(--text-secondary)]">
                        {metadata.title}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs font-medium text-white">
                      <span>{metadata.platform}</span>
                      <span className="font-mono tabular-nums">{metadata.duration}</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-display-vice text-2xl font-bold leading-tight text-[var(--text-primary)]">
                      {metadata.title}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {metadata.creator} <span aria-hidden="true">·</span>{" "}
                      {metadata.views} <span aria-hidden="true">·</span>{" "}
                      {metadata.publishedAt}
                    </p>
                  </div>

                  <dl className="grid grid-cols-2 gap-3 border-y border-[var(--border-subtle)] py-3 text-xs">
                    <div>
                      <dt className="text-[var(--text-muted)]">Target Format</dt>
                      <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                        {activePreset.label}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-muted)]">Estimated Size</dt>
                      <dd className="mt-0.5 font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                        ~{displayEstimatedMb} MB
                      </dd>
                    </div>
                  </dl>

                  {/* Real-Time Progress State */}
                  {progress && (
                    <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                      <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                        <span className="capitalize">
                          {progress.stage === "complete"
                            ? "Ready to Save"
                            : `${progress.stage}...`}
                        </span>
                        <span>{progress.percent}%</span>
                      </div>
                      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                        <div
                          className="vice-gradient-btn h-full rounded-full transition-all duration-150"
                          style={{ width: `${progress.percent}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                        <span>
                          {progress.downloadedMb} /{" "}
                          {progress.totalMb || displayEstimatedMb} MB
                        </span>
                        <span>
                          {progress.stage === "complete"
                            ? "Finished"
                            : progress.speedMbps > 0
                              ? `${progress.speedMbps} MB/s · ${progress.etaSeconds}s left`
                              : "Preparing stream..."}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2.5 pt-1">
                    {!downloading ? (
                      <button
                        type="button"
                        onClick={handleStartDownload}
                        className="vice-gradient-btn flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
                      >
                        <Download className="h-4 w-4" />
                        Download {activePreset.container}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleCancelDownload}
                        className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-5 py-3 text-sm font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200 cursor-pointer"
                      >
                        <XCircle className="h-4 w-4" />
                        Cancel Transfer
                      </button>
                    )}

                    {progress?.stage === "complete" && progress.downloadUrl && (
                      <a
                        href={progress.downloadUrl}
                        download={
                          progress.filename ||
                          `media.${activePreset.container.toLowerCase()}`
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Save File
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex h-full min-h-[260px] items-center justify-center text-sm text-[var(--text-muted)]">
                  Paste any supported URL above and click Fetch Media.
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
