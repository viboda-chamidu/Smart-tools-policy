import express from "express";
import fs from "fs";
import os from "os";
import path from "path";
import { execFile, spawn } from "child_process";
import { promisify } from "util";
import { fileURLToPath } from "url";
import YTDlpWrapModule, { type Progress } from "yt-dlp-wrap";

const execFileAsync = promisify(execFile);

const YTDlpWrap =
  (YTDlpWrapModule as unknown as { default?: typeof YTDlpWrapModule }).default ??
  YTDlpWrapModule;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const YTDLP_BIN_LOCAL = path.resolve(__dirname, "..", "bin", "yt-dlp");
const YTDLP_TMP_DIR = path.join(os.tmpdir(), "smart-tools-ytdlp");
const COOKIES_TMP_DIR = path.join(os.tmpdir(), "smart-tools-cookies");

fs.mkdirSync(YTDLP_TMP_DIR, { recursive: true });
fs.mkdirSync(COOKIES_TMP_DIR, { recursive: true });

let cachedWrapper: InstanceType<typeof YTDlpWrap> | null = null;
const sessionCookieFiles = new Map<string, { filePath: string; createdAt: number }>();

async function getYtDlpWrapper(): Promise<InstanceType<typeof YTDlpWrap>> {
  if (cachedWrapper) return cachedWrapper;

  if (!fs.existsSync(YTDLP_BIN_LOCAL)) {
    fs.mkdirSync(path.dirname(YTDLP_BIN_LOCAL), { recursive: true });
    await YTDlpWrap.downloadFromGithub(YTDLP_BIN_LOCAL);
    fs.chmodSync(YTDLP_BIN_LOCAL, 0o755);
  }

  cachedWrapper = new YTDlpWrap(YTDLP_BIN_LOCAL);
  return cachedWrapper;
}

interface ResolvedCredentialArgs {
  args: string[];
  cleanupPath?: string;
}

/**
 * Resolves optional user credentials (session file ID, Netscape cookies string,
 * server file path, or HTTP Cookie header string) into yt-dlp arguments.
 */
function resolveCredentialArgs(options: {
  sessionId?: unknown;
  cookiesInput?: unknown;
  cookiesMode?: unknown;
  headerCookies?: unknown;
}): ResolvedCredentialArgs {
  const { sessionId, cookiesInput, cookiesMode, headerCookies } = options;

  // 1. Check uploaded cookies.txt session ID
  if (typeof sessionId === "string" && sessionCookieFiles.has(sessionId)) {
    const entry = sessionCookieFiles.get(sessionId)!;
    if (fs.existsSync(entry.filePath)) {
      return { args: ["--cookies", entry.filePath] };
    }
  }

  // 2. Check inline cookies string, path, or X-Media-Cookies header
  const rawValue =
    typeof cookiesInput === "string" && cookiesInput.trim()
      ? cookiesInput.trim()
      : typeof headerCookies === "string" && headerCookies.trim()
        ? headerCookies.trim()
        : "";

  if (rawValue) {
    const mode =
      cookiesMode === "header" || cookiesMode === "file" ? cookiesMode : "auto";

    // Explicit cookie-file path or auto-detected existing file path
    const looksLikePath =
      !rawValue.includes("\n") &&
      !rawValue.includes(";") &&
      (rawValue.startsWith("/") || rawValue.startsWith("./") || rawValue.endsWith(".txt"));

    if (mode === "file" || (mode === "auto" && looksLikePath)) {
      const resolvedPath = path.resolve(rawValue);
      if (fs.existsSync(resolvedPath)) {
        return { args: ["--cookies", resolvedPath] };
      }
      // If user explicitly chose file mode or pasted Netscape multi-line text, write temp file
      if (rawValue.includes("\n") || rawValue.includes("\t")) {
        const tempPath = path.join(
          COOKIES_TMP_DIR,
          `inline_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.txt`
        );
        fs.writeFileSync(tempPath, rawValue, { encoding: "utf8", mode: 0o600 });
        return { args: ["--cookies", tempPath], cleanupPath: tempPath };
      }
    }

    // Netscape multi-line cookies string in auto mode
    if (
      mode === "auto" &&
      (rawValue.includes("# Netscape") || (rawValue.includes("\n") && rawValue.includes("\t")))
    ) {
      const tempPath = path.join(
        COOKIES_TMP_DIR,
        `netscape_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.txt`
      );
      fs.writeFileSync(tempPath, rawValue, { encoding: "utf8", mode: 0o600 });
      return { args: ["--cookies", tempPath], cleanupPath: tempPath };
    }

    // Standard HTTP Cookie header string (e.g. "SID=...; HSID=...; CONSENT=...")
    const sanitizedHeader = rawValue.replace(/[\r\n]+/g, " ").trim();
    return { args: ["--add-header", `Cookie:${sanitizedHeader}`] };
  }

  // 3. Fallback to server env path if configured
  const envPath = process.env.YTDLP_COOKIES_PATH?.trim();
  if (envPath && fs.existsSync(envPath)) {
    return { args: ["--cookies", envPath] };
  }

  return { args: [] };
}

function isYouTubeBotBlockError(raw: string, url = ""): boolean {
  const lower = raw.toLowerCase();
  if (
    lower.includes("sign in to confirm you’re not a bot") ||
    lower.includes("sign in to confirm you're not a bot")
  ) {
    return true;
  }
  const isYt = Boolean(url && extractYouTubeId(url));
  return isYt && (lower.includes("use --cookies") || lower.includes("login_required"));
}

function sanitizeMediaError(raw: string, url = ""): string {
  if (isYouTubeBotBlockError(raw, url)) {
    return "YouTube restricted direct stream access for this video. Try again or add session cookies in Cookies & Settings for age-restricted/private videos.";
  }
  const errorLine = raw
    .split("\n")
    .find((l) => l.includes("ERROR:"))
    ?.replace(/^.*ERROR:\s*/i, "");
  return (errorLine || raw).replace(/https?:\/\/github\.com\/yt-dlp\/\S+/gi, "").trim();
}

function validateHttpUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function extractYouTubeId(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    if (u.hostname.includes("youtu.be")) {
      return u.pathname.replace(/^\//, "").split("/")[0] || null;
    }
    if (u.hostname.includes("youtube.com")) {
      if (u.searchParams.get("v")) return u.searchParams.get("v");
      const parts = u.pathname.split("/").filter(Boolean);
      if (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") {
        return parts[1] || null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

const PIPED_API_MIRRORS = [
  "https://api.piped.private.coffee",
  "https://pipedapi.kavin.rocks",
  "https://pipedapi.leptons.xyz",
  "https://pipedapi.adminforge.de",
  "https://api.piped.yt",
];

interface PipedStreamItem {
  url: string;
  format?: string;
  quality?: string;
  mimeType?: string;
  videoOnly?: boolean;
  bitrate?: number;
  contentLength?: number;
}

interface PipedStreamsResponse {
  title?: string;
  uploader?: string;
  uploadDate?: string;
  duration?: number;
  views?: number;
  thumbnailUrl?: string;
  videoStreams?: PipedStreamItem[];
  audioStreams?: PipedStreamItem[];
  error?: string;
  message?: string;
}

function extractClenFromStreamUrl(streamUrl?: string): number | null {
  if (!streamUrl) return null;
  try {
    const u = new URL(streamUrl);
    const clen = Number(u.searchParams.get("clen"));
    if (Number.isFinite(clen) && clen > 0) return clen;
  } catch {
    // Ignore invalid URL
  }
  return null;
}

function parseQualityHeight(quality?: string): number {
  if (!quality) return 0;
  const match = quality.match(/(\d{3,4})p/i);
  return match ? Number(match[1]) : 0;
}

function sanitizeOutputBasename(rawTitle: string, restrictFilenames?: boolean): string {
  let clean = rawTitle.replace(/[\\/:*?"<>|\r\n\t]+/g, " ").trim();
  if (restrictFilenames) {
    clean = clean
      .normalize("NFKD")
      .replace(/[^\x20-\x7E]/g, "")
      .replace(/[^A-Za-z0-9._-]+/g, "_")
      .replace(/^_+|_+$/g, "");
  }
  clean = clean.slice(0, 80).trim();
  return clean || "smart_tools_media";
}

async function fetchPipedStreams(
  videoId: string,
  signal?: AbortSignal
): Promise<PipedStreamsResponse | null> {
  for (const base of PIPED_API_MIRRORS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);
    const onParentAbort = () => controller.abort();
    signal?.addEventListener("abort", onParentAbort, { once: true });

    try {
      const res = await fetch(`${base}/streams/${encodeURIComponent(videoId)}`, {
        headers: {
          "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36",
          Accept: "application/json",
        },
        signal: controller.signal,
      });
      if (!res.ok) continue;
      const data = (await res.json()) as PipedStreamsResponse;
      const hasStreams =
        (Array.isArray(data.videoStreams) && data.videoStreams.length > 0) ||
        (Array.isArray(data.audioStreams) && data.audioStreams.length > 0);
      if (hasStreams && !data.error) {
        return data;
      }
    } catch {
      // Try next mirror
    } finally {
      clearTimeout(timeoutId);
      signal?.removeEventListener("abort", onParentAbort);
    }
  }
  return null;
}

async function fetchYouTubeViaPipedMetadata(validUrl: string) {
  const videoId = extractYouTubeId(validUrl);
  if (!videoId) return null;

  const piped = await fetchPipedStreams(videoId);
  if (!piped) return null;

  const videoStreams = piped.videoStreams ?? [];
  const audioStreams = piped.audioStreams ?? [];
  const primaryStream =
    videoStreams.find(
      (s) =>
        !s.videoOnly &&
        s.quality !== "LBRY" &&
        (s.format === "MPEG_4" || s.format === "MP4")
    ) ??
    videoStreams.find((s) => s.quality !== "LBRY") ??
    videoStreams[0] ??
    audioStreams[0];

  const validContentLen =
    typeof primaryStream?.contentLength === "number" && primaryStream.contentLength > 0
      ? primaryStream.contentLength
      : null;
  const clenBytes = validContentLen ?? extractClenFromStreamUrl(primaryStream?.url);

  const rawUploadDate =
    typeof piped.uploadDate === "string" ? piped.uploadDate.trim() : "";
  const formattedDate = /^\d{4}-\d{2}-\d{2}/.test(rawUploadDate)
    ? rawUploadDate.slice(0, 10)
    : rawUploadDate || "YouTube";

  return {
    id: videoId,
    url: validUrl,
    platform: "YouTube",
    title: piped.title || "YouTube Video",
    creator: piped.uploader || "YouTube Creator",
    duration: formatDuration(piped.duration),
    views:
      typeof piped.views === "number"
        ? `${piped.views.toLocaleString()} views`
        : "Stream Ready",
    publishedAt: formattedDate,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    estimatedSourceMb: clenBytes
      ? Number((clenBytes / (1024 * 1024)).toFixed(1))
      : null,
    authRequired: false,
    isDemoMode: false,
  };
}

async function fetchYouTubeOEmbedFallback(validUrl: string) {
  const videoId = extractYouTubeId(validUrl);
  if (!videoId) return null;

  const res = await fetch(
    `https://www.youtube.com/oembed?url=${encodeURIComponent(validUrl)}&format=json`
  );
  if (!res.ok) return null;

  const data = (await res.json()) as {
    title?: string;
    author_name?: string;
    thumbnail_url?: string;
  };

  return {
    id: videoId,
    url: validUrl,
    platform: "YouTube",
    title: data.title || "YouTube Video",
    creator: data.author_name || "YouTube Creator",
    duration: "Live Stream",
    views: "Metadata verified",
    publishedAt: "YouTube",
    thumbnailUrl:
      data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    estimatedSourceMb: null,
    authRequired: true,
    isDemoMode: false,
  };
}

async function fetchVimeoOEmbedFallback(validUrl: string) {
  try {
    const u = new URL(validUrl);
    if (!u.hostname.toLowerCase().includes("vimeo.com")) return null;
    const res = await fetch(
      `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(validUrl)}`,
      { signal: AbortSignal.timeout(7000) }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      video_id?: number | string;
      title?: string;
      author_name?: string;
      duration?: number;
      thumbnail_url?: string;
    };
    return {
      id: String(data.video_id || `vimeo_${Date.now()}`),
      url: validUrl,
      platform: "Vimeo",
      title: data.title || "Vimeo Video",
      creator: data.author_name || "Vimeo Creator",
      duration: formatDuration(data.duration),
      views: "Stream Ready",
      publishedAt: "Vimeo",
      thumbnailUrl: data.thumbnail_url || "",
      estimatedSourceMb: null,
      authRequired: false,
      isDemoMode: false,
    };
  } catch {
    return null;
  }
}

interface MediaSearchResultItem {
  id: string;
  url: string;
  title: string;
  creator: string;
  duration: string;
  views: string;
  platform: string;
  thumbnailUrl: string;
}

async function runYtDlpFlatSearch(
  rawQuery: string,
  limit = 8
): Promise<MediaSearchResultItem[]> {
  await getYtDlpWrapper();
  const safeQuery = rawQuery.replace(/[\r\n\0]+/g, " ").replace(/^-+/, "").trim().slice(0, 120);
  if (!safeQuery) return [];

  const runFlat = async (
    prefix: "ytsearch" | "scsearch",
    platformLabel: string
  ): Promise<MediaSearchResultItem[]> => {
    try {
      const { stdout } = await execFileAsync(
        YTDLP_BIN_LOCAL,
        [
          "--flat-playlist",
          "--dump-single-json",
          "--no-warnings",
          `${prefix}${limit}:${safeQuery}`,
        ],
        {
          timeout: 15000,
          maxBuffer: 4 * 1024 * 1024,
        }
      );
      const parsed = JSON.parse(stdout || "{}") as {
        entries?: Array<{
          id?: string;
          url?: string;
          webpage_url?: string;
          title?: string;
          uploader?: string;
          channel?: string;
          duration?: number;
          duration_string?: string;
          view_count?: number;
          thumbnail?: string;
          thumbnails?: Array<{ url?: string }>;
        }>;
      };
      const entries = Array.isArray(parsed.entries) ? parsed.entries : [];
      return entries
        .map((e): MediaSearchResultItem | null => {
          const itemUrl =
            e.webpage_url ||
            e.url ||
            (prefix === "ytsearch" && e.id
              ? `https://www.youtube.com/watch?v=${e.id}`
              : "");
          if (!itemUrl || !e.title) return null;
          const thumbList = Array.isArray(e.thumbnails) ? e.thumbnails : [];
          const bestThumb =
            e.thumbnail ||
            thumbList[thumbList.length - 1]?.url ||
            (prefix === "ytsearch" && e.id
              ? `https://i.ytimg.com/vi/${e.id}/hqdefault.jpg`
              : "");
          return {
            id: e.id || itemUrl,
            url: itemUrl,
            title: e.title,
            creator: e.channel || e.uploader || platformLabel,
            duration: e.duration_string || formatDuration(e.duration),
            views:
              typeof e.view_count === "number"
                ? `${e.view_count.toLocaleString()} views`
                : "Stream Ready",
            platform: platformLabel,
            thumbnailUrl: bestThumb,
          };
        })
        .filter((x): x is MediaSearchResultItem => x !== null);
    } catch {
      return [];
    }
  };

  const ytResults = await runFlat("ytsearch", "YouTube");
  if (ytResults.length > 0) return ytResults;
  return await runFlat("scsearch", "SoundCloud");
}

function detectPlatformServer(rawUrl: string): string {
  const lower = rawUrl.toLowerCase();
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) return "YouTube";
  if (lower.includes("tiktok.com")) return "TikTok";
  if (lower.includes("instagram.com")) return "Instagram";
  if (lower.includes("twitter.com") || lower.includes("x.com")) return "X / Twitter";
  if (lower.includes("soundcloud.com")) return "SoundCloud";
  if (lower.includes("vimeo.com")) return "Vimeo";
  return "Web Media";
}

function formatDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds)) return "00:00";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function parseSizeToMb(sizeStr?: string): number {
  if (!sizeStr) return 0;
  const match = sizeStr.match(/(\d+(?:\.\d+)?)\s*([KMG]?i?B)/i);
  if (!match) return 0;
  const n = parseFloat(match[1]);
  if (!Number.isFinite(n)) return 0;
  const u = match[2].toLowerCase();
  if (u.startsWith("gi")) return Number((n * 1024).toFixed(1));
  if (u.startsWith("mi")) return Number(n.toFixed(1));
  if (u.startsWith("ki")) return Number((n / 1024).toFixed(1));
  if (u.startsWith("g")) return Number((n * 1000).toFixed(1));
  if (u.startsWith("m")) return Number(n.toFixed(1));
  if (u.startsWith("k")) return Number((n / 1000).toFixed(1));
  return Number((n / (1024 * 1024)).toFixed(1));
}

function parseEtaToSeconds(etaStr?: string): number {
  if (!etaStr) return 0;
  const parts = etaStr.split(":").map(Number);
  if (parts.some(Number.isNaN)) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return parts[0] || 0;
}

const PRESET_ARGS_MAP: Record<string, { args: string[]; container: string }> = {
  "4k-mp4": {
    args: [
      "-f",
      "bv*[height<=2160][ext=mp4]+ba[ext=m4a]/b[height<=2160][ext=mp4]/bv*+ba/b",
      "--merge-output-format",
      "mp4",
    ],
    container: "MP4",
  },
  "1080p-mp4": {
    args: [
      "-f",
      "bv*[height<=1080][ext=mp4]+ba[ext=m4a]/b[height<=1080][ext=mp4]/bv*[height<=1080]+ba/b",
      "--merge-output-format",
      "mp4",
    ],
    container: "MP4",
  },
  "720p-mp4": {
    args: [
      "-f",
      "bv*[height<=720][ext=mp4]+ba[ext=m4a]/b[height<=720][ext=mp4]/bv*[height<=720]+ba/b",
      "--merge-output-format",
      "mp4",
    ],
    container: "MP4",
  },
  "mp3-320": {
    args: ["-x", "--audio-format", "mp3", "--audio-quality", "0"],
    container: "MP3",
  },
  "flac-lossless": {
    args: ["-x", "--audio-format", "flac"],
    container: "FLAC",
  },
  "wav-studio": {
    args: ["-x", "--audio-format", "wav"],
    container: "WAV",
  },
};

export interface DownloadJob {
  id: string;
  url: string;
  presetId: string;
  container: string;
  percent: number;
  speedMbps: number;
  etaSeconds: number;
  downloadedMb: number;
  totalMb: number;
  stage: "resolving" | "downloading" | "muxing" | "complete" | "error" | "cancelled";
  error?: string;
  filePath?: string;
  filename?: string;
  dirPath: string;
  createdAt: number;
  abortController?: AbortController;
  listeners: Set<(job: DownloadJob) => void>;
}

const downloadJobs = new Map<string, DownloadJob>();

function notifyJobListeners(job: DownloadJob) {
  for (const listener of job.listeners) {
    listener(job);
  }
}

function serializeJob(job: DownloadJob) {
  return {
    id: job.id,
    percent: job.percent,
    speedMbps: job.speedMbps,
    etaSeconds: job.etaSeconds,
    downloadedMb: job.downloadedMb,
    totalMb: job.totalMb,
    stage: job.stage,
    error: job.error,
    filename: job.filename,
    downloadUrl: job.stage === "complete" ? `/api/ytdlp/file/${job.id}` : undefined,
  };
}

setInterval(() => {
  const cutoff = Date.now() - 20 * 60 * 1000;
  for (const [jobId, job] of downloadJobs.entries()) {
    if (job.createdAt < cutoff && job.stage !== "downloading" && job.stage !== "muxing") {
      try {
        fs.rmSync(job.dirPath, { recursive: true, force: true });
      } catch {
        // Ignore cleanup errors
      }
      downloadJobs.delete(jobId);
    }
  }
  for (const [sid, entry] of sessionCookieFiles.entries()) {
    if (entry.createdAt < cutoff * 3) {
      try {
        fs.rmSync(entry.filePath, { force: true });
      } catch {
        // Ignore
      }
      sessionCookieFiles.delete(sid);
    }
  }
}, 5 * 60 * 1000).unref();

export function createYtDlpRouter(): express.Router {
  const router = express.Router();

  router.get("/status", async (_req, res) => {
    try {
      const wrapper = await getYtDlpWrapper();
      const version = (await wrapper.getVersion()).trim();
      return res.json({
        available: true,
        version,
        wrapper: "yt-dlp-wrap",
        source: "github.com/yt-dlp/yt-dlp",
      });
    } catch (err: unknown) {
      return res.status(500).json({
        available: false,
        error: err instanceof Error ? err.message : "Media wrapper unavailable",
      });
    }
  });

  router.post("/session-cookies", (req, res) => {
    const rawCookies =
      typeof req.body?.cookiesText === "string" ? req.body.cookiesText.trim() : "";
    if (!rawCookies || rawCookies.length > 512 * 1024) {
      return res.status(400).json({
        error: "Provide a valid Netscape cookies.txt payload (under 512 KB).",
      });
    }

    const sessionId = `ck_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const cookiePath = path.join(COOKIES_TMP_DIR, `${sessionId}.txt`);
    fs.writeFileSync(cookiePath, rawCookies, { encoding: "utf8", mode: 0o600 });
    sessionCookieFiles.set(sessionId, { filePath: cookiePath, createdAt: Date.now() });

    return res.json({ sessionId });
  });

  router.delete("/session-cookies/:sessionId", (req, res) => {
    const sid = req.params.sessionId;
    const entry = sessionCookieFiles.get(sid);
    if (entry) {
      try {
        fs.rmSync(entry.filePath, { force: true });
      } catch {
        // Ignore
      }
      sessionCookieFiles.delete(sid);
    }
    return res.json({ cleared: true });
  });

  const handleInfo = async (
    rawUrl: unknown,
    credOptions: {
      sessionId?: unknown;
      cookiesInput?: unknown;
      cookiesMode?: unknown;
      headerCookies?: unknown;
    },
    res: express.Response
  ) => {
    const validUrl = validateHttpUrl(rawUrl);
    if (!validUrl) {
      return res.status(400).json({
        error: "Enter a valid http:// or https:// media URL.",
      });
    }

    const cred = resolveCredentialArgs(credOptions);

    try {
      const wrapper = await getYtDlpWrapper();
      const args = [validUrl, "--no-playlist", "--no-warnings", ...cred.args];

      const info = await wrapper.getVideoInfo(args);

      const viewCount =
        typeof info.view_count === "number"
          ? `${info.view_count.toLocaleString()} views`
          : typeof info.like_count === "number"
            ? `${info.like_count.toLocaleString()} likes`
            : "Stream Ready";

      const rawDate = typeof info.upload_date === "string" ? info.upload_date : "";
      const formattedDate =
        rawDate.length === 8
          ? `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`
          : "Live Metadata";

      const filesizeBytes =
        typeof info.filesize_approx === "number"
          ? info.filesize_approx
          : typeof info.filesize === "number"
            ? info.filesize
            : null;

      return res.json({
        id: info.id || `media_${Date.now()}`,
        url: validUrl,
        platform: info.extractor_key || detectPlatformServer(validUrl),
        title: info.title || "Untitled Media Stream",
        creator: info.uploader || info.channel || info.creator || "Unknown Creator",
        duration: info.duration_string || formatDuration(info.duration),
        views: viewCount,
        publishedAt: formattedDate,
        thumbnailUrl: info.thumbnail || "",
        estimatedSourceMb: filesizeBytes
          ? Number((filesizeBytes / (1024 * 1024)).toFixed(1))
          : null,
        authRequired: false,
        isDemoMode: false,
      });
    } catch (err: unknown) {
      const rawMsg =
        err instanceof Error ? err.message : "Failed to inspect media URL.";

      if (isYouTubeBotBlockError(rawMsg, validUrl) && extractYouTubeId(validUrl)) {
        const pipedMeta = await fetchYouTubeViaPipedMetadata(validUrl);
        if (pipedMeta) {
          return res.json(pipedMeta);
        }
        const fallback = await fetchYouTubeOEmbedFallback(validUrl);
        if (fallback) {
          return res.json(fallback);
        }
      }

      if (validUrl.toLowerCase().includes("vimeo.com")) {
        const vimeoFallback = await fetchVimeoOEmbedFallback(validUrl);
        if (vimeoFallback) {
          return res.json(vimeoFallback);
        }
      }

      const clean = sanitizeMediaError(rawMsg, validUrl);
      console.error("[/api/ytdlp/info] Error:", clean);
      return res.status(422).json({ error: clean });
    } finally {
      if (cred.cleanupPath) {
        try {
          fs.rmSync(cred.cleanupPath, { force: true });
        } catch {
          // Ignore
        }
      }
    }
  };

  router.post("/info", (req, res) =>
    handleInfo(
      req.body?.url,
      {
        sessionId: req.body?.cookieSessionId,
        cookiesInput: req.body?.cookiesInput,
        cookiesMode: req.body?.cookiesMode ?? req.headers["x-cookies-mode"],
        headerCookies: req.headers["x-media-cookies"],
      },
      res
    )
  );

  router.get("/v1/info", (req, res) =>
    handleInfo(
      req.query?.url,
      {
        sessionId: req.query?.cookieSessionId,
        cookiesInput: req.query?.cookiesInput,
        cookiesMode: req.query?.cookiesMode ?? req.headers["x-cookies-mode"],
        headerCookies: req.headers["x-media-cookies"],
      },
      res
    )
  );

  const handleSearch = async (rawQ: unknown, res: express.Response) => {
    const query = typeof rawQ === "string" ? rawQ.trim() : "";
    if (!query) {
      return res.status(400).json({ error: "Enter a video or song name to search." });
    }
    try {
      const results = await runYtDlpFlatSearch(query, 8);
      return res.json({ query, results });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Media search failed.";
      return res.status(500).json({ error: msg });
    }
  };

  router.post("/search", (req, res) => handleSearch(req.body?.query ?? req.body?.q, res));
  router.get("/v1/search", (req, res) => handleSearch(req.query?.q ?? req.query?.query, res));

  const handleCreateJob = async (req: express.Request, res: express.Response) => {
    const validUrl = validateHttpUrl(req.body?.url);
    if (!validUrl) {
      return res.status(400).json({ error: "Invalid media URL." });
    }

    const presetId =
      typeof req.body?.presetId === "string" && req.body.presetId in PRESET_ARGS_MAP
        ? req.body.presetId
        : "1080p-mp4";
    const preset = PRESET_ARGS_MAP[presetId];
    const flags = req.body?.flags ?? {};
    const cred = resolveCredentialArgs({
      sessionId: req.body?.cookieSessionId,
      cookiesInput: req.body?.cookiesInput,
      cookiesMode: req.body?.cookiesMode ?? req.headers["x-cookies-mode"],
      headerCookies: req.headers["x-media-cookies"],
    });

    const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const jobDir = path.join(YTDLP_TMP_DIR, jobId);
    fs.mkdirSync(jobDir, { recursive: true });

    const abortController = new AbortController();
    const job: DownloadJob = {
      id: jobId,
      url: validUrl,
      presetId,
      container: preset.container,
      percent: 4,
      speedMbps: 0,
      etaSeconds: 0,
      downloadedMb: 0,
      totalMb: 0,
      stage: "resolving",
      dirPath: jobDir,
      createdAt: Date.now(),
      abortController,
      listeners: new Set(),
    };
    downloadJobs.set(jobId, job);

    const args: string[] = [
      validUrl,
      "--no-playlist",
      "--no-warnings",
      ...preset.args,
      ...cred.args,
      "-o",
      path.join(jobDir, "%(title).80s.%(ext)s"),
    ];

    const isAudio = ["mp3-320", "flac-lossless", "wav-studio"].includes(presetId);
    if (flags.embedSubs && !isAudio) {
      args.push("--embed-subs", "--sub-langs", "en.*");
    }
    if (flags.embedThumbnail) {
      args.push("--embed-thumbnail");
    }
    if (flags.sponsorBlock) {
      args.push("--sponsorblock-remove", "all");
    }
    if (flags.addMetadata) {
      args.push("--add-metadata");
    }
    if (flags.restrictFilenames) {
      args.push("--restrict-filenames");
    }

    const cleanupInlineCookie = () => {
      if (cred.cleanupPath) {
        try {
          fs.rmSync(cred.cleanupPath, { force: true });
        } catch {
          // Ignore
        }
      }
    };

    const downloadStreamToFile = async (
      streamUrl: string,
      destPath: string,
      progressFloor: number,
      progressCeiling: number,
      fallbackBytes?: number | null
    ): Promise<void> => {
      const response = await fetch(streamUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36",
        },
        signal: abortController.signal,
      });
      if (!response.ok || !response.body) {
        throw new Error(`Stream relay returned HTTP ${response.status}`);
      }

      const headerLen = Number(response.headers.get("content-length"));
      const expectedBytes =
        Number.isFinite(headerLen) && headerLen > 0
          ? headerLen
          : fallbackBytes && fallbackBytes > 0
            ? fallbackBytes
            : 0;

      if (expectedBytes > 0) {
        job.totalMb = Number((expectedBytes / (1024 * 1024)).toFixed(1));
      }

      const writer = fs.createWriteStream(destPath);
      const reader = response.body.getReader();
      let receivedBytes = 0;
      const startedAt = Date.now();
      let lastEmit = 0;

      try {
        while (true) {
          if (job.stage === "cancelled") {
            throw new Error("Download cancelled");
          }
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            writer.write(Buffer.from(value));
            receivedBytes += value.byteLength;

            const now = Date.now();
            if (now - lastEmit >= 220) {
              lastEmit = now;
              const elapsedSec = Math.max(0.2, (now - startedAt) / 1000);
              const bytesPerSec = receivedBytes / elapsedSec;
              const downloadedMb = Number((receivedBytes / (1024 * 1024)).toFixed(1));
              const speedMbps = Number((bytesPerSec / (1024 * 1024)).toFixed(1));
              const ratio =
                expectedBytes > 0
                  ? Math.min(1, receivedBytes / expectedBytes)
                  : Math.min(0.9, downloadedMb / Math.max(downloadedMb + 5, 25));
              const pct = Math.min(
                progressCeiling,
                Math.round(progressFloor + ratio * (progressCeiling - progressFloor))
              );
              const remainingBytes =
                expectedBytes > receivedBytes ? expectedBytes - receivedBytes : 0;

              job.stage = "downloading";
              job.percent = pct;
              job.downloadedMb = downloadedMb;
              job.speedMbps = speedMbps;
              job.etaSeconds =
                bytesPerSec > 0 && remainingBytes > 0
                  ? Math.round(remainingBytes / bytesPerSec)
                  : 0;
              notifyJobListeners(job);
            }
          }
        }
      } finally {
        await new Promise<void>((resolve) => writer.end(() => resolve()));
      }
    };

    const runFfmpeg = (ffmpegArgs: string[]): Promise<void> =>
      new Promise((resolve, reject) => {
        const proc = spawn("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...ffmpegArgs], {
          signal: abortController.signal,
        });
        let stderr = "";
        proc.stderr.on("data", (chunk: Buffer) => {
          stderr += chunk.toString();
        });
        proc.on("error", reject);
        proc.on("close", (code) => {
          if (code === 0) resolve();
          else reject(new Error(stderr.trim() || `ffmpeg exited with code ${code}`));
        });
      });

    const getStreamSizeBytes = (s?: PipedStreamItem | null): number | null => {
      if (!s) return null;
      if (typeof s.contentLength === "number" && s.contentLength > 0) {
        return s.contentLength;
      }
      return extractClenFromStreamUrl(s.url);
    };

    const runYouTubePipedFallback = async (
      videoId: string
    ): Promise<{ ok: boolean; error?: string }> => {
      try {
        job.stage = "resolving";
        job.percent = Math.max(job.percent, 8);
        notifyJobListeners(job);

        const piped = await fetchPipedStreams(videoId, abortController.signal);
        if (!piped) {
          return { ok: false };
        }

        const videoStreams = (piped.videoStreams ?? []).filter((s) => Boolean(s.url));
        const audioStreams = (piped.audioStreams ?? []).filter((s) => Boolean(s.url));
        const baseName = sanitizeOutputBasename(
          piped.title || `youtube_${videoId}`,
          Boolean(flags.restrictFilenames)
        );
        const creator = piped.uploader || "YouTube Creator";
        const ext = preset.container.toLowerCase();
        const finalFilename = `${baseName}.${ext}`;
        const finalPath = path.join(jobDir, finalFilename);

        const metaArgs = flags.addMetadata
          ? ["-metadata", `title=${piped.title || baseName}`, "-metadata", `artist=${creator}`]
          : [];

        const downloadFirstAvailableStream = async (
          candidates: PipedStreamItem[],
          destPath: string,
          progressFloor: number,
          progressCeiling: number
        ): Promise<PipedStreamItem> => {
          let lastStreamErr: unknown = null;
          for (const candidate of candidates) {
            if (!candidate?.url) continue;
            try {
              await downloadStreamToFile(
                candidate.url,
                destPath,
                progressFloor,
                progressCeiling,
                getStreamSizeBytes(candidate)
              );
              return candidate;
            } catch (err) {
              lastStreamErr = err;
              try {
                fs.rmSync(destPath, { force: true });
              } catch {
                // Ignore cleanup error
              }
              if ((job.stage as string) === "cancelled") throw err;
            }
          }
          const rawMsg =
            lastStreamErr instanceof Error ? lastStreamErr.message : "";
          if (/403|401|500|502/.test(rawMsg)) {
            throw new Error(
              "YouTube requires session cookies for this stream. Add a Cookie header or upload cookies.txt in Cookies & Settings above."
            );
          }
          throw (
            lastStreamErr ??
            new Error(
              "YouTube requires session cookies for this stream. Add a Cookie header or upload cookies.txt in Cookies & Settings above."
            )
          );
        };

        if (isAudio) {
          const sortedAudio = [...audioStreams].sort(
            (a, b) => (b.bitrate ?? 0) - (a.bitrate ?? 0)
          );
          const nonLbryMuxed = videoStreams.filter(
            (s) => !s.videoOnly && s.quality !== "LBRY"
          );
          const lbryOrOther = videoStreams.filter(
            (s) => !s.videoOnly && s.quality === "LBRY"
          );
          const candidates = [...sortedAudio, ...nonLbryMuxed, ...lbryOrOther];
          if (candidates.length === 0) {
            return { ok: false, error: "No playable audio stream was available." };
          }

          const tempMediaPath = path.join(jobDir, "_source_audio_input.bin");
          await downloadFirstAvailableStream(candidates, tempMediaPath, 10, 78);

          job.stage = "muxing";
          job.percent = 92;
          notifyJobListeners(job);

          const codecArgs =
            presetId === "mp3-320"
              ? ["-vn", "-acodec", "libmp3lame", "-b:a", "320k"]
              : presetId === "flac-lossless"
                ? ["-vn", "-acodec", "flac"]
                : ["-vn", "-acodec", "pcm_s16le"];

          await runFfmpeg(["-i", tempMediaPath, ...codecArgs, ...metaArgs, finalPath]);
          fs.rmSync(tempMediaPath, { force: true });
        } else {
          const targetMaxHeight =
            presetId === "4k-mp4" ? 2160 : presetId === "1080p-mp4" ? 1080 : 720;

          const muxedStreams = videoStreams
            .filter((s) => !s.videoOnly)
            .sort((a, b) => {
              const aNonLbry = a.quality !== "LBRY" ? 1 : 0;
              const bNonLbry = b.quality !== "LBRY" ? 1 : 0;
              if (bNonLbry !== aNonLbry) return bNonLbry - aNonLbry;
              const ah = parseQualityHeight(a.quality);
              const bh = parseQualityHeight(b.quality);
              const aMp4 = a.format === "MPEG_4" || a.format === "MP4" ? 1 : 0;
              const bMp4 = b.format === "MPEG_4" || b.format === "MP4" ? 1 : 0;
              if (bh !== ah) return bh - ah;
              return bMp4 - aMp4;
            });

          const adaptiveVideos = videoStreams
            .filter((s) => s.videoOnly && parseQualityHeight(s.quality) <= targetMaxHeight)
            .sort((a, b) => {
              const ah = parseQualityHeight(a.quality);
              const bh = parseQualityHeight(b.quality);
              const aMp4 = a.format === "MPEG_4" || a.format === "MP4" ? 1 : 0;
              const bMp4 = b.format === "MPEG_4" || b.format === "MP4" ? 1 : 0;
              if (bh !== ah) return bh - ah;
              return bMp4 - aMp4;
            });

          const bestAudio = [...audioStreams].sort((a, b) => {
            const aM4a = a.format === "M4A" ? 1 : 0;
            const bM4a = b.format === "M4A" ? 1 : 0;
            if (bM4a !== aM4a) return bM4a - aM4a;
            return (b.bitrate ?? 0) - (a.bitrate ?? 0);
          })[0];

          const chosenAdaptive = adaptiveVideos[0];
          const chosenMuxed =
            muxedStreams.find((s) => parseQualityHeight(s.quality) <= targetMaxHeight) ??
            muxedStreams[0];

          let adaptiveSucceeded = false;
          if (
            chosenAdaptive &&
            bestAudio &&
            parseQualityHeight(chosenAdaptive.quality) >
              parseQualityHeight(chosenMuxed?.quality)
          ) {
            const rawVid = path.join(jobDir, "_raw_video.bin");
            const rawAud = path.join(jobDir, "_raw_audio.bin");
            try {
              await downloadStreamToFile(
                chosenAdaptive.url,
                rawVid,
                10,
                68,
                getStreamSizeBytes(chosenAdaptive)
              );
              await downloadStreamToFile(
                bestAudio.url,
                rawAud,
                68,
                90,
                getStreamSizeBytes(bestAudio)
              );

              job.stage = "muxing";
              job.percent = 94;
              notifyJobListeners(job);

              await runFfmpeg([
                "-i",
                rawVid,
                "-i",
                rawAud,
                "-c:v",
                "copy",
                "-c:a",
                "aac",
                "-movflags",
                "+faststart",
                ...metaArgs,
                finalPath,
              ]);
              adaptiveSucceeded = true;
            } catch (adaptiveErr) {
              if ((job.stage as string) === "cancelled") throw adaptiveErr;
            } finally {
              fs.rmSync(rawVid, { force: true });
              fs.rmSync(rawAud, { force: true });
            }
          }

          if (!adaptiveSucceeded) {
            const orderedMuxed = [
              ...muxedStreams.filter((s) => parseQualityHeight(s.quality) <= targetMaxHeight),
              ...muxedStreams.filter((s) => parseQualityHeight(s.quality) > targetMaxHeight),
            ];
            if (orderedMuxed.length === 0) {
              return { ok: false, error: "No playable video stream was available." };
            }

            const rawMuxed = path.join(jobDir, "_raw_muxed.bin");
            const downloadedMuxed = await downloadFirstAvailableStream(
              orderedMuxed,
              rawMuxed,
              10,
              92
            );

            job.stage = "muxing";
            job.percent = 95;
            notifyJobListeners(job);

            const isMp4Source =
              downloadedMuxed.format === "MPEG_4" || downloadedMuxed.format === "MP4";
            if (isMp4Source) {
              await runFfmpeg([
                "-i",
                rawMuxed,
                "-c",
                "copy",
                "-movflags",
                "+faststart",
                ...metaArgs,
                finalPath,
              ]);
            } else {
              await runFfmpeg([
                "-i",
                rawMuxed,
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-c:a",
                "aac",
                "-movflags",
                "+faststart",
                ...metaArgs,
                finalPath,
              ]);
            }
            fs.rmSync(rawMuxed, { force: true });
          }
        }

        if (!fs.existsSync(finalPath)) {
          return { ok: false, error: "Muxing produced no output file." };
        }
        const stat = fs.statSync(finalPath);
        if (stat.size <= 0) {
          return { ok: false, error: "Output file was empty." };
        }

        const sizeMb = Number((stat.size / (1024 * 1024)).toFixed(1));
        job.filePath = finalPath;
        job.filename = finalFilename;
        job.totalMb = sizeMb;
        job.downloadedMb = sizeMb;
        job.percent = 100;
        job.etaSeconds = 0;
        job.stage = "complete";
        notifyJobListeners(job);
        return { ok: true };
      } catch (fallbackErr: unknown) {
        if ((job.stage as string) === "cancelled") return { ok: true };
        const msg =
          fallbackErr instanceof Error
            ? fallbackErr.message
            : "Stream relay transfer failed.";
        console.error("[/api/ytdlp/download] Piped fallback error:", msg);
        return { ok: false, error: msg };
      }
    };

    try {
      const wrapper = await getYtDlpWrapper();
      const emitter = wrapper.exec(args, {}, abortController.signal);
      let ytDlpErrorMsg = "";
      let fallbackTriggered = false;

      emitter.on("progress", (progress: Progress) => {
        if (job.stage === "cancelled" || fallbackTriggered) return;
        const pct = Math.min(99, Math.round(progress.percent ?? job.percent));
        const totalMb = parseSizeToMb(progress.totalSize) || job.totalMb;
        const speedMbps = parseSizeToMb(progress.currentSpeed);
        const etaSeconds = parseEtaToSeconds(progress.eta);

        job.stage = "downloading";
        job.percent = pct;
        job.totalMb = totalMb;
        job.downloadedMb = totalMb > 0 ? Number(((totalMb * pct) / 100).toFixed(1)) : 0;
        job.speedMbps = speedMbps;
        job.etaSeconds = etaSeconds;
        notifyJobListeners(job);
      });

      emitter.on("ytDlpEvent", (eventType: string) => {
        if (job.stage === "cancelled" || fallbackTriggered) return;
        if (
          eventType === "Merger" ||
          eventType === "ExtractAudio" ||
          eventType === "EmbedThumbnail"
        ) {
          job.stage = "muxing";
          job.percent = Math.max(job.percent, 94);
          notifyJobListeners(job);
        }
      });

      const isJobCancelled = () => job.stage === "cancelled";

      emitter.on("error", async (err: Error) => {
        ytDlpErrorMsg = err.message;
        cleanupInlineCookie();
        if (isJobCancelled()) return;

        const ytId = extractYouTubeId(validUrl);
        let fallbackError: string | undefined;
        if (isYouTubeBotBlockError(err.message) && ytId && !fallbackTriggered) {
          fallbackTriggered = true;
          const result = await runYouTubePipedFallback(ytId);
          if (result.ok || isJobCancelled()) return;
          fallbackError = result.error;
        }

        job.stage = "error";
        job.error = fallbackError || sanitizeMediaError(err.message);
        notifyJobListeners(job);
      });

      emitter.on("close", async (code: number | null) => {
        cleanupInlineCookie();
        if (isJobCancelled() || job.stage === "error") return;

        if (code === 0 && fs.existsSync(jobDir)) {
          const files = fs
            .readdirSync(jobDir)
            .filter((f) => !f.endsWith(".part") && !f.endsWith(".ytdl"));
          if (files.length > 0) {
            const chosen = files[0];
            const fullPath = path.join(jobDir, chosen);
            const stat = fs.statSync(fullPath);
            const sizeMb = Number((stat.size / (1024 * 1024)).toFixed(1));
            job.filePath = fullPath;
            job.filename = chosen;
            job.totalMb = sizeMb;
            job.downloadedMb = sizeMb;
            job.percent = 100;
            job.etaSeconds = 0;
            job.stage = "complete";
            notifyJobListeners(job);
            return;
          }
        }

        const ytId = extractYouTubeId(validUrl);
        let fallbackError: string | undefined;
        if (ytId && !fallbackTriggered) {
          fallbackTriggered = true;
          const result = await runYouTubePipedFallback(ytId);
          if (result.ok || isJobCancelled()) return;
          fallbackError = result.error;
        }

        job.stage = "error";
        job.error =
          fallbackError ||
          (ytDlpErrorMsg
            ? sanitizeMediaError(ytDlpErrorMsg)
            : "Transfer completed without a playable output file.");
        notifyJobListeners(job);
      });

      return res.status(202).json({ jobId });
    } catch (err: unknown) {
      cleanupInlineCookie();
      job.stage = "error";
      job.error = sanitizeMediaError(
        err instanceof Error ? err.message : "Could not launch media job."
      );
      return res.status(500).json({ error: job.error });
    }
  };

  router.post("/download", handleCreateJob);
  router.post("/v1/jobs", handleCreateJob);

  const handleGetJob = (req: express.Request, res: express.Response) => {
    const job = downloadJobs.get(req.params.jobId);
    if (!job) {
      return res.status(404).json({ error: "Download job not found." });
    }
    return res.json(serializeJob(job));
  };

  router.get("/job/:jobId", handleGetJob);
  router.get("/v1/jobs/:jobId", handleGetJob);

  router.get("/job/:jobId/stream", (req, res) => {
    const job = downloadJobs.get(req.params.jobId);
    if (!job) {
      return res.status(404).json({ error: "Download job not found." });
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    const sendSnapshot = (j: DownloadJob) => {
      res.write(`data: ${JSON.stringify(serializeJob(j))}\n\n`);
      if (j.stage === "complete" || j.stage === "error" || j.stage === "cancelled") {
        j.listeners.delete(sendSnapshot);
        res.end();
      }
    };

    job.listeners.add(sendSnapshot);
    sendSnapshot(job);

    req.on("close", () => {
      job.listeners.delete(sendSnapshot);
    });
  });

  const handleDownloadFile = (req: express.Request, res: express.Response) => {
    const job = downloadJobs.get(req.params.jobId);
    if (!job || job.stage !== "complete" || !job.filePath || !fs.existsSync(job.filePath)) {
      return res.status(404).json({ error: "Media file not available." });
    }
    return res.download(
      job.filePath,
      job.filename || `download.${job.container.toLowerCase()}`
    );
  };

  router.get("/file/:jobId", handleDownloadFile);
  router.get("/v1/jobs/:jobId/file", handleDownloadFile);

  const handleCancelJob = (req: express.Request, res: express.Response) => {
    const job = downloadJobs.get(req.params.jobId);
    if (!job) {
      return res.status(404).json({ error: "Job not found." });
    }
    job.stage = "cancelled";
    job.abortController?.abort();
    notifyJobListeners(job);
    try {
      fs.rmSync(job.dirPath, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
    return res.json({ cancelled: true });
  };

  router.post("/cancel/:jobId", handleCancelJob);
  router.delete("/v1/jobs/:jobId", handleCancelJob);

  return router;
}
