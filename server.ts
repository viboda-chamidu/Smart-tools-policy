import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";
import { createYtDlpRouter } from "./server/ytdlpRouter.ts";

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const VENV_PYTHON = path.resolve(__dirname, ".venv", "bin", "python");
const DDG_SCRIPT_PATH = path.resolve(__dirname, "server", "ddg_search.py");

function getPythonExecutable(): string {
  return fs.existsSync(VENV_PYTHON) ? VENV_PYTHON : "python3";
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function isLikelyUrl(input: string): boolean {
  const trimmed = input.trim();
  if (/^https?:\/\//i.test(trimmed)) return true;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(trimmed) && !trimmed.includes(" ");
}

interface DdgSearchItem {
  title: string;
  url: string;
  domain: string;
  snippet: string;
}

async function runPythonDuckDuckGoSearch(
  query: string,
  maxResults = 8
): Promise<{ results: DdgSearchItem[]; backendUsed?: string; error?: string }> {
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
    results?: DdgSearchItem[];
    backendUsed?: string;
    error?: string;
  };
  return {
    results: Array.isArray(parsed.results) ? parsed.results : [],
    backendUsed: parsed.backendUsed,
    error: parsed.error,
  };
}

function buildFallbackSummaryFromDdg(
  query: string,
  sources: DdgSearchItem[]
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "8mb" }));

  // Mount yt-dlp-wrap REST & SSE Web API Wrapper
  app.use("/api/ytdlp", createYtDlpRouter());

  // AI Web Browser — Python Web Search Endpoint
  app.post("/api/browser/search", async (req, res) => {
    try {
      const rawQuery = typeof req.body?.query === "string" ? req.body.query.trim() : "";
      if (!rawQuery) {
        return res.status(400).json({ error: "Please enter a search query or URL." });
      }

      const targetIsUrl = isLikelyUrl(rawQuery);
      const normalizedUrl =
        targetIsUrl && !/^https?:\/\//i.test(rawQuery) ? `https://${rawQuery}` : rawQuery;

      const ddgData = await runPythonDuckDuckGoSearch(rawQuery, 8);
      const sources = ddgData.results;

      if (sources.length === 0 && ddgData.error) {
        return res.status(502).json({
          error: `Web search returned no results: ${ddgData.error}`,
        });
      }

      let summary = buildFallbackSummaryFromDdg(rawQuery, sources);

      // Synthesize a clean executive overview grounded in the live Python search results
      if (process.env.GEMINI_API_KEY && sources.length > 0) {
        try {
          const ai = getGeminiClient();
          const digest = sources
            .slice(0, 6)
            .map(
              (item, idx) =>
                `[${idx + 1}] ${item.title} (${item.domain})\nURL: ${item.url}\nSnippet: ${item.snippet}`
            )
            .join("\n\n");

          const response = await ai.models.generateContent({
            model: "gemini-4-hydrogen",
            contents: `User Query: "${rawQuery}"\n\nLive Web Search Results:\n${digest}\n\nWrite a crisp 2-3 sentence executive summary grounded strictly in these results, followed by 4 concise bullet points starting with '- '.`,
            config: {
              systemInstruction:
                "You are the Smart Tools AI Web Browser summarizer. Base your summary strictly on the provided live web search results. Output one short summary paragraph followed by 4 concise '- ' bullet points. No markdown headers or code fences.",
            },
          });
          if (response.text?.trim()) {
            summary = response.text.trim();
          }
        } catch (aiErr) {
          console.warn(
            "[/api/browser/search] Gemini summary skipped, using search snippets:",
            aiErr instanceof Error ? aiErr.message : aiErr
          );
        }
      }

      return res.json({
        query: rawQuery,
        normalizedUrl: targetIsUrl ? normalizedUrl : null,
        summary,
        sources,
        searchQueries: [],
        searchProvider: "AI Web Search",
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

  // Smart Tools Mini-Tool — AI Text & Image Extractor
  app.post("/api/tools/extract", async (req, res) => {
    try {
      const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
      const imageBase64 =
        typeof req.body?.imageBase64 === "string" ? req.body.imageBase64.trim() : "";
      const mimeType =
        typeof req.body?.mimeType === "string" ? req.body.mimeType.trim() : "image/png";
      const mode = typeof req.body?.mode === "string" ? req.body.mode : "structured";

      if (!text && !imageBase64) {
        return res.status(400).json({
          error: "Provide source text or upload an image to extract content.",
        });
      }

      const ai = getGeminiClient();
      const parts: Array<
        { text: string } | { inlineData: { data: string; mimeType: string } }
      > = [];

      if (imageBase64) {
        parts.push({
          inlineData: {
            data: imageBase64,
            mimeType,
          },
        });
      }

      const instruction =
        mode === "plain"
          ? "Extract all readable text cleanly, preserving logical reading order and removing formatting noise."
          : "Extract the clean text, identify the document/content type, summarize the core message in 1-2 sentences, and list key extracted entities (dates, amounts, emails, URLs, names, or action items).";

      parts.push({
        text: text ? `${instruction}\n\nSource content:\n${text}` : instruction,
      });

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: { parts },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              contentType: {
                type: Type.STRING,
                description:
                  "Detected type such as Invoice, Article, Notes, Receipt, or Screenshot",
              },
              summary: {
                type: Type.STRING,
                description: "Concise 1-2 sentence summary of the extracted text",
              },
              cleanedText: {
                type: Type.STRING,
                description: "Normalized, clean extracted text",
              },
              entities: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    value: { type: Type.STRING },
                  },
                },
                description: "Key structured fields or entities found in the text",
              },
            },
          },
        },
      });

      const raw = (response.text ?? "{}").trim();
      const parsed = JSON.parse(raw);
      return res.json(parsed);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to extract text with Gemini.";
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
    console.log(`Smart Tools Suite server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
