import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowDownToLine,
  ArrowUpRight,
  Compass,
  FileText,
  QrCode,
  SlidersHorizontal,
  Video,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

interface HeroSectionProps {
  onDownloadClick: () => void;
  onQuickLaunchTool: (toolId: string) => void;
  onOpenBrowser: () => void;
}

function useAnimatedCounter(target: number, durationMs = 1100): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setValue(target);
      return;
    }

    let frameId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target, durationMs]);

  return value;
}

export function HeroSection({
  onDownloadClick,
  onQuickLaunchTool,
  onOpenBrowser,
}: HeroSectionProps) {
  const utilitiesCount = useAnimatedCounter(50, 1000);
  const maxResolution = useAnimatedCounter(4, 900);
  const searchLatencyMs = useAnimatedCounter(98, 1100);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 4, ry: -6 });
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * 10).toFixed(2)),
      ry: Number((nx * 12).toFixed(2)),
    });
  };

  const resetTilt = () => setTilt({ rx: 4, ry: -6 });

  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-transparent transition-colors duration-200"
    >
      <div className="relative mx-auto max-w-[1200px] px-6 pt-10 pb-16 lg:pt-16 lg:pb-24">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Narrative Column */}
          <div className="lg:col-span-6 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-wrap items-center justify-between gap-4"
            >
              <ThemeToggle />
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="font-display-vice text-[clamp(2.65rem,5vw,4.25rem)] font-bold leading-[1.02] tracking-tight text-[var(--text-primary)] text-balance"
            >
              Every Smart Tools utility,{" "}
              <span className="vice-gradient-text">built for daylight speed.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg"
            >
              Get the Smart Tools app APK for Android or run 50+ everyday browser
              utilities—including lossless capture, free video downloader tools, and
              a live web browser inside one glassmorphic workspace.
            </motion.p>

            {/* Primary & Secondary CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-wrap items-center gap-3.5 pt-1"
            >
              <button
                type="button"
                onClick={onDownloadClick}
                className="vice-gradient-btn inline-flex items-center gap-2.5 rounded-xl px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-[#FF2A85]/15 transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF2A85]"
              >
                <ArrowDownToLine className="h-4 w-4" />
                Download App
              </button>

              <a
                href="#tools"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3.5 text-sm font-semibold text-[var(--text-primary)] shadow-xs transition-all duration-150 hover:bg-[var(--bg-surface-muted)] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7]"
              >
                Launch Web Tools
                <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)]" />
              </a>
            </motion.div>

            {/* Clean Tabular Stats Strip */}
            <motion.dl
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-3 gap-4 border-t border-[var(--border-subtle)] pt-7 sm:gap-8"
            >
              <div>
                <dt className="text-xs font-medium text-[var(--text-muted)]">
                  Smart Utilities
                </dt>
                <dd className="mt-1 font-display-vice text-3xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                  {utilitiesCount}+
                </dd>
              </div>
              <div className="border-l border-[var(--border-subtle)] pl-4 sm:pl-6">
                <dt className="text-xs font-medium text-[var(--text-muted)]">
                  Media Engine
                </dt>
                <dd className="mt-1 font-display-vice text-3xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                  {maxResolution}K HDR
                </dd>
              </div>
              <div className="border-l border-[var(--border-subtle)] pl-4 sm:pl-6">
                <dt className="text-xs font-medium text-[var(--text-muted)]">
                  AI Search Grounding
                </dt>
                <dd className="mt-1 font-display-vice text-3xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                  {searchLatencyMs}% Live
                </dd>
              </div>
            </motion.dl>
          </div>

          {/* Right Column: Interactive Floating 3D Device Mockup */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            ref={stageRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={resetTilt}
            className="lg:col-span-6 flex items-center justify-center"
            style={{ perspective: "1200px" }}
          >
            <div
              className="animate-float-device liquid-glass w-full max-w-[520px] rounded-[28px] border p-3 transition-transform duration-200 ease-out"
              style={{
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
            >
              {/* Inner Device Frame */}
              <div className="overflow-hidden rounded-[20px] border border-[var(--border-subtle)] bg-transparent">
                {/* Top App Shell Bar */}
                <div className="liquid-glass-subtle flex items-center justify-between border-b px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#FF2A85]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#FF9E00]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#00B4D8]" />
                  </div>
                  <span className="font-mono text-[11px] font-medium text-[var(--text-muted)]">
                    smart-tools.app
                  </span>
                  <span className="text-[11px] font-semibold text-[#DB2777] dark:text-[#F472B6]">
                    Live Workspace
                  </span>
                </div>

                {/* Skyline Header Banner inside Mockup */}
                <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-[#E0F2FE] via-[#FCE7F3] to-[#FEF3C7] dark:from-slate-950 dark:via-indigo-950 dark:to-slate-900">
                  {!heroImgFailed ? (
                    <img
                      src="/src/assets/images/leonida_daylight_skyline_1795627002335.jpg"
                      alt="Coastal skyline backdrop"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="h-full w-full object-cover object-center transition-all duration-500 dark:brightness-[0.62] dark:contrast-125 dark:saturate-125"
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/15 to-transparent transition-colors duration-500 dark:from-slate-950/90 dark:via-indigo-950/55 dark:to-slate-950/35" />
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <p className="text-[11px] font-medium text-cyan-200">
                      Workspace Ready · Local &amp; Cloud Sync
                    </p>
                    <p className="font-display-vice text-2xl font-bold tracking-tight">
                      Smart Tools Hub
                    </p>
                  </div>
                </div>

                {/* Interactive Quick-Launch Tiles inside Device Mockup */}
                <div className="grid grid-cols-2 gap-2.5 p-4">
                  <button
                    type="button"
                    onClick={() => onQuickLaunchTool("qr-studio")}
                    className="liquid-glass-subtle group flex items-center gap-3 rounded-xl border p-3 text-left transition-all duration-150 hover:border-[#00B4D8]/60 cursor-pointer"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50/80 text-[#0284C7] dark:bg-sky-950/70 dark:text-sky-300">
                      <QrCode className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        QR Studio
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        Live vector export
                      </p>
                    </div>
                  </button>

                  <a
                    href="#downloader"
                    className="liquid-glass-subtle group flex items-center gap-3 rounded-xl border p-3 text-left transition-all duration-150 hover:border-[#FF2A85]/60"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-pink-50/80 text-[#DB2777] dark:bg-pink-950/70 dark:text-pink-300">
                      <Video className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        Media Studio
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        4K MP4 &amp; FLAC
                      </p>
                    </div>
                  </a>

                  <button
                    type="button"
                    onClick={onOpenBrowser}
                    className="liquid-glass-subtle group flex items-center gap-3 rounded-xl border p-3 text-left transition-all duration-150 hover:border-[#7C3AED]/60 cursor-pointer"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50/80 text-[#7C3AED] dark:bg-violet-950/70 dark:text-violet-300">
                      <Compass className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        AI Web Browser
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        Fullscreen Search
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onQuickLaunchTool("image-compressor")}
                    className="liquid-glass-subtle group flex items-center gap-3 rounded-xl border p-3 text-left transition-all duration-150 hover:border-[#FF9E00]/60 cursor-pointer"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50/80 text-[#D97706] dark:bg-amber-950/70 dark:text-amber-300">
                      <SlidersHorizontal className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        Compressor
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        Lossless shrink
                      </p>
                    </div>
                  </button>
                </div>

                {/* Bottom Action Hint inside Mockup */}
                <div className="liquid-glass-subtle flex items-center justify-between border-t px-4 py-2.5 text-[11px] text-[var(--text-muted)]">
                  <span className="flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5" />
                    6+ Instant Browser Utilities
                  </span>
                  <span className="font-mono text-[var(--text-primary)]">60 FPS UI</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
