export type SupportedPlatform =
  | "YouTube"
  | "TikTok"
  | "Instagram"
  | "X / Twitter"
  | "SoundCloud"
  | "Vimeo"
  | "Web Media";

export type DownloadCategory = "video" | "audio" | "cli";

export type CookiesMode = "auto" | "header" | "file";

export interface DownloaderCredentials {
  cookieSessionId?: string | null;
  cookiesInput?: string;
  cookiesMode?: CookiesMode;
}

export interface QualityPreset {
  id: string;
  label: string;
  formatFlag: string;
  container: string;
  estimatedMb: number;
  bitrateLabel: string;
}

export interface CliFlags {
  embedSubs: boolean;
  embedThumbnail: boolean;
  sponsorBlock: boolean;
  addMetadata: boolean;
  restrictFilenames: boolean;
}

export interface MediaMetadata {
  id: string;
  url: string;
  platform: SupportedPlatform | string;
  title: string;
  creator: string;
  duration: string;
  views: string;
  publishedAt: string;
  thumbnailUrl: string;
  estimatedSourceMb?: number | null;
  authRequired?: boolean;
  isDemoMode: boolean;
}

export interface DownloadProgress {
  percent: number;
  speedMbps: number;
  etaSeconds: number;
  downloadedMb: number;
  totalMb: number;
  stage: "resolving" | "downloading" | "muxing" | "complete" | "error" | "cancelled";
  downloadUrl?: string;
  filename?: string;
  error?: string;
}

export interface YtDlpStatus {
  available: boolean;
  version?: string;
  wrapper?: string;
  source?: string;
  error?: string;
}

export const VIDEO_PRESETS: QualityPreset[] = [
  {
    id: "4k-mp4",
    label: "4K Ultra HD (2160p)",
    formatFlag: "bv*[height<=2160][ext=mp4]+ba[ext=m4a]/b[height<=2160][ext=mp4]/bv*+ba/b",
    container: "MP4",
    estimatedMb: 486.4,
    bitrateLabel: "60 fps · HDR",
  },
  {
    id: "1080p-mp4",
    label: "1080p Full HD",
    formatFlag: "bv*[height<=1080][ext=mp4]+ba[ext=m4a]/b[height<=1080][ext=mp4]/bv*[height<=1080]+ba/b",
    container: "MP4",
    estimatedMb: 164.8,
    bitrateLabel: "60 fps · H.264",
  },
  {
    id: "720p-mp4",
    label: "720p Fast Web",
    formatFlag: "bv*[height<=720][ext=mp4]+ba[ext=m4a]/b[height<=720][ext=mp4]/bv*[height<=720]+ba/b",
    container: "MP4",
    estimatedMb: 78.2,
    bitrateLabel: "30 fps · Compact",
  },
];

export const AUDIO_PRESETS: QualityPreset[] = [
  {
    id: "mp3-320",
    label: "MP3 320kbps",
    formatFlag: "-x --audio-format mp3 --audio-quality 0",
    container: "MP3",
    estimatedMb: 11.4,
    bitrateLabel: "320 kbps · CBR",
  },
  {
    id: "flac-lossless",
    label: "FLAC Lossless",
    formatFlag: "-x --audio-format flac",
    container: "FLAC",
    estimatedMb: 34.6,
    bitrateLabel: "24-bit / 48 kHz",
  },
  {
    id: "wav-studio",
    label: "WAV Studio Master",
    formatFlag: "-x --audio-format wav",
    container: "WAV",
    estimatedMb: 52.8,
    bitrateLabel: "Uncompressed PCM",
  },
];

export function detectPlatform(rawUrl: string): SupportedPlatform {
  const lower = rawUrl.toLowerCase();
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) return "YouTube";
  if (lower.includes("tiktok.com")) return "TikTok";
  if (lower.includes("instagram.com")) return "Instagram";
  if (lower.includes("twitter.com") || lower.includes("x.com")) return "X / Twitter";
  if (lower.includes("soundcloud.com")) return "SoundCloud";
  if (lower.includes("vimeo.com")) return "Vimeo";
  return "Web Media";
}

const CUSTOM_API_BASE =
  (import.meta.env.VITE_YTDLP_API_URL as string | undefined)?.trim().replace(/\/$/, "") || "";

function endpoint(path: string): string {
  return CUSTOM_API_BASE ? `${CUSTOM_API_BASE}${path}` : path;
}

function buildCredentialHeaders(credentials?: DownloaderCredentials): Record<string, string> {
  const headers: Record<string, string> = {};
  const trimmed = credentials?.cookiesInput?.trim();
  if (trimmed && !trimmed.includes("\n")) {
    headers["X-Media-Cookies"] = trimmed;
  }
  if (credentials?.cookiesMode) {
    headers["X-Cookies-Mode"] = credentials.cookiesMode;
  }
  return headers;
}

export async function getYtDlpStatus(): Promise<YtDlpStatus> {
  try {
    const res = await fetch(endpoint("/api/ytdlp/status"));
    if (!res.ok) {
      return { available: false, error: `Status ${res.status}` };
    }
    return (await res.json()) as YtDlpStatus;
  } catch (err: unknown) {
    return {
      available: false,
      error: err instanceof Error ? err.message : "Unable to reach media wrapper.",
    };
  }
}

export async function uploadSessionCookies(cookiesText: string): Promise<string> {
  const res = await fetch(endpoint("/api/ytdlp/session-cookies"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cookiesText }),
  });
  const data = await res.json();
  if (!res.ok || !data.sessionId) {
    throw new Error(data?.error || "Could not store browser session cookies.");
  }
  return String(data.sessionId);
}

export async function clearSessionCookies(sessionId: string): Promise<void> {
  await fetch(endpoint(`/api/ytdlp/session-cookies/${encodeURIComponent(sessionId)}`), {
    method: "DELETE",
  });
}

export async function fetchMediaMetadata(
  url: string,
  credentials?: DownloaderCredentials
): Promise<MediaMetadata> {
  const trimmed = url.trim();
  const hasMultilineCookies = Boolean(credentials?.cookiesInput?.includes("\n"));

  const response = await fetch(
    hasMultilineCookies
      ? endpoint("/api/ytdlp/info")
      : endpoint(
          `/api/ytdlp/v1/info?${new URLSearchParams({
            url: trimmed,
            ...(credentials?.cookieSessionId
              ? { cookieSessionId: credentials.cookieSessionId }
              : {}),
            ...(credentials?.cookiesInput?.trim()
              ? { cookiesInput: credentials.cookiesInput.trim() }
              : {}),
            ...(credentials?.cookiesMode
              ? { cookiesMode: credentials.cookiesMode }
              : {}),
          }).toString()}`
        ),
    {
      method: hasMultilineCookies ? "POST" : "GET",
      headers: {
        ...(hasMultilineCookies ? { "Content-Type": "application/json" } : {}),
        ...buildCredentialHeaders(credentials),
      },
      body: hasMultilineCookies
        ? JSON.stringify({
            url: trimmed,
            cookieSessionId: credentials?.cookieSessionId || undefined,
            cookiesInput: credentials?.cookiesInput?.trim(),
            cookiesMode: credentials?.cookiesMode || "auto",
          })
        : undefined,
    }
  );

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error || `Metadata fetch failed (${response.status})`);
  }

  return {
    ...payload,
    platform: payload.platform || detectPlatform(trimmed),
    isDemoMode: false,
  };
}

export async function startMediaDownload(
  params: {
    url: string;
    preset: QualityPreset;
    category: DownloadCategory;
    flags: CliFlags;
    title: string;
    credentials?: DownloaderCredentials;
  },
  onProgress: (progress: DownloadProgress) => void,
  signal?: AbortSignal
): Promise<void> {
  onProgress({
    percent: 4,
    speedMbps: 0,
    etaSeconds: 0,
    downloadedMb: 0,
    totalMb: params.preset.estimatedMb,
    stage: "resolving",
  });

  const startRes = await fetch(endpoint("/api/ytdlp/v1/jobs"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...buildCredentialHeaders(params.credentials),
    },
    body: JSON.stringify({
      url: params.url,
      presetId: params.preset.id,
      flags: params.flags,
      cookieSessionId: params.credentials?.cookieSessionId || undefined,
      cookiesInput: params.credentials?.cookiesInput?.trim() || undefined,
      cookiesMode: params.credentials?.cookiesMode || "auto",
    }),
    signal,
  });

  const startPayload = await startRes.json();
  if (!startRes.ok || !startPayload.jobId) {
    throw new Error(startPayload?.error || "Could not start download job.");
  }

  const jobId = String(startPayload.jobId);

  const handleAbort = () => {
    fetch(endpoint(`/api/ytdlp/v1/jobs/${jobId}`), { method: "DELETE" }).catch(
      () => {}
    );
  };
  signal?.addEventListener("abort", handleAbort, { once: true });

  try {
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const es = new EventSource(endpoint(`/api/ytdlp/job/${jobId}/stream`));

      const onAbortListener = () => {
        if (settled) return;
        settled = true;
        es.close();
        reject(new Error("Download cancelled"));
      };
      signal?.addEventListener("abort", onAbortListener, { once: true });

      es.onmessage = (event) => {
        if (settled) return;
        try {
          const jobData = JSON.parse(event.data) as DownloadProgress & {
            error?: string;
          };
          const resolvedUrl = jobData.downloadUrl
            ? endpoint(jobData.downloadUrl)
            : undefined;
          onProgress({ ...jobData, downloadUrl: resolvedUrl });

          if (jobData.stage === "complete") {
            settled = true;
            es.close();
            signal?.removeEventListener("abort", onAbortListener);
            resolve();
          } else if (jobData.stage === "error") {
            settled = true;
            es.close();
            signal?.removeEventListener("abort", onAbortListener);
            reject(new Error(jobData.error || "Media transfer failed."));
          } else if (jobData.stage === "cancelled") {
            settled = true;
            es.close();
            signal?.removeEventListener("abort", onAbortListener);
            reject(new Error("Download cancelled"));
          }
        } catch {
          // Ignore malformed chunk
        }
      };

      es.onerror = async () => {
        if (settled) return;
        es.close();
        try {
          while (!settled) {
            if (signal?.aborted) {
              settled = true;
              reject(new Error("Download cancelled"));
              return;
            }
            const jobRes = await fetch(endpoint(`/api/ytdlp/v1/jobs/${jobId}`), {
              signal,
            });
            const jobData = (await jobRes.json()) as DownloadProgress & {
              error?: string;
            };
            const resolvedUrl = jobData.downloadUrl
              ? endpoint(jobData.downloadUrl)
              : undefined;
            onProgress({ ...jobData, downloadUrl: resolvedUrl });

            if (jobData.stage === "complete") {
              settled = true;
              resolve();
              return;
            }
            if (jobData.stage === "error") {
              settled = true;
              reject(new Error(jobData.error || "Media transfer failed."));
              return;
            }
            if (jobData.stage === "cancelled") {
              settled = true;
              reject(new Error("Download cancelled"));
              return;
            }
            await new Promise((r) => setTimeout(r, 450));
          }
        } catch (pollErr) {
          if (!settled) {
            settled = true;
            reject(pollErr);
          }
        }
      };
    });
  } finally {
    signal?.removeEventListener("abort", handleAbort);
  }
}
