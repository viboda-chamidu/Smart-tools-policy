import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import { fileURLToPath } from "url";
import { createYtDlpRouter } from "./server/ytdlpRouter.ts";
import { createApkRouter } from "./server/apkRouter.ts";

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const VENV_PYTHON = path.resolve(__dirname, ".venv", "bin", "python");
const DDG_SCRIPT_PATH = path.resolve(__dirname, "server", "ddg_search.py");

function getPythonExecutable(): string {
  return fs.existsSync(VENV_PYTHON) ? VENV_PYTHON : "python3";
}

function isLikelyUrl(input: string): boolean {
  const trimmed = input.trim();
  if (/^https?:\/\//i.test(trimmed)) return true;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(trimmed) && !trimmed.includes(" ");
}

interface SearchResultItem {
  title: string;
  url: string;
  domain: string;
  snippet: string;
}

async function runPythonWebSearch(
  query: string,
  maxResults = 8
): Promise<{ results: SearchResultItem[]; error?: string }> {
  const pythonBin = getPythonExecutable();
  const { stdout } = await execFileAsync(
    pythonBin,
    [DDG_SCRIPT_PATH, query, String(maxResults)],
    {
      timeout: 18000,
      maxBuffer: 2 * 1024 * 1024,
      env: { ...process.env, PYTHONIOENCODING: "utf-8" },
    }
  );
  const parsed = JSON.parse(stdout.trim() || "{}") as {
    results?: SearchResultItem[];
    error?: string;
  };
  return {
    results: Array.isArray(parsed.results) ? parsed.results : [],
    error: parsed.error,
  };
}

function buildSearchOverview(
  query: string,
  sources: SearchResultItem[]
): string {
  if (sources.length === 0) {
    return `No web results were returned for "${query}". Try refining your search terms.`;
  }
  const lead = `Found ${sources.length} live web results for "${query}". Top sources include ${sources
    .slice(0, 3)
    .map((s) => s.domain)
    .join(", ")}.`;
  const bullets = sources
    .slice(0, 4)
    .map((s) => `- ${s.title}: ${s.snippet || s.url}`);
  return [lead, ...bullets].join("\n");
}

function extractStructuredEntitiesLocal(text: string, mode: string) {
  const cleanedText = text.replace(/\s+/g, " ").trim();

  // Detect document type heuristically
  let contentType = "Notes / Text";
  if (/invoice|subtotal|total due|bill to|tax/i.test(cleanedText)) {
    contentType = "Invoice / Billing";
  } else if (/receipt|paid|order #|transaction/i.test(cleanedText)) {
    contentType = "Receipt / Order";
  } else if (/error|warn|exception|stack|http|\[\d{4}-/i.test(cleanedText)) {
    contentType = "System Log";
  } else if (/agenda|meeting|action item|minutes|attendees/i.test(cleanedText)) {
    contentType = "Meeting Notes";
  }

  const entities: Array<{ label: string; value: string }> = [];
  const seen = new Set<string>();
  const addEntity = (label: string, value: string) => {
    const cleanVal = value.trim();
    if (!cleanVal) return;
    const key = `${label.toLowerCase()}::${cleanVal.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    entities.push({ label, value: cleanVal });
  };

  // Key: Value segments separated by bullet dot, pipe, or newlines
  const segments = text.split(/[·|\n]+/).map((s) => s.trim()).filter(Boolean);
  for (const seg of segments) {
    const kv = seg.match(/^([A-Za-z][A-Za-z0-9 #/&-]{1,26}):\s*(.+)$/);
    if (kv) {
      addEntity(kv[1].trim(), kv[2].trim());
    }
    const idMatch = seg.match(/\b(Invoice|Order|Ticket|Ref)\s*(?:#|No\.?:?)?\s*([A-Z0-9-]{3,})\b/i);
    if (idMatch) {
      addEntity(`${idMatch[1]} ID`, `#${idMatch[2]}`);
    }
  }

  // Extract amounts / currency values
  const currencyMatches = cleanedText.match(/(?:[$€£¥]|LKR|USD|EUR)\s?\d[\d,]*(?:\.\d{1,2})?/gi) || [];
  currencyMatches.forEach((m) => addEntity("Amount", m));

  // Extract emails
  const emailMatches = cleanedText.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [];
  emailMatches.forEach((m) => addEntity("Email", m));

  // Extract URLs
  const urlMatches = cleanedText.match(/https?:\/\/[^\s,]+/gi) || [];
  urlMatches.forEach((m) => addEntity("URL", m));

  // Extract dates
  const dateMatches =
    cleanedText.match(
      /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4}\b|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/gi
    ) || [];
  dateMatches.forEach((m) => addEntity("Date", m));

  // Extract phone numbers
  const phoneMatches = cleanedText.match(/(?:\+\d{1,3}[\s-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}/g) || [];
  phoneMatches.forEach((m) => addEntity("Phone", m));

  const sentences = cleanedText
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s.length > 0);
  const summary =
    mode === "plain"
      ? cleanedText
      : sentences.slice(0, 2).join(" ") || cleanedText.slice(0, 200);

  return {
    contentType,
    summary,
    cleanedText,
    entities: entities.slice(0, 12),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "8mb" }));

  // Allow static GitHub Pages frontend to call public stateless APK & media APIs
  app.use(["/api/ytdlp", "/api/apk"], (req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type, X-Media-Cookies, X-Cookies-Mode"
    );
    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }
    return next();
  });

  // Mount media download REST & SSE Web API Wrapper
  app.use("/api/ytdlp", createYtDlpRouter());

  // Mount private GitHub APK release proxy
  app.use("/api/apk", createApkRouter());

  // Serve cached Play Store screenshots with strong browser cache headers
  app.use(
    "/play-store-assets",
    express.static(path.resolve(__dirname, "public", "play-store-assets"), {
      maxAge: "7d",
      immutable: true,
    })
  );

  // Integrated Web Browser — Python Web Search Endpoint (No external LLM API)
  app.post("/api/browser/search", async (req, res) => {
    try {
      const rawQuery = typeof req.body?.query === "string" ? req.body.query.trim() : "";
      if (!rawQuery) {
        return res.status(400).json({ error: "Please enter a search query or URL." });
      }

      const targetIsUrl = isLikelyUrl(rawQuery);
      const normalizedUrl =
        targetIsUrl && !/^https?:\/\//i.test(rawQuery) ? `https://${rawQuery}` : rawQuery;

      const searchData = await runPythonWebSearch(rawQuery, 8);
      const sources = searchData.results;

      if (sources.length === 0 && searchData.error) {
        return res.status(502).json({
          error: `Web search returned no results: ${searchData.error}`,
        });
      }

      const summary = buildSearchOverview(rawQuery, sources);

      return res.json({
        query: rawQuery,
        normalizedUrl: targetIsUrl ? normalizedUrl : null,
        summary,
        sources,
        searchQueries: [],
        searchProvider: "Web Search",
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to complete live web search.";
      console.error("[/api/browser/search] Error:", message);
      return res.status(500).json({ error: message });
    }
  });

  // Smart Tools Mini-Tool — Local Structured Text & Entity Extractor (No external LLM API)
  app.post("/api/tools/extract", async (req, res) => {
    try {
      const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
      const mode = typeof req.body?.mode === "string" ? req.body.mode : "structured";

      if (!text) {
        return res.status(400).json({
          error: "Provide source text to extract structured entities.",
        });
      }

      const result = extractStructuredEntitiesLocal(text, mode);
      return res.json(result);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to extract structured text.";
      console.error("[/api/tools/extract] Error:", message);
      return res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Smart Tools server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
