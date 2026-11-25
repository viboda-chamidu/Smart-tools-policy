import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import QRCode from "qrcode";
import {
  ArrowLeftRight,
  Check,
  Copy,
  Download,
  Loader2,
  Play,
  Square,
  Upload,
  X,
} from "lucide-react";

export type ToolId =
  | "qr-studio"
  | "file-converter"
  | "image-compressor"
  | "unit-converter"
  | "screen-recorder"
  | "ai-extractor";

interface ToolModalProps {
  toolId: ToolId | null;
  onClose: () => void;
}

const TOOL_TITLES: Record<ToolId, { title: string; subtitle: string }> = {
  "qr-studio": {
    title: "QR & Barcode Studio",
    subtitle: "Generate crisp high-DPI QR codes with custom Vice City palettes.",
  },
  "file-converter": {
    title: "File & Data Converter",
    subtitle: "Convert JSON to CSV or re-encode images directly in your browser.",
  },
  "image-compressor": {
    title: "Image Compressor",
    subtitle: "Client-side Canvas compression with real-time byte savings.",
  },
  "unit-converter": {
    title: "Unit & Currency Converter",
    subtitle: "Instant precision conversions across engineering and global currencies.",
  },
  "screen-recorder": {
    title: "Screen & Clip Recorder",
    subtitle: "Capture tab, window, or desktop video cleanly in WebM format.",
  },
  "ai-extractor": {
    title: "Text & Entity Extractor",
    subtitle: "Extract clean text, summaries, and key structured fields from notes or logs.",
  },
};

export function ToolModal({ toolId, onClose }: ToolModalProps) {
  useEffect(() => {
    if (!toolId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toolId, onClose]);

  const meta = toolId ? TOOL_TITLES[toolId] : null;

  return (
    <>
      <AnimatePresence>
        {toolId && (
          <motion.div
            key="tool-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm"
          />
        )}
      </AnimatePresence>

      {toolId && meta && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tool-modal-title"
        >
          <motion.div
            key={toolId}
            layoutId={`tool-shell-${toolId}`}
            transition={{
              layout: { type: "spring", stiffness: 320, damping: 30, mass: 0.85 },
            }}
            className="vice-gradient-border pointer-events-auto relative w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-5">
              <div>
                <motion.h3
                  layoutId={`tool-title-${toolId}`}
                  id="tool-modal-title"
                  className="font-display-vice text-2xl font-bold tracking-tight text-[var(--text-primary)]"
                >
                  {meta.title}
                </motion.h3>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.08, duration: 0.2 }}
                  className="mt-0.5 text-sm text-[var(--text-secondary)]"
                >
                  {meta.subtitle}
                </motion.p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close tool modal"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="max-h-[75vh] overflow-y-auto p-6"
            >
              {toolId === "qr-studio" && <QrStudioTool />}
              {toolId === "file-converter" && <FileConverterTool />}
              {toolId === "image-compressor" && <ImageCompressorTool />}
              {toolId === "unit-converter" && <UnitConverterTool />}
              {toolId === "screen-recorder" && <ScreenRecorderTool />}
              {toolId === "ai-extractor" && <AiExtractorTool />}
            </motion.div>
          </motion.div>
        </div>
      )}
    </>
  );
}

function QrStudioTool() {
  const [text, setText] = useState("https://smart-tools.app/leonida");
  const [fgColor, setFgColor] = useState("#0F172A");
  const [dataUrl, setDataUrl] = useState<string>("");

  const palette = [
    { label: "Obsidian", hex: "#0F172A" },
    { label: "Vice Pink", hex: "#DB2777" },
    { label: "Ocean Cyan", hex: "#0284C7" },
    { label: "Palm Violet", hex: "#7C3AED" },
  ];

  useEffect(() => {
    const content = text.trim() || "https://smart-tools.app";
    QRCode.toDataURL(content, {
      width: 512,
      margin: 2,
      color: {
        dark: fgColor,
        light: "#FFFFFF",
      },
    })
      .then(setDataUrl)
      .catch(() => setDataUrl(""));
  }, [text, fgColor]);

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-12 items-center">
      <div className="sm:col-span-7 space-y-4">
        <div>
          <label
            htmlFor="qr-input"
            className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
          >
            Destination URL or Text
          </label>
          <input
            id="qr-input"
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Enter URL, Wi-Fi config, or text..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#0284C7] focus:bg-[var(--bg-surface)] focus:outline-none"
          />
        </div>

        <div>
          <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
            Foreground Color
          </p>
          <div className="flex flex-wrap gap-2">
            {palette.map((swatch) => (
              <button
                key={swatch.hex}
                type="button"
                onClick={() => setFgColor(swatch.hex)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  fgColor === swatch.hex
                    ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-950"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
                }`}
              >
                <span
                  className="h-3 w-3 rounded-full border border-white/40"
                  style={{ backgroundColor: swatch.hex }}
                />
                {swatch.label}
              </button>
            ))}
          </div>
        </div>

        {dataUrl && (
          <a
            href={dataUrl}
            download="smart-tools-qr.png"
            className="vice-gradient-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm"
          >
            <Download className="h-4 w-4" />
            Download PNG (512px)
          </a>
        )}
      </div>

      <div className="sm:col-span-5 flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5">
        {dataUrl ? (
          <img
            src={dataUrl}
            alt="Generated QR code"
            className="h-44 w-44 rounded-xl border border-slate-200 bg-white p-2 shadow-xs"
          />
        ) : (
          <div className="flex h-44 w-44 items-center justify-center text-xs text-[var(--text-muted)]">
            Generating QR...
          </div>
        )}
      </div>
    </div>
  );
}

function FileConverterTool() {
  const [jsonInput, setJsonInput] = useState(
    '[\n  {"tool": "QR Studio", "platform": "All", "latencyMs": 12},\n  {"tool": "Media Studio", "platform": "Desktop", "latencyMs": 45},\n  {"tool": "AI Browser", "platform": "Cloud", "latencyMs": 180}\n]'
  );
  const [csvOutput, setCsvOutput] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const convertJsonToCsv = () => {
    try {
      setError("");
      const parsed = JSON.parse(jsonInput);
      const rows = Array.isArray(parsed) ? parsed : [parsed];
      if (!rows.length || typeof rows[0] !== "object") {
        setError("Provide an array of JSON objects to convert.");
        return;
      }
      const headers = Array.from(
        new Set(rows.flatMap((row) => Object.keys(row as Record<string, unknown>)))
      );
      const lines = [
        headers.join(","),
        ...rows.map((row) =>
          headers
            .map((h) => {
              const raw = (row as Record<string, unknown>)[h] ?? "";
              const str = String(raw).replace(/"/g, '""');
              return str.includes(",") || str.includes('"') ? `"${str}"` : str;
            })
            .join(",")
        ),
      ];
      setCsvOutput(lines.join("\n"));
    } catch {
      setError("Invalid JSON syntax. Please check brackets and quotes.");
    }
  };

  useEffect(() => {
    convertJsonToCsv();
  }, []);

  const downloadCsv = () => {
    if (!csvOutput) return;
    const blob = new Blob([csvOutput], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "converted-data.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyCsv = async () => {
    if (!csvOutput) return;
    await navigator.clipboard.writeText(csvOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="json-source"
            className="text-xs font-semibold text-[var(--text-secondary)]"
          >
            Source JSON Array
          </label>
          <button
            type="button"
            onClick={convertJsonToCsv}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 cursor-pointer"
          >
            Convert to CSV
          </button>
        </div>
        <textarea
          id="json-source"
          rows={5}
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3 font-mono text-xs text-[var(--text-primary)] focus:border-[#0284C7] focus:bg-[var(--bg-surface)] focus:outline-none"
        />
      </div>

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
          {error}
        </p>
      )}

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">
            CSV Output
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? "Copied" : "Copy"}
            </button>
            <button
              type="button"
              onClick={downloadCsv}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0284C7] px-3 py-1 text-xs font-semibold text-white hover:bg-[#0369A1] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Save CSV
            </button>
          </div>
        </div>
        <pre className="max-h-40 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-slate-950 p-3 font-mono text-xs text-cyan-200">
          {csvOutput || "Click Convert to CSV to generate output."}
        </pre>
      </div>
    </div>
  );
}

function ImageCompressorTool() {
  const [quality, setQuality] = useState(72);
  const [originalSizeKb, setOriginalSizeKb] = useState<number>(0);
  const [compressedSizeKb, setCompressedSizeKb] = useState<number>(0);
  const [compressedUrl, setCompressedUrl] = useState<string>("");
  const [fileName, setFileName] = useState<string>("leonida_skyline.jpg");
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);

  const runCompression = (img: HTMLImageElement, q: number) => {
    const canvas = document.createElement("canvas");
    const maxW = 1280;
    const scale = Math.min(1, maxW / img.naturalWidth);
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        setCompressedSizeKb(Math.round(blob.size / 1024));
        setCompressedUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
      },
      "image/jpeg",
      q / 100
    );
  };

  const loadSampleImage = () => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = async () => {
      try {
        const res = await fetch(
          "/src/assets/images/leonida_daylight_skyline_1795627002335.jpg"
        );
        const blob = await res.blob();
        setOriginalSizeKb(Math.round(blob.size / 1024));
      } catch {
        setOriginalSizeKb(420);
      }
      setFileName("leonida_daylight_skyline.jpg");
      setSourceImg(img);
      runCompression(img, quality);
    };
    img.src = "/src/assets/images/leonida_daylight_skyline_1795627002335.jpg";
  };

  useEffect(() => {
    loadSampleImage();
  }, []);

  useEffect(() => {
    if (sourceImg) runCompression(sourceImg, quality);
  }, [quality]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOriginalSizeKb(Math.max(1, Math.round(file.size / 1024)));
    setFileName(file.name.replace(/\.[^.]+$/, "") + "-compressed.jpg");
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setSourceImg(img);
        runCompression(img, quality);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const savings =
    originalSizeKb > 0
      ? Math.max(
          0,
          Math.round(((originalSizeKb - compressedSizeKb) / originalSizeKb) * 100)
        )
      : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer">
          <Upload className="h-4 w-4 text-[#0284C7]" />
          Choose Image
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        <div className="flex items-center gap-3 text-xs tabular-nums">
          <span className="text-[var(--text-muted)]">
            Original: {originalSizeKb} KB
          </span>
          <span className="font-semibold text-[var(--text-primary)]">
            Output: {compressedSizeKb} KB
          </span>
          <span className="font-semibold text-[#DB2777] dark:text-[#F472B6]">
            -{savings}% saved
          </span>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)] mb-1.5">
          <span>JPEG Quality</span>
          <span className="font-mono tabular-nums">{quality}%</span>
        </div>
        <input
          type="range"
          min={15}
          max={95}
          value={quality}
          onChange={(e) => setQuality(Number(e.target.value))}
          className="w-full accent-[#FF2A85]"
        />
      </div>

      {compressedUrl && (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]">
            <img
              src={compressedUrl}
              alt="Compressed preview"
              className="h-48 w-full object-cover"
            />
          </div>
          <a
            href={compressedUrl}
            download={fileName}
            className="vice-gradient-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm"
          >
            <Download className="h-4 w-4" />
            Download Compressed JPEG
          </a>
        </div>
      )}
    </div>
  );
}

function UnitConverterTool() {
  type Category = "currency" | "length" | "data";
  const [category, setCategory] = useState<Category>("currency");
  const [amount, setAmount] = useState<string>("100");
  const [fromUnit, setFromUnit] = useState<string>("USD");
  const [toUnit, setToUnit] = useState<string>("EUR");

  const unitsByCategory: Record<Category, Record<string, number>> = {
    currency: { USD: 1, EUR: 0.92, GBP: 0.79, JPY: 151.4, CAD: 1.38 },
    length: { Meters: 1, Kilometers: 0.001, Miles: 0.000621371, Feet: 3.28084 },
    data: {
      Megabytes: 1,
      Gigabytes: 0.0009765625,
      Kilobytes: 1024,
      Terabytes: 0.00000095367,
    },
  };

  const handleCategoryChange = (next: Category) => {
    setCategory(next);
    const keys = Object.keys(unitsByCategory[next]);
    setFromUnit(keys[0]);
    setToUnit(keys[1]);
  };

  const num = parseFloat(amount) || 0;
  const map = unitsByCategory[category];
  const baseValue = num / (map[fromUnit] || 1);
  const converted = baseValue * (map[toUnit] || 1);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1 rounded-xl bg-[var(--bg-surface-muted)] p-1">
        {(["currency", "length", "data"] as Category[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => handleCategoryChange(cat)}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold capitalize transition-colors cursor-pointer ${
              category === cat
                ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-7 items-end">
        <div className="sm:col-span-3 space-y-1.5">
          <label className="block text-xs font-semibold text-[var(--text-secondary)]">
            From
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2.5 font-mono text-sm text-[var(--text-primary)] focus:border-[#0284C7] focus:bg-[var(--bg-surface)] focus:outline-none tabular-nums"
            />
            <select
              value={fromUnit}
              onChange={(e) => setFromUnit(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              {Object.keys(map).map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="sm:col-span-1 flex justify-center pb-1">
          <button
            type="button"
            onClick={() => {
              setFromUnit(toUnit);
              setToUnit(fromUnit);
            }}
            aria-label="Swap units"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
        </div>

        <div className="sm:col-span-3 space-y-1.5">
          <label className="block text-xs font-semibold text-[var(--text-secondary)]">
            Converted
          </label>
          <div className="flex gap-2">
            <div className="w-full rounded-xl border border-[var(--border-subtle)] bg-slate-950 px-3 py-2.5 font-mono text-sm font-semibold text-cyan-300 tabular-nums">
              {converted.toLocaleString(undefined, { maximumFractionDigits: 4 })}
            </div>
            <select
              value={toUnit}
              onChange={(e) => setToUnit(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              {Object.keys(map).map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}

function ScreenRecorderTool() {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [error, setError] = useState<string>("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);

  const startCapture = async () => {
    setError("");
    setVideoUrl("");
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: "video/webm" });
        setVideoUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        setRecording(false);
      };

      recorder.start();
      setRecording(true);
      setSeconds(0);
      timerRef.current = window.setInterval(() => {
        setSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setError(
        "Screen capture permission was declined or is restricted in this embedded preview frame. In the desktop or standalone web app, click Start Capture to record any window or tab."
      );
    }
  };

  const stopCapture = () => {
    recorderRef.current?.stop();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4">
        <div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            {recording ? "Recording Display Stream" : "Ready to Record"}
          </p>
          <p className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
            Elapsed: {String(Math.floor(seconds / 60)).padStart(2, "0")}:
            {String(seconds % 60).padStart(2, "0")} · WebM VP9
          </p>
        </div>

        {!recording ? (
          <button
            type="button"
            onClick={startCapture}
            className="vice-gradient-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            <Play className="h-4 w-4" />
            Start Capture
          </button>
        ) : (
          <button
            type="button"
            onClick={stopCapture}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 cursor-pointer"
          >
            <Square className="h-4 w-4" />
            Stop Recording
          </button>
        )}
      </div>

      {error && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
          {error}
        </p>
      )}

      {videoUrl && (
        <div className="space-y-3">
          <video
            src={videoUrl}
            controls
            className="w-full rounded-xl border border-[var(--border-subtle)]"
          />
          <a
            href={videoUrl}
            download="smart-tools-capture.webm"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950"
          >
            <Download className="h-4 w-4" />
            Save WebM Clip
          </a>
        </div>
      )}
    </div>
  );
}

interface ExtractedResult {
  contentType?: string;
  summary?: string;
  cleanedText?: string;
  entities?: Array<{ label: string; value: string }>;
}

function AiExtractorTool() {
  const [inputText, setInputText] = useState(
    "Invoice #LN-8492 · Ocean Drive Media Lab · Date: Nov 25, 2026 · Total Due: $1,240.00 · Contact: billing@oceandrive.studio · Deliverable: 4K Color Master & Stereo Stems."
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ExtractedResult | null>(null);

  const handleExtract = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/tools/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: inputText, mode: "structured" }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Extraction failed");
      }
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not run extraction.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label
          htmlFor="extractor-input"
          className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
        >
          Paste Unstructured Notes, Receipts, or Logs
        </label>
        <textarea
          id="extractor-input"
          rows={4}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3 text-sm text-[var(--text-primary)] focus:border-[#0284C7] focus:bg-[var(--bg-surface)] focus:outline-none"
        />
      </div>

      <button
        type="button"
        onClick={handleExtract}
        disabled={loading}
        className="vice-gradient-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        {loading ? "Extracting..." : "Extract Structured Data"}
      </button>

      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
          {error}
        </p>
      )}

      {result && (
        <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              Detected Type: {result.contentType || "Document"}
            </span>
          </div>
          {result.summary && (
            <p className="text-sm leading-relaxed text-[var(--text-primary)]">
              {result.summary}
            </p>
          )}
          {result.entities && result.entities.length > 0 && (
            <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-2 border-t border-[var(--border-subtle)]">
              {result.entities.map((ent, idx) => (
                <div
                  key={idx}
                  className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2"
                >
                  <dt className="text-[11px] font-medium text-[var(--text-muted)]">
                    {ent.label}
                  </dt>
                  <dd className="text-xs font-semibold text-[var(--text-primary)]">
                    {ent.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
    </div>
  );
}
