import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import QRCode from "qrcode";
import { ChevronLeft, ChevronRight, Clock, Download, Smartphone, Volume2, VolumeX } from "lucide-react";
import {
  CameraApertureIcon,
  FilesStorageIcon,
  MicrophoneWaveIcon,
  PrivacyShieldIcon,
  SensorsGyroIcon,
} from "./LegalAnimatedIcons";

/**
 * ============================================================================
 * ANDROID APP RELEASE CONFIGURATION
 * Update PLAY_STORE_URL when the Google Play Store listing goes live.
 * ============================================================================
 */
export const ANDROID_APP_CONFIG = {
  appName: "Smart Tools",
  developerName: "incgo",
  version: "v1.0.2",
  tagline: "Every pocket utility, camera scanner, audio studio, and local file tool—crafted for speed.",
  statusLabel: "Release v1.0.2 Live",
  playStoreUrl: "[PLAY_STORE_URL]",
};

const DEMO_VIDEO_URL =
  "https://skdjztqjtensqmsucoke.supabase.co/storage/v1/object/public/updates/9ef29aca7297b78852d9d19e19e758c1.mp4";

interface AndroidAppShowcaseProps {
  onDownloadApk: () => void;
}

export function AndroidAppShowcase({ onDownloadApk }: AndroidAppShowcaseProps) {
  const [qrSvg, setQrSvg] = useState<string>("");
  const [tilt, setTilt] = useState({ rx: 3, ry: -5 });
  const [comingSoonNotice, setComingSoonNotice] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [videoAspect, setVideoAspect] = useState("768 / 576");
  const [slides, setSlides] = useState<string[]>([]);
  const [slideIndex, setSlideIndex] = useState(0);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [slideAspect, setSlideAspect] = useState<string>("768 / 1376");
  const [isPortraitSlide, setIsPortraitSlide] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const objectUrls: string[] = [];

    async function loadAndCacheAllSlides() {
      try {
        const res = await fetch("/api/apk/play-store-assets");
        if (!res.ok) return;
        const data = (await res.json()) as { ready?: boolean; images?: string[] } | null;
        if (!data?.ready || !Array.isArray(data.images) || data.images.length === 0) return;

        const cache =
          typeof window !== "undefined" && "caches" in window
            ? await window.caches.open("smart-tools-play-assets-v1").catch(() => null)
            : null;

        const firstDims = { w: 768, h: 1376 };
        const cachedUrls = await Promise.all(
          data.images.map(async (imgUrl, idx) => {
            try {
              let response: Response | undefined = cache
                ? await cache.match(imgUrl)
                : undefined;
              if (!response || !response.ok) {
                const netRes = await fetch(imgUrl, { cache: "force-cache" });
                if (netRes.ok) {
                  if (cache) {
                    await cache.put(imgUrl, netRes.clone()).catch(() => {});
                  }
                  response = netRes;
                }
              }
              if (response && response.ok) {
                const blob = await response.blob();
                const objUrl = URL.createObjectURL(blob);
                objectUrls.push(objUrl);
                const preImg = new Image();
                preImg.src = objUrl;
                await preImg.decode().catch(() => {});
                if (idx === 0 && preImg.naturalWidth > 0 && preImg.naturalHeight > 0) {
                  firstDims.w = preImg.naturalWidth;
                  firstDims.h = preImg.naturalHeight;
                }
                return objUrl;
              }
            } catch {
              // Fallback to direct URL if cache/blob fails
            }
            const fallbackImg = new Image();
            fallbackImg.src = imgUrl;
            await fallbackImg.decode().catch(() => {});
            if (idx === 0 && fallbackImg.naturalWidth > 0 && fallbackImg.naturalHeight > 0) {
              firstDims.w = fallbackImg.naturalWidth;
              firstDims.h = fallbackImg.naturalHeight;
            }
            return imgUrl;
          })
        );

        if (!cancelled && cachedUrls.length > 0) {
          setSlideAspect(`${firstDims.w} / ${firstDims.h}`);
          setIsPortraitSlide(firstDims.h >= firstDims.w);
          setSlides(cachedUrls);
          setSlideIndex(0);
        }
      } catch {
        // Ignore transient asset fetch errors
      }
    }

    loadAndCacheAllSlides();

    return () => {
      cancelled = true;
      objectUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideDir(1);
      setSlideIndex((prev) => (prev + 1) % slides.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const handleSlideLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (naturalWidth > 0 && naturalHeight > 0) {
      const nextAspect = `${naturalWidth} / ${naturalHeight}`;
      setSlideAspect((prev) => (prev === nextAspect ? prev : nextAspect));
      const nextPortrait = naturalHeight >= naturalWidth;
      setIsPortraitSlide((prev) => (prev === nextPortrait ? prev : nextPortrait));
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
      if (!nextMuted) {
        videoRef.current.play().catch(() => {});
      }
    }
  };

  const handleVideoMetadata = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const { videoWidth, videoHeight } = e.currentTarget;
    if (videoWidth > 0 && videoHeight > 0) {
      setVideoAspect(`${videoWidth} / ${videoHeight}`);
    }
  };

  // Auto-generate crisp SVG QR code locally for Desktop visitors pointing to direct APK download
  useEffect(() => {
    const targetUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/api/apk/download`
        : "https://github.com/viboda-chamidu/Smart-tools-/releases/download/v1.0.2/SmartTools-v1.0.2-release.apk";

    QRCode.toString(targetUrl, {
      type: "svg",
      margin: 1,
      width: 112,
      color: {
        dark: "#0F172A",
        light: "#FFFFFF",
      },
    })
      .then((svg) => setQrSvg(svg))
      .catch(() => setQrSvg(""));
  }, []);

  const handlePhonePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * 10).toFixed(2)),
      ry: Number((nx * 12).toFixed(2)),
    });
  };

  const resetPhoneTilt = () => setTilt({ rx: 3, ry: -5 });

  const handleDownloadAction = () => {
    setComingSoonNotice(true);
  };

  return (
    <>
      <section
        id="android-app"
        className="relative overflow-hidden border-t border-[var(--border-subtle)] py-20 transition-colors duration-200"
      >
        {/* Subtle Apple-style Blue/Cyan Ambient Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-10 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full opacity-30 blur-3xl dark:opacity-20"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, rgba(14,165,233,0.42), rgba(56,189,248,0.22) 55%, transparent 80%)",
          }}
        />

        <div className="relative mx-auto max-w-[1200px] px-6">
          {/* Hero Split: Direct Download + QR vs 3D-Tilting Mobile Device Screen */}
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/25 bg-sky-500/10 px-3.5 py-1 text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                <Clock className="h-3.5 w-3.5" />
                <span>{ANDROID_APP_CONFIG.statusLabel} · Android APK</span>
              </div>

              <h2 className="font-display-vice text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl text-balance">
                {ANDROID_APP_CONFIG.appName} App APK for Android.{" "}
                <span className="bg-gradient-to-r from-sky-500 via-cyan-400 to-blue-600 bg-clip-text text-transparent">
                  Download {ANDROID_APP_CONFIG.version}.
                </span>
              </h2>

              <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)]">
                Our smart tools app APK delivers every pocket utility, camera scanner,
                and audio studio crafted by {ANDROID_APP_CONFIG.developerName} with
                instant offline utilities and privacy-first local processing.
              </p>

              {/* Direct Download CTA + Desktop QR Code Card */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={onDownloadApk}
                      className="vice-gradient-btn inline-flex items-center gap-3 rounded-2xl px-6 py-3.5 text-left text-white shadow-lg shadow-[#FF2A85]/15 transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap cursor-pointer"
                    >
                      <Download className="h-5 w-5 shrink-0" />
                      <div>
                        <span className="block text-[10px] font-semibold uppercase tracking-wider opacity-90">
                          Android APK · {ANDROID_APP_CONFIG.version}
                        </span>
                        <span className="block text-sm font-bold leading-tight">
                          Download App
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadAction}
                      className="inline-flex items-center gap-3 rounded-2xl border border-slate-900/10 bg-slate-950 px-5 py-3.5 text-left text-white shadow-lg transition-transform duration-150 hover:-translate-y-0.5 dark:border-white/15 dark:bg-white dark:text-slate-950 whitespace-nowrap cursor-pointer"
                    >
                      {/* Google Play SVG Emblem */}
                      <svg
                        viewBox="0 0 24 24"
                        className="h-5 w-5 shrink-0"
                        aria-hidden="true"
                      >
                        <path
                          fill="#34A853"
                          d="M3.6 2.3C3.2 2.7 3 3.3 3 4v16c0 .7.2 1.3.6 1.7l.1.1 9-9v-.2l-9-9-.1.1z"
                        />
                        <path
                          fill="#FBBC04"
                          d="M15.7 15.8l-3-3v-.2l3-3 .1.1 3.5 2c1 .6 1 1.5 0 2.1l-3.5 2-.1.1z"
                        />
                        <path
                          fill="#EA4335"
                          d="M15.8 15.7L12.7 12.6 3.6 21.7c.4.4 1 .4 1.7 0l10.5-6z"
                        />
                        <path
                          fill="#4285F4"
                          d="M15.8 8.3L5.3 2.3C4.6 1.9 4 1.9 3.6 2.3l9.1 9.1 3.1-3.1z"
                        />
                      </svg>
                      <div>
                        <span className="block text-[10px] font-semibold uppercase tracking-wider opacity-75">
                          Coming Soon on
                        </span>
                        <span className="block text-sm font-bold leading-tight">
                          Google Play
                        </span>
                      </div>
                    </button>
                  </div>

                  {comingSoonNotice && (
                    <p className="text-xs font-medium text-[#0284C7] dark:text-[#38BDF8]">
                      Google Play listing is coming soon — use Download App above to get{" "}
                      SmartTools-{ANDROID_APP_CONFIG.version}-release.apk directly.
                    </p>
                  )}
                </div>

                {/* Desktop-Only Liquid Glass Auto-Generated QR Card */}
                <div className="liquid-glass hidden md:flex items-center gap-4 rounded-3xl border p-3.5">
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1.5 shadow-inner">
                    {qrSvg ? (
                      <div
                        aria-label="QR code for Android app coming soon"
                        className="h-full w-full [&>svg]:h-full [&>svg]:w-full"
                        dangerouslySetInnerHTML={{ __html: qrSvg }}
                      />
                    ) : (
                      <Smartphone className="h-7 w-7 text-slate-400" />
                    )}
                  </div>
                  <div className="max-w-[165px] space-y-1 pr-2">
                    <p className="text-xs font-bold text-[var(--text-primary)]">
                      Scan with your phone to download
                    </p>
                    <p className="text-[11px] leading-snug text-[var(--text-muted)]">
                      Direct {ANDROID_APP_CONFIG.version} APK release installer for Android.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Right Column: 3D-Tilting Mobile Device Screen Playing Native-Resolution Loop */}
            <motion.div
              initial={{ opacity: 0, y: 28, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex justify-center"
              style={{ perspective: "1100px" }}
              onPointerMove={handlePhonePointerMove}
              onPointerLeave={resetPhoneTilt}
            >
              {slides.length > 0 ? (
                <div
                  className={`relative flex w-full flex-col items-center rounded-[42px] border-[6px] border-white bg-white p-2.5 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/10 transition-all duration-300 ease-out dark:border-slate-800 dark:bg-slate-950 dark:ring-white/10 dark:shadow-2xl ${
                    isPortraitSlide ? "max-w-[300px] pt-5" : "max-w-[480px] pl-4"
                  }`}
                  style={{
                    transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                    transformStyle: "preserve-3d",
                  }}
                >
                  {/* Top Phone Earpiece / Camera Pill for Portrait or Left Bezel for Landscape */}
                  <div
                    aria-hidden="true"
                    className={
                      isPortraitSlide
                        ? "pointer-events-none absolute top-2 left-1/2 flex -translate-x-1/2 items-center gap-1.5"
                        : "pointer-events-none absolute left-1.5 top-1/2 flex -translate-y-1/2 flex-col items-center gap-1.5"
                    }
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                    <span
                      className={
                        isPortraitSlide
                          ? "h-1 w-8 rounded-full bg-slate-200 dark:bg-slate-800"
                          : "h-6 w-1 rounded-full bg-slate-200 dark:bg-slate-800"
                      }
                    />
                  </div>

                  {/* Resolution-Matched Mobile Display with Silky Auto Slide-Off + Fade Loop */}
                  <div
                    className="relative w-full overflow-hidden rounded-[30px] bg-slate-950 shadow-inner"
                    style={{ aspectRatio: slideAspect }}
                  >
                    <AnimatePresence initial={false} custom={slideDir}>
                      <motion.img
                        key={slides[slideIndex]}
                        custom={slideDir}
                        src={slides[slideIndex]}
                        alt={`Smart Tools screen preview ${slideIndex + 1}`}
                        onLoad={handleSlideLoad}
                        variants={{
                          enter: (dir: number) => ({
                            x: dir > 0 ? "100%" : "-100%",
                            opacity: 0.35,
                            scale: 0.99,
                          }),
                          center: {
                            x: "0%",
                            opacity: 1,
                            scale: 1,
                          },
                          exit: (dir: number) => ({
                            x: dir > 0 ? "-100%" : "100%",
                            opacity: 0,
                            scale: 0.98,
                          }),
                        }}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{
                          x: { duration: 0.85, ease: [0.22, 1, 0.36, 1] },
                          opacity: { duration: 0.72, ease: "easeOut" },
                          scale: { duration: 0.85, ease: [0.22, 1, 0.36, 1] },
                        }}
                        style={{ backfaceVisibility: "hidden" }}
                        className="absolute inset-0 h-full w-full object-cover will-change-transform"
                      />
                    </AnimatePresence>

                    {slides.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setSlideDir(-1);
                            setSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
                          }}
                          aria-label="Previous screenshot"
                          className="absolute left-2 top-1/2 -translate-y-1/2 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-slate-950/60 text-white backdrop-blur-md transition-opacity hover:bg-slate-900/90 cursor-pointer"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSlideDir(1);
                            setSlideIndex((prev) => (prev + 1) % slides.length);
                          }}
                          aria-label="Next screenshot"
                          className="absolute right-2 top-1/2 -translate-y-1/2 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-slate-950/60 text-white backdrop-blur-md transition-opacity hover:bg-slate-900/90 cursor-pointer"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                        <div className="absolute inset-x-0 bottom-2.5 z-10 flex items-center justify-center gap-1.5">
                          {slides.map((src, idx) => (
                            <button
                              key={src}
                              type="button"
                              onClick={() => {
                                setSlideDir(idx >= slideIndex ? 1 : -1);
                                setSlideIndex(idx);
                              }}
                              aria-label={`View screenshot ${idx + 1}`}
                              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                                idx === slideIndex
                                  ? "w-5 bg-white shadow-xs"
                                  : "w-1.5 bg-white/45 hover:bg-white/75"
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div
                  className="relative flex w-full max-w-[480px] items-center rounded-[36px] border-[6px] border-white bg-white p-2.5 pl-4 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/10 transition-all duration-200 ease-out dark:border-slate-800 dark:bg-slate-950 dark:ring-white/10 dark:shadow-2xl"
                  style={{
                    transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                    transformStyle: "preserve-3d",
                  }}
                >
                  {/* Landscape Front Camera / Speaker Pill on Left Bezel */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1.5 top-1/2 flex -translate-y-1/2 flex-col items-center gap-1.5"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                    <span className="h-6 w-1 rounded-full bg-slate-200 dark:bg-slate-800" />
                  </div>

                  {/* Edge-to-Edge Mobile Display Matched to Native Video Resolution */}
                  <div
                    className="relative w-full overflow-hidden rounded-[26px] bg-black shadow-inner"
                    style={{ aspectRatio: videoAspect }}
                  >
                    <video
                      ref={videoRef}
                      src={DEMO_VIDEO_URL}
                      autoPlay
                      loop
                      muted={isMuted}
                      playsInline
                      preload="auto"
                      onLoadedMetadata={handleVideoMetadata}
                      className="h-full w-full object-contain"
                    />

                    {/* Interactive Mute / Unmute Button */}
                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={isMuted ? "Unmute app preview video" : "Mute app preview video"}
                      aria-pressed={!isMuted}
                      className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/70 px-3 py-1.5 text-[11px] font-semibold text-white shadow-lg backdrop-blur-md transition-all duration-150 hover:bg-slate-900/90 hover:scale-105 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                    >
                      {isMuted ? (
                        <>
                          <VolumeX className="h-3.5 w-3.5 text-slate-300" />
                          <span>Unmute</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5 text-sky-400" />
                          <span>Mute</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>

          {/* Apple-Style Bento Grid Feature Showcase */}
          <div className="mt-16 grid grid-cols-1 gap-5 md:grid-cols-6">
            {/* Card 1 (Large): Smart Audio & Voice */}
            <motion.article
              initial={{ opacity: 0, y: 26, scale: 0.985 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4 }}
              className="liquid-glass group md:col-span-4 rounded-[24px] border p-7"
            >
              <MicrophoneWaveIcon className="h-14 w-14" />
              <h3 className="mt-5 font-display-vice text-2xl font-bold text-[var(--text-primary)]">
                Smart Audio &amp; Voice
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
                Explicit Microphone access powers crisp voice memos, acoustic tools, and
                real-time waveform capture—strictly active only while you record.
              </p>
            </motion.article>

            {/* Card 2: Pro Camera & Vision */}
            <motion.article
              initial={{ opacity: 0, y: 26, scale: 0.985 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.44, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4 }}
              className="liquid-glass group md:col-span-2 rounded-[24px] border p-7"
            >
              <CameraApertureIcon className="h-14 w-14" />
              <h3 className="mt-5 font-display-vice text-2xl font-bold text-[var(--text-primary)]">
                Pro Camera &amp; Vision
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Opt-in Camera control for instant QR scanning, document capture, and visual
                text extraction without background access.
              </p>
            </motion.article>

            {/* Card 3: Instant File Management */}
            <motion.article
              initial={{ opacity: 0, y: 26, scale: 0.985 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.44, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4 }}
              className="liquid-glass group md:col-span-3 rounded-[24px] border p-7"
            >
              <FilesStorageIcon className="h-14 w-14" />
              <h3 className="mt-5 font-display-vice text-2xl font-bold text-[var(--text-primary)]">
                Instant File Management
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Scoped Files &amp; Storage permissions let you import, compress, convert,
                and export media cleanly through Android&apos;s native file picker.
              </p>
            </motion.article>

            {/* Card 4: Precision Motion Sensors */}
            <motion.article
              initial={{ opacity: 0, y: 26, scale: 0.985 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.44, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4 }}
              className="liquid-glass group md:col-span-3 rounded-[24px] border p-7"
            >
              <SensorsGyroIcon className="h-14 w-14" />
              <h3 className="mt-5 font-display-vice text-2xl font-bold text-[var(--text-primary)]">
                Precision Motion Sensors
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Real-time accelerometer, gyroscope, and orientation telemetry processed
                strictly in volatile memory for field and level utilities.
              </p>
            </motion.article>

            {/* Card 5 (Wide): Privacy First & Local Processing */}
            <motion.article
              initial={{ opacity: 0, y: 26, scale: 0.985 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.44, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -3 }}
              className="liquid-glass group md:col-span-6 flex flex-col gap-5 rounded-[24px] border p-7 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <PrivacyShieldIcon className="h-14 w-14 shrink-0" />
                <div>
                  <h3 className="font-display-vice text-2xl font-bold text-[var(--text-primary)]">
                    Privacy First &amp; Local Processing
                  </h3>
                  <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
                    Designed by {ANDROID_APP_CONFIG.developerName} so your files, voice
                    clips, and sensor readings stay on your device. Every permission is
                    revocable anytime in Android Settings.
                  </p>
                </div>
              </div>
              <a
                href="/landing.html"
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-glass-subtle inline-flex shrink-0 items-center justify-center rounded-xl border px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
              >
                Open Standalone Page
              </a>
            </motion.article>
          </div>
        </div>
      </section>

      {/* Mobile-Only Sticky Bottom Bar */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="fixed inset-x-4 bottom-4 z-30 md:hidden"
      >
        <div className="liquid-glass flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-[var(--text-primary)]">
              {ANDROID_APP_CONFIG.appName}
            </p>
            <p className="truncate text-[11px] text-[#0284C7] dark:text-[#38BDF8]">
              Android APK · {ANDROID_APP_CONFIG.version}
            </p>
          </div>
          <button
            type="button"
            onClick={onDownloadApk}
            className="vice-gradient-btn shrink-0 rounded-xl px-4 py-2 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
          >
            Download App
          </button>
        </div>
      </motion.div>
    </>
  );
}
