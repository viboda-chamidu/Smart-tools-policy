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

fs.mkdirSync(YTDLP_TMP_DIR, { recursive: true });

let cachedWrapper: InstanceType<typeof YTDlpWrap> | null = null;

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

// Cleanup completed jobs older than 20 minutes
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
}, 5 * 60 * 1000).unref();

export function createYtDlpRouter(): express.Router {
  const router = express.Router();

  // Wrapper health & version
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

  // REST info handler shared by POST /info and GET /v1/info
  const handleInfo = async (rawUrl: unknown, res: express.Response) => {
    const validUrl = validateHttpUrl(rawUrl);
    if (!validUrl) {
      return res.status(400).json({
        error: "Enter a valid http:// or https:// media URL.",
      });
    }

    try {
      const wrapper = await getYtDlpWrapper();
      const info = await wrapper.getVideoInfo([
        validUrl,
        "--no-playlist",
        "--no-warnings",
      ]);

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
        isDemoMode: false,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to inspect media URL.";
      const clean =
        message
          .split("\n")
          .find((l) => l.includes("ERROR:"))
          ?.replace(/^.*ERROR:\s*/i, "") || message;
      console.error("[/api/ytdlp/info] Error:", clean);
      return res.status(422).json({ error: clean });
    }
  };

  router.post("/info", (req, res) => handleInfo(req.body?.url, res));
  router.get("/v1/info", (req, res) => handleInfo(req.query?.url, res));

  // Create download job via yt-dlp-wrap EventEmitter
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
        if (job.stage === "cancelled") return;
        const clean =
          err.message
            .split("\n")
            .find((l) => l.includes("ERROR:"))
            ?.replace(/^.*ERROR:\s*/i, "") || err.message;
        job.stage = "error";
        job.error = clean || "Media wrapper failed during transfer.";
        notifyJobListeners(job);
      });

      emitter.on("close", (code: number | null) => {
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
      job.stage = "error";
      job.error = err instanceof Error ? err.message : "Could not launch media job.";
      return res.status(500).json({ error: job.error });
    }
  };

  router.post("/download", handleCreateJob);
  router.post("/v1/jobs", handleCreateJob);

  // Poll job status
  const handleGetJob = (req: express.Request, res: express.Response) => {
    const job = downloadJobs.get(req.params.jobId);
    if (!job) {
      return res.status(404).json({ error: "Download job not found." });
    }
    return res.json(serializeJob(job));
  };

  router.get("/job/:jobId", handleGetJob);
  router.get("/v1/jobs/:jobId", handleGetJob);

  // Real-time Server-Sent Events (SSE) progress stream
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

  // Stream completed file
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

  // Cancel active job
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
