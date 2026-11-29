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
  isFallback?: boolean;
  fallbackReason?: string;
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
  statusCode?: number;
  unreachable?: boolean;
}

export class BackendProxyError extends Error {
  statusCode?: number;
  unreachable: boolean;

  constructor(message: string, opts?: { statusCode?: number; unreachable?: boolean }) {
    super(message);
    this.name = "BackendProxyError";
    this.statusCode = opts?.statusCode;
    this.unreachable = Boolean(opts?.unreachable);
  }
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

function isProxyFailureStatus(status: number): boolean {
  return status === 404 || status >= 500;
}

function formatProxyErrorMessage(status: number, jsonError?: string): string {
  if (status === 404) {
    return "Media backend proxy returned HTTP 404 (endpoint unavailable).";
  }
  if (status >= 500) {
    return jsonError && !/<!doctype|<html/i.test(jsonError)
      ? `Media server error (HTTP ${status}): ${jsonError}`
      : `Media backend server encountered an internal error (HTTP ${status}).`;
  }
  return jsonError || `Request failed (HTTP ${status}).`;
}

async function fetchWithTimeout(
  url: string,
  init?: RequestInit,
  timeoutMs = 15000
): Promise<Response> {
  if (init?.signal) {
    return fetch(url, init);
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function parseJsonSafe<T = Record<string, unknown>>(res: Response): Promise<T | null> {
  const contentType = res.headers.get("content-type") || "";
  const text = await res.text();
  if (!text.trim()) return null;
  if (!contentType.includes("application/json") && /^[\s]*</.test(text)) {
    return null;
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

async function fetchExternalJson<T>(url: string, timeoutMs = 4500): Promise<T | null> {
  try {
    const res = await fetchWithTimeout(url, { cache: "no-store" }, timeoutMs);
    if (!res.ok) return null;
    return await parseJsonSafe<T>(res);
  } catch {
    return null;
  }
}

function formatDurationSeconds(sec?: number): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return "Ready";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export async function getYtDlpStatus(): Promise<YtDlpStatus> {
  try {
    const res = await fetchWithTimeout(endpoint("/api/ytdlp/status"), undefined, 7000);
    const payload = await parseJsonSafe<YtDlpStatus>(res);
    if (!res.ok || !payload) {
      const unreachable = isProxyFailureStatus(res.status) || !payload;
      return {
        available: false,
        statusCode: res.status,
        unreachable,
        error: formatProxyErrorMessage(res.status, payload?.error),
      };
    }
    return {
      ...payload,
      statusCode: res.status,
      unreachable: !payload.available,
    };
  } catch (err: unknown) {
    const isAbort = err instanceof DOMException && err.name === "AbortError";
    return {
      available: false,
      unreachable: true,
      error: isAbort
        ? "Media backend proxy timed out and appears unreachable."
        : "Unable to reach the media backend proxy.",
    };
  }
}

export async function uploadSessionCookies(cookiesText: string): Promise<string> {
  let res: Response;
  try {
    res = await fetchWithTimeout(endpoint("/api/ytdlp/session-cookies"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cookiesText }),
    });
  } catch {
    throw new BackendProxyError("Unable to reach backend proxy while saving cookies.", {
      unreachable: true,
    });
  }
  const data = await parseJsonSafe<{ sessionId?: string; error?: string }>(res);
  if (!res.ok || !data?.sessionId) {
    throw new BackendProxyError(
      formatProxyErrorMessage(res.status, data?.error) ||
        "Could not store browser session cookies.",
      {
        statusCode: res.status,
        unreachable: isProxyFailureStatus(res.status),
      }
    );
  }
  return String(data.sessionId);
}

export async function clearSessionCookies(sessionId: string): Promise<void> {
  try {
    await fetchWithTimeout(
      endpoint(`/api/ytdlp/session-cookies/${encodeURIComponent(sessionId)}`),
      { method: "DELETE" },
      5000
    );
  } catch {
    // Ignore cleanup errors when server is unreachable
  }
}

export interface MediaSearchResult {
  id: string;
  url: string;
  title: string;
  creator: string;
  duration: string;
  views: string;
  platform: string;
  thumbnailUrl: string;
}

export interface MediaSearchResponse {
  results: MediaSearchResult[];
  fromFallback: boolean;
  fallbackReason?: string;
}

export function isProbablyMediaUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return true;
  return /^(?:www\.)?(youtube\.com|youtu\.be|vimeo\.com|soundcloud\.com|tiktok\.com|instagram\.com|x\.com|twitter\.com|commons\.wikimedia\.org)\//i.test(
    trimmed
  );
}

async function searchMediaFallbackPublic(query: string): Promise<MediaSearchResult[]> {
  const pipedMirrors = [
    "https://pipedapi.kavin.rocks",
    "https://pipedapi.adminforge.de",
    "https://api.piped.private.coffee",
  ];
  for (const mirror of pipedMirrors) {
    const data = await fetchExternalJson<{
      items?: Array<{
        url?: string;
        title?: string;
        uploaderName?: string;
        duration?: number;
        thumbnail?: string;
      }>;
    }>(`${mirror}/search?q=${encodeURIComponent(query)}&filter=all`, 4000);
    const list = Array.isArray(data?.items) ? data.items : [];
    const mapped = list
      .filter((it) => it && it.url && it.title)
      .slice(0, 8)
      .map((it, idx) => ({
        id: `fallback_piped_${idx}_${Date.now()}`,
        url: it.url!.startsWith("http")
          ? it.url!
          : `https://www.youtube.com${it.url!.startsWith("/") ? "" : "/"}${it.url}`,
        title: it.title!,
        creator: it.uploaderName || "YouTube",
        duration: formatDurationSeconds(it.duration),
        views: "Public Search Mirror",
        platform: "YouTube",
        thumbnailUrl: it.thumbnail || "",
      }));
    if (mapped.length > 0) return mapped;
  }

  const wiki = await fetchExternalJson<{
    query?: { search?: Array<{ title?: string }> };
  }>(
    `https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=6&format=json&origin=*&srsearch=${encodeURIComponent(query)}`,
    4500
  );
  const wikiHits = Array.isArray(wiki?.query?.search) ? wiki.query.search : [];
  return wikiHits.map((h, idx) => ({
    id: `fallback_wiki_${idx}_${Date.now()}`,
    url: `https://commons.wikimedia.org/wiki/${encodeURIComponent(
      String(h.title || "").replace(/ /g, "_")
    )}`,
    title: String(h.title || "").replace(/^File:/i, ""),
    creator: "Wikimedia Commons",
    duration: "Open Media",
    views: "Public Archive",
    platform: "Wikimedia",
    thumbnailUrl: "",
  }));
}

async function inspectMetadataFallbackPublic(
  url: string,
  reason: string
): Promise<MediaMetadata | null> {
  const plat = detectPlatform(url);
  if (/vimeo\.com/i.test(url)) {
    const vimeo = await fetchExternalJson<{
      title?: string;
      author_name?: string;
      duration?: number;
      thumbnail_url?: string;
    }>(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(url)}`, 4500);
    if (vimeo?.title) {
      return {
        id: `fallback_vimeo_${Date.now()}`,
        url,
        platform: "Vimeo",
        title: vimeo.title,
        creator: vimeo.author_name || "Vimeo Creator",
        duration: formatDurationSeconds(vimeo.duration),
        views: "Fallback Preview",
        publishedAt: "oEmbed",
        thumbnailUrl: vimeo.thumbnail_url || "",
        isDemoMode: false,
        isFallback: true,
        fallbackReason: reason,
      };
    }
  }

  const noembed = await fetchExternalJson<{
    title?: string;
    author_name?: string;
    provider_name?: string;
    thumbnail_url?: string;
  }>(`https://noembed.com/embed?url=${encodeURIComponent(url)}`, 4500);
  if (noembed?.title) {
    return {
      id: `fallback_noembed_${Date.now()}`,
      url,
      platform: noembed.provider_name || plat,
      title: noembed.title,
      creator: noembed.author_name || plat,
      duration: "Preview Ready",
      views: "Fallback Preview",
      publishedAt: "Public oEmbed",
      thumbnailUrl: noembed.thumbnail_url || "",
      isDemoMode: false,
      isFallback: true,
      fallbackReason: reason,
    };
  }

  return null;
}

export async function searchMediaQueries(query: string): Promise<MediaSearchResponse> {
  const clean = query.trim();
  if (!clean) return { results: [], fromFallback: false };

  let proxyReason: string | null = null;
  let proxyStatusCode: number | undefined;
  try {
    const res = await fetchWithTimeout(
      endpoint(`/api/ytdlp/v1/search?${new URLSearchParams({ q: clean }).toString()}`),
      undefined,
      15000
    );
    const payload = await parseJsonSafe<{ results?: MediaSearchResult[]; error?: string }>(res);
    if (res.ok && payload && Array.isArray(payload.results)) {
      return { results: payload.results, fromFallback: false };
    }
    if (!isProxyFailureStatus(res.status) && payload?.error) {
      throw new BackendProxyError(payload.error, {
        statusCode: res.status,
        unreachable: false,
      });
    }
    proxyStatusCode = res.status;
    proxyReason = formatProxyErrorMessage(res.status, payload?.error);
  } catch (err: unknown) {
    if (err instanceof BackendProxyError && !err.unreachable) {
      throw err;
    }
    proxyReason =
      err instanceof DOMException && err.name === "AbortError"
        ? "Media backend search timed out."
        : "Media backend proxy is currently unreachable.";
  }

  // Fallback when proxy returned 404/500 or was unreachable
  const fallbackResults = await searchMediaFallbackPublic(clean);
  if (fallbackResults.length > 0) {
    return {
      results: fallbackResults,
      fromFallback: true,
      fallbackReason: proxyReason || "Using public search fallback while media proxy is offline.",
    };
  }

  throw new BackendProxyError(
    proxyReason || "Media backend proxy is unreachable and public search mirrors returned no matches.",
    { statusCode: proxyStatusCode, unreachable: true }
  );
}

export async function fetchMediaMetadata(
  url: string,
  credentials?: DownloaderCredentials
): Promise<MediaMetadata> {
  const trimmed = url.trim();
  const hasMultilineCookies = Boolean(credentials?.cookiesInput?.includes("\n"));

  let proxyReason: string | null = null;
  let proxyStatusCode: number | undefined;

  try {
    const response = await fetchWithTimeout(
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
      },
      18000
    );

    const payload = await parseJsonSafe<MediaMetadata & { error?: string }>(response);
    if (response.ok && payload && payload.title) {
      return {
        ...payload,
        platform: payload.platform || detectPlatform(trimmed),
        isDemoMode: false,
        isFallback: false,
      };
    }

    if (!isProxyFailureStatus(response.status) && payload?.error) {
      throw new BackendProxyError(payload.error, {
        statusCode: response.status,
        unreachable: false,
      });
    }

    proxyStatusCode = response.status;
    proxyReason = formatProxyErrorMessage(response.status, payload?.error);
  } catch (err: unknown) {
    if (err instanceof BackendProxyError && !err.unreachable) {
      throw err;
    }
    proxyReason =
      err instanceof DOMException && err.name === "AbortError"
        ? "Media backend metadata request timed out."
        : "Media backend proxy is unreachable.";
  }

  const fallbackMeta = await inspectMetadataFallbackPublic(
    trimmed,
    proxyReason || "Loaded via public fallback metadata service."
  );
  if (fallbackMeta) {
    return fallbackMeta;
  }

  throw new BackendProxyError(
    proxyReason || "Unable to reach the media backend proxy to inspect this URL.",
    { statusCode: proxyStatusCode, unreachable: true }
  );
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

  let startRes: Response;
  try {
    startRes = await fetchWithTimeout(
      endpoint("/api/ytdlp/v1/jobs"),
      {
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
      },
      15000
    );
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === "AbortError" && signal?.aborted) {
      throw new Error("Download cancelled");
    }
    throw new BackendProxyError(
      "Cannot reach the media download server. Please check your connection or retry once the server is online.",
      { unreachable: true }
    );
  }

  const startPayload = await parseJsonSafe<{ jobId?: string; error?: string }>(startRes);
  if (!startRes.ok || !startPayload?.jobId) {
    throw new BackendProxyError(
      formatProxyErrorMessage(startRes.status, startPayload?.error) ||
        "Could not start download job.",
      {
        statusCode: startRes.status,
        unreachable: isProxyFailureStatus(startRes.status) || !startPayload,
      }
    );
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
            const jobRes = await fetchWithTimeout(
              endpoint(`/api/ytdlp/v1/jobs/${jobId}`),
              { signal },
              8000
            );
            const jobData = await parseJsonSafe<DownloadProgress & { error?: string }>(jobRes);
            if (!jobRes.ok || !jobData) {
              settled = true;
              reject(
                new BackendProxyError(
                  formatProxyErrorMessage(jobRes.status, jobData?.error),
                  {
                    statusCode: jobRes.status,
                    unreachable: isProxyFailureStatus(jobRes.status) || !jobData,
                  }
                )
              );
              return;
            }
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
            reject(
              pollErr instanceof BackendProxyError
                ? pollErr
                : new BackendProxyError(
                    "Lost connection to the media backend proxy during transfer.",
                    { unreachable: true }
                  )
            );
          }
        }
      };
    });
  } finally {
    signal?.removeEventListener("abort", handleAbort);
  }
}
