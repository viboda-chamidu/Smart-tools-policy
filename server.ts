import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";
import { createYtDlpRouter } from "./server/ytdlpRouter.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "8mb" }));

  // Mount yt-dlp-wrap REST & SSE Web API Wrapper
  app.use("/api/ytdlp", createYtDlpRouter());

  // AI Web Browser — Google Search Grounding Endpoint
  app.post("/api/browser/search", async (req, res) => {
    try {
      const rawQuery = typeof req.body?.query === "string" ? req.body.query.trim() : "";
      if (!rawQuery) {
        return res.status(400).json({ error: "Please enter a search query or URL." });
      }

      const ai = getGeminiClient();
      const targetIsUrl = isLikelyUrl(rawQuery);
      const normalizedUrl =
        targetIsUrl && !/^https?:\/\//i.test(rawQuery) ? `https://${rawQuery}` : rawQuery;

      const tools = targetIsUrl
        ? [{ googleSearch: {} }, { urlContext: {} }]
        : [{ googleSearch: {} }];

      const prompt = targetIsUrl
        ? `Analyze and summarize the web page or domain ${normalizedUrl} using live search and URL context. Provide an executive summary (2-3 concise sentences), 4 key takeaways as bullet points, and notable context about the site or topic.`
        : `Search the live web for: "${rawQuery}". Provide a crisp, accurate executive summary (2-3 sentences), followed by 4 well-organized key findings or facts with specific dates, numbers, and names where relevant.`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction:
            "You are the Smart Tools AI Web Browser engine. Deliver clear, factual, up-to-date answers grounded in Google Search results. Format cleanly with a short opening summary paragraph followed by concise bullet points starting with '- '. Do not use markdown code fences or meta commentary.",
          tools,
        },
      });

      const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
      const rawChunks = groundingMetadata?.groundingChunks ?? [];

      const seenUrls = new Set<string>();
      const sources: Array<{ title: string; url: string; domain: string }> = [];

      for (const chunk of rawChunks) {
        const uri = chunk.web?.uri;
        const title = chunk.web?.title;
        if (uri && !seenUrls.has(uri)) {
          seenUrls.add(uri);
          let domain = uri;
          try {
            domain = new URL(uri).hostname.replace(/^www\./, "");
          } catch {
            domain = uri;
          }
          sources.push({
            title: title || domain,
            url: uri,
            domain,
          });
        }
      }

      const searchQueries = groundingMetadata?.webSearchQueries ?? [];

      return res.json({
        query: rawQuery,
        normalizedUrl: targetIsUrl ? normalizedUrl : null,
        summary: response.text ?? "No summary could be generated for this query.",
        sources,
        searchQueries,
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to complete Google Search request.";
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
