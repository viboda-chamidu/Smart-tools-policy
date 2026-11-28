import express from "express";
import { Readable } from "stream";
import type { ReadableStream as NodeWebReadableStream } from "stream/web";

const GITHUB_OWNER = "viboda-chamidu";
const GITHUB_REPO = "Smart-tools-";
const RELEASE_TAG = "v1.0.2";
const APK_FILENAME = "SmartTools-v1.0.2-release.apk";
const DIRECT_RELEASE_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/${RELEASE_TAG}/${APK_FILENAME}`;
const RELEASE_API_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/tags/${RELEASE_TAG}`;

interface CachedAsset {
  assetApiUrl: string;
  filename: string;
  sizeBytes: number;
  cachedAt: number;
}

interface CachedStatus {
  ready: boolean;
  mode: "token" | "public" | "needs_token" | "token_error";
  sizeBytes?: number;
  message?: string;
  cachedAt: number;
}

const ASSET_CACHE_TTL_MS = 5 * 60 * 1000;
const STATUS_CACHE_TTL_MS = 30 * 1000;

let cachedAsset: CachedAsset | null = null;
let cachedStatus: { tokenHash: string; data: CachedStatus } | null = null;

function buildGitHubHeaders(token: string, accept: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: accept,
    "User-Agent": "SmartTools-Release-Proxy",
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

function isAllowedGitHubDownloadLocation(rawUrl: string | null): URL | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "github.com" ||
      host.endsWith(".github.com") ||
      host.endsWith(".githubusercontent.com")
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

async function resolvePrivateReleaseAsset(token: string): Promise<CachedAsset> {
  if (cachedAsset && Date.now() - cachedAsset.cachedAt < ASSET_CACHE_TTL_MS) {
    return cachedAsset;
  }

  const releaseRes = await fetch(RELEASE_API_URL, {
    headers: buildGitHubHeaders(token, "application/vnd.github+json"),
    signal: AbortSignal.timeout(12000),
  });

  if (!releaseRes.ok) {
    if (releaseRes.status === 401 || releaseRes.status === 403) {
      throw new Error("GITHUB_TOKEN_INVALID");
    }
    if (releaseRes.status === 404) {
      throw new Error("GITHUB_RELEASE_NOT_FOUND");
    }
    throw new Error(`GITHUB_API_ERROR_${releaseRes.status}`);
  }

  const releaseJson = (await releaseRes.json()) as {
    assets?: Array<{ id: number; name: string; url: string; size?: number }>;
  };
  const assets = Array.isArray(releaseJson.assets) ? releaseJson.assets : [];
  const exactMatch = assets.find((a) => a.name === APK_FILENAME);
  const apkMatch = exactMatch || assets.find((a) => a.name.toLowerCase().endsWith(".apk"));

  if (!apkMatch || !apkMatch.url) {
    throw new Error("GITHUB_ASSET_NOT_FOUND");
  }

  cachedAsset = {
    assetApiUrl: apkMatch.url,
    filename: apkMatch.name || APK_FILENAME,
    sizeBytes: typeof apkMatch.size === "number" ? apkMatch.size : 0,
    cachedAt: Date.now(),
  };

  return cachedAsset;
}

async function probePublicReleaseUrl(): Promise<URL | null> {
  try {
    const probeRes = await fetch(DIRECT_RELEASE_URL, {
      method: "HEAD",
      redirect: "manual",
      headers: { "User-Agent": "SmartTools-Release-Proxy" },
      signal: AbortSignal.timeout(6000),
    });

    if (probeRes.status >= 300 && probeRes.status < 400) {
      return isAllowedGitHubDownloadLocation(probeRes.headers.get("location"));
    }
    if (probeRes.ok) {
      return new URL(DIRECT_RELEASE_URL);
    }
    return null;
  } catch {
    return null;
  }
}

export function createApkRouter() {
  const router = express.Router();

  router.get("/status", async (_req, res) => {
    const token = process.env.GITHUB_RELEASE_TOKEN?.trim() || "";
    const tokenSignature = token ? `set:${token.length}:${token.slice(0, 4)}` : "none";

    if (
      cachedStatus &&
      cachedStatus.tokenHash === tokenSignature &&
      Date.now() - cachedStatus.data.cachedAt < STATUS_CACHE_TTL_MS
    ) {
      const { cachedAt: _ignored, ...payload } = cachedStatus.data;
      return res.json({
        ...payload,
        version: RELEASE_TAG,
        filename: APK_FILENAME,
        repo: `${GITHUB_OWNER}/${GITHUB_REPO}`,
        directUrl: DIRECT_RELEASE_URL,
      });
    }

    if (token) {
      try {
        const asset = await resolvePrivateReleaseAsset(token);
        const data: CachedStatus = {
          ready: true,
          mode: "token",
          sizeBytes: asset.sizeBytes,
          cachedAt: Date.now(),
        };
        cachedStatus = { tokenHash: tokenSignature, data };
        const { cachedAt: _ignored, ...payload } = data;
        return res.json({
          ...payload,
          version: RELEASE_TAG,
          filename: asset.filename,
          repo: `${GITHUB_OWNER}/${GITHUB_REPO}`,
          directUrl: DIRECT_RELEASE_URL,
        });
      } catch (err) {
        const code = err instanceof Error ? err.message : "GITHUB_ERROR";
        const data: CachedStatus = {
          ready: false,
          mode: "token_error",
          message:
            code === "GITHUB_TOKEN_INVALID"
              ? "GITHUB_RELEASE_TOKEN is invalid or lacks Contents read access to Smart-tools-."
              : "Could not locate v1.0.2 APK release asset with the configured token.",
          cachedAt: Date.now(),
        };
        cachedStatus = { tokenHash: tokenSignature, data };
        const { cachedAt: _ignored, ...payload } = data;
        return res.json({
          ...payload,
          version: RELEASE_TAG,
          filename: APK_FILENAME,
          repo: `${GITHUB_OWNER}/${GITHUB_REPO}`,
          directUrl: DIRECT_RELEASE_URL,
        });
      }
    }

    // No token configured — check if the repository/release is publicly reachable
    const publicRedirect = await probePublicReleaseUrl();
    const data: CachedStatus = publicRedirect
      ? {
          ready: true,
          mode: "public",
          cachedAt: Date.now(),
        }
      : {
          ready: false,
          mode: "needs_token",
          message:
            "Private GitHub repository detected. Add GITHUB_RELEASE_TOKEN in server environment secrets to unlock direct APK downloads.",
          cachedAt: Date.now(),
        };
    cachedStatus = { tokenHash: tokenSignature, data };
    const { cachedAt: _ignored, ...payload } = data;
    return res.json({
      ...payload,
      version: RELEASE_TAG,
      filename: APK_FILENAME,
      repo: `${GITHUB_OWNER}/${GITHUB_REPO}`,
      directUrl: DIRECT_RELEASE_URL,
    });
  });

  router.get("/download", async (_req, res) => {
    const token = process.env.GITHUB_RELEASE_TOKEN?.trim() || "";

    if (token) {
      try {
        const asset = await resolvePrivateReleaseAsset(token);
        const assetRes = await fetch(asset.assetApiUrl, {
          headers: buildGitHubHeaders(token, "application/octet-stream"),
          redirect: "manual",
          signal: AbortSignal.timeout(20000),
        });

        // GitHub asset API normally returns 302 with a signed S3 URL on objects.githubusercontent.com
        if (assetRes.status >= 300 && assetRes.status < 400) {
          const signedLocation = isAllowedGitHubDownloadLocation(
            assetRes.headers.get("location")
          );
          if (signedLocation) {
            return res.redirect(302, signedLocation.toString());
          }
        }

        if (assetRes.ok && assetRes.body) {
          res.setHeader("Content-Type", "application/vnd.android.package-archive");
          res.setHeader(
            "Content-Disposition",
            `attachment; filename="${asset.filename}"`
          );
          const contentLen = assetRes.headers.get("content-length");
          if (contentLen) {
            res.setHeader("Content-Length", contentLen);
          }
          const nodeStream = Readable.fromWeb(
            assetRes.body as unknown as NodeWebReadableStream
          );
          nodeStream.pipe(res);
          return;
        }

        // Clear stale cached asset on 404/410 and retry once? Return informative error cleanly
        if (assetRes.status === 404 || assetRes.status === 410) {
          cachedAsset = null;
        }

        return res.status(502).json({
          error: "APK_UPSTREAM_FAILED",
          message: `GitHub asset endpoint responded with status ${assetRes.status}.`,
        });
      } catch (err) {
        cachedAsset = null;
        const msg = err instanceof Error ? err.message : "Failed to fetch release asset.";
        return res.status(502).json({
          error: "APK_PROXY_ERROR",
          message: msg,
        });
      }
    }

    // Fallback when token is unset: test if repo is public
    const publicTarget = await probePublicReleaseUrl();
    if (publicTarget) {
      return res.redirect(302, publicTarget.toString());
    }

    return res.status(503).json({
      error: "GITHUB_RELEASE_TOKEN_REQUIRED",
      message:
        "This release is hosted in a private GitHub repository. Add a read-only GITHUB_RELEASE_TOKEN to server environment secrets to proxy APK downloads.",
      directUrl: DIRECT_RELEASE_URL,
    });
  });

  return router;
}
