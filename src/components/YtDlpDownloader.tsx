import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  Film,
  KeyRound,
  Link2,
  Loader2,
  Music,
  RefreshCw,
  Settings2,
  Sliders,
  Trash2,
  Upload,
  WifiOff,
  XCircle,
} from "lucide-react";
import {
  AUDIO_PRESETS,
  BackendProxyError,
  clearSessionCookies,
  type CliFlags,
  type CookiesMode,
  type DownloadCategory,
  type DownloaderCredentials,
  type DownloadProgress,
  detectPlatform,
  fetchMediaMetadata,
  getYtDlpStatus,
  isProbablyMediaUrl,
  type MediaMetadata,
  type MediaSearchResult,
  type QualityPreset,
  searchMediaQueries,
  startMediaDownload,
  uploadSessionCookies,
  VIDEO_PRESETS,
  type YtDlpStatus,
} from "../services/ytDlpService";

const SAMPLE_URLS = [
  { label: "Vimeo 4K", url: "https://vimeo.com/1084537" },
  { label: "YouTube Clip", url: "https://www.youtube.com/watch?v=jNQXAC9IVRw" },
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

  const [cookieSessionId, setCookieSessionId] = useState<string | null>(null);
  const [cookieStatus, setCookieStatus] = useState<string>("");
  const [cookiesInput, setCookiesInput] = useState<string>("");
  const [cookiesMode, setCookiesMode] = useState<CookiesMode>("auto");
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [engineStatus, setEngineStatus] = useState<YtDlpStatus | null>(null);
  const [retryingStatus, setRetryingStatus] = useState(false);
  const [fallbackBanner, setFallbackBanner] = useState<string | null>(null);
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
  const [searchResults, setSearchResults] = useState<MediaSearchResult[]>([]);
  const [thumbFailed, setThumbFailed] = useState(false);

  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const [downloading, setDownloading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const refreshEngineStatus = async () => {
    setRetryingStatus(true);
    try {
      const next = await getYtDlpStatus();
      setEngineStatus(next);
      if (next.available) {
        setFallbackBanner(null);
      }
    } finally {
      setRetryingStatus(false);
    }
  };

  useEffect(() => {
    refreshEngineStatus();
  }, []);

  const detectedPlatform = useMemo(() => detectPlatform(urlInput), [urlInput]);
  const activePreset =
    activeTab === "audio" ? selectedAudioPreset : selectedVideoPreset;

  const credentials: DownloaderCredentials = useMemo(
    () => ({
      cookieSessionId,
      cookiesInput: cookiesInput.trim() || undefined,
      cookiesMode,
    }),
    [cookieSessionId, cookiesInput, cookiesMode]
  );

  const hasActiveCredentials = Boolean(cookieSessionId || cookiesInput.trim());

  const handleFetchMedia = async (targetInput?: string) => {
    const rawQuery = (targetInput ?? urlInput).trim();
    if (!rawQuery) {
      setFetchError(
        "Enter a video/song name to search or paste a URL from YouTube, Vimeo, TikTok, Instagram, X, or SoundCloud."
      );
      return;
    }
    setFetchError("");
    setThumbFailed(false);
    setProgress(null);
    setFetching(true);

    try {
      if (!isProbablyMediaUrl(rawQuery)) {
        const searchRes = await searchMediaQueries(rawQuery);
        setSearchResults(searchRes.results);
        if (searchRes.fromFallback) {
          setFallbackBanner(
            searchRes.fallbackReason ||
              "Media proxy unavailable. Showing results from public fallback search."
          );
          setEngineStatus((prev) =>
            prev?.available === false
              ? prev
              : {
                  available: false,
                  unreachable: true,
                  error: searchRes.fallbackReason,
                }
          );
        } else {
          setFallbackBanner(null);
        }
        if (searchRes.results.length === 0) {
          setFetchError(
            `No media results found for "${rawQuery}". Try another keyword or paste a direct URL.`
          );
        }
        return;
      }

      const normalizedUrl = /^https?:\/\//i.test(rawQuery)
        ? rawQuery
        : `https://${rawQuery}`;
      setSearchResults([]);
      const data = await fetchMediaMetadata(normalizedUrl, credentials);
      setMetadata(data);
      if (data.isFallback) {
        setFallbackBanner(
          data.fallbackReason ||
            "Media proxy unreachable. Displaying public fallback metadata preview."
        );
        setEngineStatus((prev) =>
          prev?.available === false
            ? prev
            : {
                available: false,
                unreachable: true,
                error: data.fallbackReason,
              }
        );
      } else {
        setFallbackBanner(null);
      }
      if (data.authRequired && !hasActiveCredentials) {
        setSettingsOpen(true);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Could not inspect media query or URL.";
      setFetchError(msg);
      if (err instanceof BackendProxyError && err.unreachable) {
        setEngineStatus({
          available: false,
          unreachable: true,
          statusCode: err.statusCode,
          error: err.message,
        });
        setFallbackBanner(err.message);
      }
      if (/cookie|session|restricted/i.test(msg)) {
        setSettingsOpen(true);
      }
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
          credentials,
        },
        (next) => setProgress(next),
        controller.signal
      );
    } catch (err: unknown) {
      if ((err as Error).message !== "Download cancelled") {
        const msg = err instanceof Error ? err.message : "Download failed.";
        setFetchError(msg);
        if (err instanceof BackendProxyError && err.unreachable) {
          setEngineStatus({
            available: false,
            unreachable: true,
            statusCode: err.statusCode,
            error: err.message,
          });
          setFallbackBanner(err.message);
        }
        if (/cookie|session|restricted|403/i.test(msg)) {
          setSettingsOpen(true);
        }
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

  const handleCookiesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFetchError("");
    try {
      const text = await file.text();
      const sid = await uploadSessionCookies(text);
      setCookieSessionId(sid);
      setCookieStatus(`Loaded ${file.name}`);
      if (urlInput.trim()) {
        const nextCreds: DownloaderCredentials = {
          cookieSessionId: sid,
          cookiesInput: cookiesInput.trim() || undefined,
          cookiesMode,
        };
        setFetching(true);
        try {
          const data = await fetchMediaMetadata(urlInput.trim(), nextCreds);
          setMetadata(data);
        } finally {
          setFetching(false);
        }
      }
    } catch (err: unknown) {
      setFetchError(
        err instanceof Error ? err.message : "Could not load cookies file."
      );
    } finally {
      e.target.value = "";
    }
  };

  const handleClearCookies = async () => {
    if (cookieSessionId) {
      await clearSessionCookies(cookieSessionId);
      setCookieSessionId(null);
      setCookieStatus("");
    }
    setCookiesInput("");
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
      className="border-y border-[var(--border-subtle)] bg-transparent py-20 transition-colors duration-200"
    >
      <div className="mx-auto max-w-[1200px] px-6">
        <motion.div
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
        >
          <div className="max-w-2xl space-y-2.5">
            <p className="text-sm font-semibold text-[#0284C7] dark:text-[#38BDF8]">
              02. 4K Media Studio
            </p>
            <h2 className="font-display-vice text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl text-balance">
              Free video downloader tools &amp; lossless audio
            </h2>
            <p className="text-base text-[var(--text-secondary)]">
              Free video downloader tools that search or inspect video and audio platforms
              and deliver clean muxed MP4, MP3, FLAC, or WAV files.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium font-mono tabular-nums ${
                engineStatus?.available
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : engineStatus === null
                    ? "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]"
                    : "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200"
              }`}
            >
              {engineStatus?.available
                ? `Media Engine v${engineStatus.version} · Ready`
                : engineStatus === null
                  ? "Checking media engine..."
                  : `Proxy Offline${engineStatus.statusCode ? ` (${engineStatus.statusCode})` : ""} · Fallback Mode`}
            </span>
            {engineStatus && !engineStatus.available && (
              <button
                type="button"
                onClick={refreshEngineStatus}
                disabled={retryingStatus}
                title="Retry media backend connection"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface)] disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw
                  className={`h-3 w-3 ${retryingStatus ? "animate-spin" : ""}`}
                />
                Retry
              </button>
            )}
          </div>
        </motion.div>

        {/* Main Downloader Workstation Card */}
        <motion.div
          initial={{ opacity: 0, y: 26, scale: 0.985 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
          className="vice-gradient-border mt-10 rounded-3xl border liquid-glass p-6 sm:p-8"
        >
          {/* Search / URL Input Bar */}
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
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Search song/video name or paste YouTube, Vimeo, SoundCloud link..."
                aria-label="Media search query or URL"
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] py-3.5 pl-11 pr-32 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#0284C7] focus:bg-[var(--bg-surface)] focus:outline-none"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-white dark:text-slate-950">
                {isProbablyMediaUrl(urlInput) ? detectedPlatform : "Search"}
              </span>
            </div>

            <button
              type="submit"
              disabled={fetching}
              className="vice-gradient-btn inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-transform duration-150 hover:-translate-y-0.5 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {fetching && <Loader2 className="h-4 w-4 animate-spin" />}
              {fetching
                ? isProbablyMediaUrl(urlInput)
                  ? "Inspecting..."
                  : "Searching..."
                : isProbablyMediaUrl(urlInput)
                  ? "Fetch Media"
                  : "Search Media"}
            </button>
          </form>

          {/* Quick Platform Sample Links & Settings Panel Trigger */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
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

            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-expanded={settingsOpen}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
                settingsOpen || hasActiveCredentials
                  ? "border-[#0284C7]/60 bg-sky-50/70 text-[#0284C7] dark:bg-sky-950/50 dark:text-[#38BDF8]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span>
                {hasActiveCredentials ? "Cookies Active" : "Cookies & Settings"}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  settingsOpen ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>

          {/* Dedicated Credentials & Cookies Settings Panel */}
          {settingsOpen && (
            <div className="mt-4 rounded-2xl border liquid-glass-subtle p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#38BDF8]" />
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      Credentials &amp; Cookies Settings (Optional)
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      Provide an HTTP Cookie string, Netscape cookie text, or a server file
                      path to authenticate protected streams.
                    </p>
                  </div>
                </div>

                {hasActiveCredentials && (
                  <button
                    type="button"
                    onClick={handleClearCookies}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear Credentials
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-8 space-y-1.5">
                  <label
                    htmlFor="downloader-cookies-input"
                    className="block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    Cookies String or File Path
                  </label>
                  <textarea
                    id="downloader-cookies-input"
                    rows={3}
                    value={cookiesInput}
                    onChange={(e) => setCookiesInput(e.target.value)}
                    placeholder="Paste Cookie header (e.g. SID=...; HSID=...), Netscape cookies.txt text, or path (/path/to/cookies.txt)"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#0284C7] focus:outline-none"
                  />
                </div>

                <div className="lg:col-span-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-[var(--text-secondary)]">
                      Backend Delivery Mode
                    </span>
                    <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
                      {(
                        [
                          { id: "auto", label: "Auto" },
                          { id: "header", label: "Header" },
                          { id: "file", label: "File" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setCookiesMode(opt.id)}
                          className={`rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            cookiesMode === opt.id
                              ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                    <span className="truncate text-[11px] text-[var(--text-muted)]">
                      {cookieSessionId ? cookieStatus : "Or upload cookies.txt"}
                    </span>
                    <label className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      {cookieSessionId ? "Replace" : "Upload"}
                      <input
                        type="file"
                        accept=".txt,text/plain"
                        onChange={handleCookiesUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {(engineStatus && !engineStatus.available) || fallbackBanner ? (
            <div
              role="status"
              className="mt-4 flex flex-col gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/90 p-4 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/45 dark:text-amber-100 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                {engineStatus?.unreachable ? (
                  <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                )}
                <div className="space-y-1">
                  <p className="font-semibold">
                    Media Backend Server Unreachable — Fallback Preview Mode Active
                  </p>
                  <p className="leading-relaxed opacity-90">
                    {fallbackBanner ||
                      engineStatus?.error ||
                      "The media backend proxy could not be reached."}
                    {" "}Keyword search and metadata inspection use public fallback previews; full MP4/FLAC file downloads require the live backend server.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={refreshEngineStatus}
                disabled={retryingStatus}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-amber-400/70 bg-white/80 px-3.5 py-2 text-xs font-semibold text-amber-950 hover:bg-white dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-100 dark:hover:bg-amber-900 disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${retryingStatus ? "animate-spin" : ""}`}
                />
                {retryingStatus ? "Checking..." : "Retry Server"}
              </button>
            </div>
          ) : null}

          {fetchError && (
            <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
              {fetchError}
            </p>
          )}

          {searchResults.length > 0 && (
            <div className="mt-5 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="font-semibold text-[var(--text-primary)]">
                  Search Results ({searchResults.length}) — click any item to load &amp; download
                </span>
                <button
                  type="button"
                  onClick={() => setSearchResults([])}
                  className="hover:underline cursor-pointer"
                >
                  Clear
                </button>
              </div>
              <div className="grid max-h-72 grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                {searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setUrlInput(item.url);
                      handleFetchMedia(item.url);
                    }}
                    className="liquid-glass-subtle flex items-center gap-3 rounded-2xl border p-2.5 text-left transition-all hover:border-[#0284C7] cursor-pointer"
                  >
                    {item.thumbnailUrl ? (
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-14 w-24 shrink-0 rounded-xl object-cover bg-slate-900"
                      />
                    ) : (
                      <div className="flex h-14 w-24 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-[10px] font-bold text-white">
                        {item.platform}
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="line-clamp-2 text-xs font-semibold leading-snug text-[var(--text-primary)]">
                        {item.title}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        {item.creator} · {item.duration}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Split Controls & Live Preview */}
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left 7 Cols: Format Tabs + Quality Presets + Preferences */}
            <div className="lg:col-span-7 space-y-6">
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
                              ? "border-[#FF2A85] bg-pink-500/15 dark:bg-pink-500/20 backdrop-blur-md shadow-xs"
                              : "liquid-glass-subtle"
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
                <div className="space-y-4">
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
                              ? "border-[#0284C7] bg-sky-500/15 dark:bg-sky-500/20 backdrop-blur-md"
                              : "liquid-glass-subtle"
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

                  {/* Unified Trigger to Cookies & Settings Panel */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border liquid-glass-subtle p-3.5">
                    <div className="flex items-start gap-2.5">
                      <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#38BDF8]" />
                      <div>
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          Credentials &amp; Cookies Authentication
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {hasActiveCredentials
                            ? `Active (${cookieSessionId ? cookieStatus : `${cookiesMode.toUpperCase()} mode`})`
                            : "Configure an optional Cookie string, server path, or Netscape cookies file."}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSettingsOpen((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                    >
                      <Settings2 className="h-3.5 w-3.5" />
                      {settingsOpen ? "Hide Settings" : "Open Settings"}
                    </button>
                  </div>
                </div>
              )}

              {/* Active Output Summary Card */}
              <div className="rounded-2xl border liquid-glass-subtle p-4">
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
                    hasActiveCredentials ? "Session Auth Active" : null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "Standard stream capture"}
                </p>
              </div>
            </div>

            {/* Right 5 Cols: Live Metadata Preview & Download Progress */}
            <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border liquid-glass-subtle p-5">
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

                  {metadata.authRequired && !hasActiveCredentials && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/50 dark:text-amber-200">
                      Metadata loaded. YouTube streams from cloud servers require browser
                      session cookies —{" "}
                      <button
                        type="button"
                        onClick={() => setSettingsOpen(true)}
                        className="font-semibold underline cursor-pointer"
                      >
                        open Cookies &amp; Settings
                      </button>{" "}
                      before downloading.
                    </div>
                  )}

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
                    <div className="space-y-2 rounded-xl border liquid-glass-subtle p-3.5">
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
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center gap-2.5">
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

                    {metadata.isFallback && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[11px] text-[var(--text-muted)]">
                        <span>Preview loaded via fallback while server is offline.</span>
                        <a
                          href={metadata.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8]"
                        >
                          Open Source
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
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
