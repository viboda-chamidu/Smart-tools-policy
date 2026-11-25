import express from "express";
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import YTDlpWrapModule, { type Progress } from "yt-dlp-wrap";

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

function sanitizeMediaError(raw: string): string {
  const lower = raw.toLowerCase();
  if (
    lower.includes("sign in to confirm you’re not a bot") ||
    lower.includes("sign in to confirm you're not a bot") ||
    lower.includes("use --cookies")
  ) {
    return "YouTube blocked unauthenticated server access from this cloud IP. Open Credentials & Cookies Settings below to paste a Cookie header, enter a cookies file path, or upload cookies.txt.";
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

      if (
        (rawMsg.toLowerCase().includes("not a bot") ||
          rawMsg.toLowerCase().includes("use --cookies")) &&
        extractYouTubeId(validUrl)
      ) {
        const fallback = await fetchYouTubeOEmbedFallback(validUrl);
        if (fallback) {
          return res.json(fallback);
        }
      }

      const clean = sanitizeMediaError(rawMsg);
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

    try {
      const wrapper = await getYtDlpWrapper();
      const emitter = wrapper.exec(args, {}, abortController.signal);

      emitter.on("progress", (progress: Progress) => {
        if (job.stage === "cancelled") return;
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
        if (job.stage === "cancelled") return;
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

      emitter.on("error", (err: Error) => {
        cleanupInlineCookie();
        if (job.stage === "cancelled") return;
        job.stage = "error";
        job.error = sanitizeMediaError(err.message);
        notifyJobListeners(job);
      });

      emitter.on("close", (code: number | null) => {
        cleanupInlineCookie();
        if (job.stage === "cancelled" || job.stage === "error") return;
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
        job.stage = "error";
        job.error = "Transfer completed without a playable output file.";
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
