import express from "express";
import fs from "fs";
import path from "path";
import { Readable } from "stream";
import type { ReadableStream as NodeWebReadableStream } from "stream/web";

const GITHUB_OWNER = "viboda-chamidu";
const GITHUB_REPO = "Smart-tools-";
const PUBLIC_MIRROR_REPO = "Smart-tools-policy";
const RELEASE_TAG = "v1.0.2";
const APK_FILENAME = "SmartTools-v1.0.2-release.apk";
const DIRECT_RELEASE_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/${RELEASE_TAG}/${APK_FILENAME}`;
const PUBLIC_MIRROR_API_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${PUBLIC_MIRROR_REPO}/releases/tags/${RELEASE_TAG}`;
const RELEASE_API_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/tags/${RELEASE_TAG}`;
const PLAY_STORE_ASSETS_API_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/play-store-assets?ref=main`;
const PUBLIC_ASSETS_DIR = path.resolve(process.cwd(), "public", "play-store-assets");
const GHPAGES_ASSETS_DIR = path.resolve(process.cwd(), "github-pages", "assets", "play-store-assets");
const IMAGE_EXT_RE = /\.(png|jpe?g|webp)$/i;
const SAFE_FILENAME_RE = /^[a-zA-Z0-9._-]+\.(png|jpe?g|webp)$/i;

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
    const mirrorRes = await fetch(
      `https://api.github.com/repos/${GITHUB_OWNER}/${PUBLIC_MIRROR_REPO}/releases?per_page=10`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "SmartTools-Release-Proxy",
        },
        signal: AbortSignal.timeout(5000),
      }
    );
    if (mirrorRes.ok) {
      const releases = (await mirrorRes.json()) as Array<{
        assets?: Array<{ name?: string; browser_download_url?: string }>;
      }>;
      for (const rel of Array.isArray(releases) ? releases : []) {
        const assets = Array.isArray(rel.assets) ? rel.assets : [];
        const apkAsset =
          assets.find((a) => a.name === APK_FILENAME) ||
          assets.find((a) => a.name?.toLowerCase().endsWith(".apk"));
        const allowedMirror = isAllowedGitHubDownloadLocation(
          apkAsset?.browser_download_url || null
        );
        if (allowedMirror) return allowedMirror;
      }
    }
  } catch {
    // Ignore public mirror probe errors
  }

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

  function listLocalPlayStoreAssets(): string[] {
    try {
      if (!fs.existsSync(PUBLIC_ASSETS_DIR)) return [];
      return fs
        .readdirSync(PUBLIC_ASSETS_DIR)
        .filter((f) => SAFE_FILENAME_RE.test(f) && !/app_icon/i.test(f))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    } catch {
      return [];
    }
  }

  function writeStaticManifest(files: string[]) {
    try {
      fs.mkdirSync(GHPAGES_ASSETS_DIR, { recursive: true });
      fs.writeFileSync(
        path.join(GHPAGES_ASSETS_DIR, "manifest.json"),
        JSON.stringify({ images: files.filter((f) => !/app_icon/i.test(f)) }, null, 2),
        "utf8"
      );
    } catch {
      // Ignore static manifest write errors
    }
  }

  router.get("/play-store-assets", async (_req, res) => {
    const existing = listLocalPlayStoreAssets();
    if (existing.length > 0) {
      writeStaticManifest(existing);
      return res.json({
        ready: true,
        source: "local",
        images: existing.map((f) => `/play-store-assets/${encodeURIComponent(f)}`),
        filenames: existing,
      });
    }

    const token = process.env.GITHUB_RELEASE_TOKEN?.trim() || "";
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "SmartTools-Assets-Sync",
      "X-GitHub-Api-Version": "2022-11-28",
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    try {
      const listRes = await fetch(PLAY_STORE_ASSETS_API_URL, {
        headers,
        signal: AbortSignal.timeout(12000),
      });

      if (!listRes.ok) {
        return res.json({
          ready: false,
          source: "none",
          images: [],
          reason:
            listRes.status === 404 || listRes.status === 401 || listRes.status === 403
              ? "GITHUB_RELEASE_TOKEN_REQUIRED"
              : `GITHUB_API_${listRes.status}`,
          message:
            "play-store-assets is in a private GitHub repository. Add GITHUB_RELEASE_TOKEN (Contents: Read-only) in Secrets or upload the screenshots here to copy them into the app.",
        });
      }

      const items = (await listRes.json()) as Array<{
        type?: string;
        name?: string;
        url?: string;
        download_url?: string | null;
      }>;

      if (!Array.isArray(items)) {
        return res.json({ ready: false, source: "none", images: [], reason: "EMPTY_FOLDER" });
      }

      const imageEntries = items
        .filter((it) => it.type === "file" && typeof it.name === "string" && IMAGE_EXT_RE.test(it.name))
        .sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { numeric: true }));

      if (imageEntries.length === 0) {
        return res.json({ ready: false, source: "none", images: [], reason: "NO_IMAGES" });
      }

      fs.mkdirSync(PUBLIC_ASSETS_DIR, { recursive: true });
      fs.mkdirSync(GHPAGES_ASSETS_DIR, { recursive: true });

      const savedNames: string[] = [];
      for (const entry of imageEntries) {
        const rawName = path.basename(String(entry.name)).replace(/[^a-zA-Z0-9._-]/g, "_");
        if (!SAFE_FILENAME_RE.test(rawName)) continue;

        const targetUrl = entry.url || entry.download_url || null;
        if (!targetUrl) continue;
        const parsedTarget = isAllowedGitHubDownloadLocation(targetUrl);
        if (!parsedTarget) continue;

        const dlHeaders: Record<string, string> = {
          "User-Agent": "SmartTools-Assets-Sync",
          Accept: entry.url ? "application/vnd.github.raw+json" : "*/*",
        };
        if (token) dlHeaders.Authorization = `Bearer ${token}`;

        const imgRes = await fetch(parsedTarget.toString(), {
          headers: dlHeaders,
          signal: AbortSignal.timeout(15000),
        });
        if (!imgRes.ok) continue;

        const buf = Buffer.from(await imgRes.arrayBuffer());
        if (buf.length === 0) continue;

        const pubFile = path.resolve(PUBLIC_ASSETS_DIR, rawName);
        const ghFile = path.resolve(GHPAGES_ASSETS_DIR, rawName);
        if (!pubFile.startsWith(PUBLIC_ASSETS_DIR + path.sep)) continue;
        if (!ghFile.startsWith(GHPAGES_ASSETS_DIR + path.sep)) continue;

        fs.writeFileSync(pubFile, buf);
        fs.writeFileSync(ghFile, buf);
        savedNames.push(rawName);
      }

      if (savedNames.length > 0) {
        writeStaticManifest(savedNames);
        return res.json({
          ready: true,
          source: "github_synced",
          images: savedNames.map((f) => `/play-store-assets/${encodeURIComponent(f)}`),
          filenames: savedNames,
        });
      }

      return res.json({
        ready: false,
        source: "none",
        images: [],
        reason: "DOWNLOAD_FAILED",
      });
    } catch {
      return res.json({
        ready: false,
        source: "none",
        images: [],
        reason: "SYNC_ERROR",
      });
    }
  });

  return router;
}
