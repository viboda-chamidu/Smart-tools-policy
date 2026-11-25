import { useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeftRight,
  ArrowUpRight,
  FileCode2,
  Minimize2,
  QrCode,
  ScanText,
  Video,
} from "lucide-react";
import type { ToolId } from "./ToolModal";

type FilterCategory = "All" | "Media" | "Files" | "Converters" | "AI";

interface ToolCardItem {
  id: ToolId;
  title: string;
  description: string;
  category: Exclude<FilterCategory, "All">;
  meta: string;
  spanClass: string;
  accentGradient: string;
  iconBg: string;
  icon: typeof QrCode;
}

const TOOL_CARDS: ToolCardItem[] = [
  {
    id: "qr-studio",
    title: "QR & Barcode Studio",
    description:
      "Generate crisp 512px QR codes with custom Vice City colorways and instant PNG export for links, Wi-Fi, or payloads.",
    category: "Files",
    meta: "Vector Engine · Offline Ready",
    spanClass: "md:col-span-2",
    accentGradient:
      "from-[#00B4D8]/12 via-transparent to-transparent dark:from-[#00E5FF]/14 dark:via-transparent dark:to-transparent",
    iconBg: "bg-sky-50 text-[#0284C7] dark:bg-sky-950/70 dark:text-sky-300",
    icon: QrCode,
  },
  {
    id: "image-compressor",
    title: "Image Compressor",
    description:
      "Shrink PNG and JPEG assets right in the browser using Canvas quantization with live KB savings.",
    category: "Media",
    meta: "Canvas Engine · Zero Upload",
    spanClass: "md:col-span-1",
    accentGradient:
      "from-[#FF2A85]/10 via-transparent to-transparent dark:from-[#FF2A85]/14 dark:via-transparent dark:to-transparent",
    iconBg: "bg-pink-50 text-[#DB2777] dark:bg-pink-950/70 dark:text-pink-300",
    icon: Minimize2,
  },
  {
    id: "file-converter",
    title: "File & JSON-CSV Converter",
    description:
      "Transform structured JSON arrays into clean, spreadsheet-ready CSV files with one-click copy and download.",
    category: "Files",
    meta: "Data Utility · Instant Parse",
    spanClass: "md:col-span-1",
    accentGradient:
      "from-[#FF9E00]/12 via-transparent to-transparent dark:from-[#FF9E00]/14 dark:via-transparent dark:to-transparent",
    iconBg: "bg-amber-50 text-[#D97706] dark:bg-amber-950/70 dark:text-amber-300",
    icon: FileCode2,
  },
  {
    id: "unit-converter",
    title: "Unit & Currency Converter",
    description:
      "Switch cleanly between global currencies, engineering lengths, and binary data sizes with tabular precision.",
    category: "Converters",
    meta: "Precision Math · Live Swap",
    spanClass: "md:col-span-2",
    accentGradient:
      "from-[#7C3AED]/10 via-transparent to-transparent dark:from-[#7C3AED]/16 dark:via-transparent dark:to-transparent",
    iconBg: "bg-violet-50 text-[#7C3AED] dark:bg-violet-950/70 dark:text-violet-300",
    icon: ArrowLeftRight,
  },
  {
    id: "screen-recorder",
    title: "Screen & Clip Recorder",
    description:
      "Record any browser tab or application window straight to WebM with an elapsed timer and instant preview.",
    category: "Media",
    meta: "MediaStream API · WebM VP9",
    spanClass: "md:col-span-1",
    accentGradient:
      "from-[#00B4D8]/12 via-transparent to-transparent dark:from-[#00E5FF]/14 dark:via-transparent dark:to-transparent",
    iconBg: "bg-cyan-50 text-[#0284C7] dark:bg-cyan-950/70 dark:text-cyan-300",
    icon: Video,
  },
  {
    id: "ai-extractor",
    title: "AI Text & Entity Extractor",
    description:
      "Turn raw invoices, meeting notes, or cluttered logs into clean summaries and structured key-value fields.",
    category: "AI",
    meta: "Gemini Powered · Structured Output",
    spanClass: "md:col-span-2",
    accentGradient:
      "from-[#FF2A85]/10 via-[#FF9E00]/6 to-transparent dark:from-[#FF2A85]/14 dark:via-[#FF9E00]/8 dark:to-transparent",
    iconBg: "bg-rose-50 text-[#BE185D] dark:bg-rose-950/70 dark:text-rose-300",
    icon: ScanText,
  },
];

interface SmartToolsShowcaseProps {
  onSelectTool: (toolId: ToolId) => void;
}

export function SmartToolsShowcase({ onSelectTool }: SmartToolsShowcaseProps) {
  const [activeFilter, setActiveFilter] = useState<FilterCategory>("All");
  const categories: FilterCategory[] = ["All", "Media", "Files", "Converters", "AI"];

  const filteredTools =
    activeFilter === "All"
      ? TOOL_CARDS
      : TOOL_CARDS.filter((item) => item.category === activeFilter);

  return (
    <section id="tools" className="mx-auto max-w-[1200px] px-6 py-20">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-sm font-semibold text-[#DB2777] dark:text-[#F472B6]">
            01. Interactive Bento Utilities
          </p>
          <h2 className="font-display-vice text-4xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-5xl text-balance">
            Six live tools ready inside your browser
          </h2>
          <p className="text-base text-[var(--text-secondary)]">
            Filter by workflow and click any card to open a working utility with real
            exports.
          </p>
        </div>

        {/* Interactive Filter Segmented Control */}
        <div
          role="tablist"
          aria-label="Filter smart tools"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shadow-xs"
        >
          {categories.map((cat) => {
            const isActive = activeFilter === cat;
            return (
              <button
                key={cat}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => setActiveFilter(cat)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? "bg-slate-950 text-white shadow-xs dark:bg-white dark:text-slate-950"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Asymmetric Bento Grid */}
      <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
        {filteredTools.map((tool, index) => {
          const Icon = tool.icon;
          const span =
            activeFilter === "All" ? tool.spanClass : "md:col-span-1";

          return (
            <motion.button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(tool.id)}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.35,
                delay: index * 0.05,
                ease: [0.16, 1, 0.3, 1],
              }}
              whileHover={{ y: -4, rotateX: 1.5, rotateY: -1.5 }}
              className={`vice-gradient-border group relative flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] bg-gradient-to-br ${tool.accentGradient} p-6 text-left shadow-xs transition-all duration-200 hover:shadow-lg cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF2A85] ${span}`}
              style={{ transformStyle: "preserve-3d" }}
            >
              <div>
                <div className="flex items-center justify-between gap-4">
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${tool.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] transition-colors group-hover:text-[var(--text-primary)]">
                    Open Tool
                    <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>

                <h3 className="mt-5 font-display-vice text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                  {tool.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {tool.description}
                </p>
              </div>

              <div className="mt-6 border-t border-[var(--border-subtle)] pt-3.5 text-xs font-medium text-[var(--text-muted)]">
                {tool.meta}
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
