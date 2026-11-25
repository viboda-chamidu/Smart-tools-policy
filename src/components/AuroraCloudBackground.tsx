import { useEffect, useRef } from "react";
import { useTheme } from "../context/ThemeContext";

export interface AuroraCloudConfig {
  /** Custom hex/rgba colors for the layered aurora cloud & wisp elements */
  colors?: {
    primaryBlue: string;
    skyBlue: string;
    iceCyan: string;
    periwinkleIndigo: string;
    brightHighlight: string;
  };
  /** Base blur radius in pixels for the main cloud layer (default: 28 for crisp organic detail) */
  blurPx?: number;
  /** Mouse-follow inertia factor between 0.01 (very floaty) and 0.2 (snappy). Default: 0.06 */
  smoothing?: number;
  /** Overall layer opacity in light/dark mode (0 to 1). Default: 0.78 */
  opacity?: number;
  /** Ambient autonomous drift speed multiplier. Default: 1 */
  driftSpeed?: number;
}

const DEFAULT_COLORS = {
  primaryBlue: "rgba(37, 99, 235, 0.34)", // Deep luminous cobalt blue
  skyBlue: "rgba(56, 189, 248, 0.38)", // Crisp sky blue
  iceCyan: "rgba(103, 232, 249, 0.34)", // Bright ice cyan
  periwinkleIndigo: "rgba(129, 140, 248, 0.30)", // Periwinkle / indigo depth
  brightHighlight: "rgba(186, 230, 253, 0.45)", // Crisp cloud crest highlight
};

/**
 * High-detail, GPU-accelerated Gemini-inspired blue cloud & aurora mesh background.
 * Uses multi-depth atmospheric cloud folds, crisp silk wisps (reduced blur),
 * subtle caustic light bands, and smooth 60fps translate3d lerping without
 * obstructing pointer interactions.
 */
export function AuroraCloudBackground({
  colors = DEFAULT_COLORS,
  blurPx = 28,
  smoothing = 0.06,
  opacity = 0.78,
  driftSpeed = 1,
}: AuroraCloudConfig) {
  const { theme } = useTheme();

  // Separate refs for multi-depth parallax across far clouds, mid ribbons, and crisp wisps
  const farCloud1Ref = useRef<HTMLDivElement | null>(null);
  const farCloud2Ref = useRef<HTMLDivElement | null>(null);
  const midRibbon1Ref = useRef<HTMLDivElement | null>(null);
  const midRibbon2Ref = useRef<HTMLDivElement | null>(null);
  const crispWisp1Ref = useRef<HTMLDivElement | null>(null);
  const crispWisp2Ref = useRef<HTMLDivElement | null>(null);
  const dustLayerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const targetPointer = { x: 0, y: 0 };
    const currentPointer = { x: 0, y: 0 };

    const handlePointerMove = (e: PointerEvent) => {
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      targetPointer.x = (e.clientX / vw - 0.5) * 2;
      targetPointer.y = (e.clientY / vh - 0.5) * 2;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!e.touches[0]) return;
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      targetPointer.x = (e.touches[0].clientX / vw - 0.5) * 2;
      targetPointer.y = (e.touches[0].clientY / vh - 0.5) * 2;
    };

    const resetPointer = () => {
      targetPointer.x = 0;
      targetPointer.y = 0;
    };

    if (!prefersReducedMotion) {
      window.addEventListener("pointermove", handlePointerMove, { passive: true });
      window.addEventListener("touchmove", handleTouchMove, { passive: true });
      window.addEventListener("pointerleave", resetPointer, { passive: true });
    }

    let rafId = 0;
    const startTime = performance.now();

    const animate = (now: number) => {
      const t = ((now - startTime) / 1000) * driftSpeed;

      currentPointer.x += (targetPointer.x - currentPointer.x) * smoothing;
      currentPointer.y += (targetPointer.y - currentPointer.y) * smoothing;

      const px = currentPointer.x;
      const py = currentPointer.y;

      // Far cloud layer (slowest inertia)
      if (farCloud1Ref.current) {
        const x = Math.sin(t * 0.28) * 32 + px * 36;
        const y = Math.cos(t * 0.23) * 24 + py * 28;
        farCloud1Ref.current.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      }

      if (farCloud2Ref.current) {
        const x = Math.cos(t * 0.25 + 1.2) * 38 - px * 42;
        const y = Math.sin(t * 0.31) * 26 + py * 34;
        farCloud2Ref.current.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      }

      // Mid aurora ribbon folds (medium inertia + subtle rotation)
      if (midRibbon1Ref.current) {
        const x = Math.sin(t * 0.36 + 0.6) * 44 + px * 68;
        const y = Math.cos(t * 0.29 + 1.5) * 30 - py * 48;
        const rot = -14 + Math.sin(t * 0.18) * 3 + px * 2.5;
        midRibbon1Ref.current.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      }

      if (midRibbon2Ref.current) {
        const x = Math.cos(t * 0.33 + 2.1) * 46 - px * 62;
        const y = Math.sin(t * 0.26 + 0.8) * 34 - py * 52;
        const rot = 16 + Math.cos(t * 0.21) * 3 - px * 2.5;
        midRibbon2Ref.current.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      }

      // Crisp foreground light wisps (fastest pointer parallax for tactile depth)
      if (crispWisp1Ref.current) {
        const x = Math.sin(t * 0.42 + 1.9) * 52 + px * 95;
        const y = Math.cos(t * 0.38 + 0.4) * 32 + py * 74;
        const rot = -8 + px * 4;
        crispWisp1Ref.current.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      }

      if (crispWisp2Ref.current) {
        const x = Math.cos(t * 0.39 + 0.5) * 48 - px * 88;
        const y = Math.sin(t * 0.44 + 2.3) * 36 + py * 66;
        const rot = 11 - py * 3.5;
        crispWisp2Ref.current.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      }

      // Fine atmospheric bokeh/caustic layer
      if (dustLayerRef.current) {
        const x = Math.sin(t * 0.19) * 18 + px * 54;
        const y = Math.cos(t * 0.22) * 16 + py * 44;
        dustLayerRef.current.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(animate);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("pointerleave", resetPointer);
    };
  }, [smoothing, driftSpeed]);

  const resolvedOpacity = theme === "dark" ? opacity * 0.72 : opacity;
  const secondaryBlurPx = Math.max(8, Math.round(blurPx * 0.45));

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{ opacity: resolvedOpacity }}
    >
      {/* Layer 1: Primary Cloud Folds with Reduced Blur for Defined Contours */}
      <div
        className="absolute inset-0"
        style={{
          filter: `blur(${blurPx}px)`,
          willChange: "transform",
        }}
      >
        {/* Sculpted Cobalt & Sky Cloud Mass — Top Left */}
        <div
          ref={farCloud1Ref}
          className="absolute -top-[10%] -left-[6%] h-[46vw] w-[58vw] min-h-[320px] min-w-[380px] max-h-[600px] max-w-[760px]"
          style={{
            borderRadius: "42% 58% 63% 37% / 44% 39% 61% 56%",
            background: `radial-gradient(ellipse at 42% 42%, ${colors.brightHighlight} 0%, ${colors.skyBlue} 32%, ${colors.primaryBlue} 58%, transparent 76%)`,
            willChange: "transform",
          }}
        />

        {/* Sculpted Ice Cyan & Periwinkle Cloud Mass — Top Right */}
        <div
          ref={farCloud2Ref}
          className="absolute -top-[8%] -right-[8%] h-[44vw] w-[54vw] min-h-[300px] min-w-[340px] max-h-[580px] max-w-[720px]"
          style={{
            borderRadius: "61% 39% 46% 54% / 51% 62% 38% 49%",
            background: `radial-gradient(ellipse at 54% 44%, ${colors.iceCyan} 0%, ${colors.skyBlue} 36%, ${colors.periwinkleIndigo} 64%, transparent 78%)`,
            willChange: "transform",
          }}
        />

        {/* Sweeping Aurora Ribbon Fold — Upper Mid */}
        <div
          ref={midRibbon1Ref}
          className="absolute top-[18%] left-[12%] h-[24vw] w-[76vw] min-h-[180px] max-h-[340px]"
          style={{
            borderRadius: "50% 50% 45% 55% / 65% 35% 65% 35%",
            background: `linear-gradient(105deg, transparent 5%, ${colors.primaryBlue} 24%, ${colors.iceCyan} 50%, ${colors.periwinkleIndigo} 74%, transparent 94%)`,
            willChange: "transform",
          }}
        />

        {/* Sweeping Aurora Ribbon Fold — Lower Horizon */}
        <div
          ref={midRibbon2Ref}
          className="absolute -bottom-[10%] left-[8%] h-[28vw] w-[84vw] min-h-[200px] max-h-[380px]"
          style={{
            borderRadius: "48% 52% 58% 42% / 40% 60% 40% 60%",
            background: `linear-gradient(125deg, transparent 8%, ${colors.periwinkleIndigo} 28%, ${colors.skyBlue} 54%, ${colors.iceCyan} 76%, transparent 95%)`,
            willChange: "transform",
          }}
        />
      </div>

      {/* Layer 2: Crisp Luminous Wisps & Silk Ridges (Low Blur for Rich Visual Detail) */}
      <div
        className="absolute inset-0"
        style={{
          filter: `blur(${secondaryBlurPx}px)`,
          willChange: "transform",
        }}
      >
        <div
          ref={crispWisp1Ref}
          className="absolute top-[16%] left-[18%] h-[180px] w-[64vw] max-w-[820px] opacity-80 dark:opacity-65"
          style={{
            borderRadius: "9999px",
            background: `linear-gradient(95deg, transparent 0%, rgba(186, 230, 253, 0.45) 26%, rgba(56, 189, 248, 0.48) 52%, rgba(129, 140, 248, 0.34) 78%, transparent 100%)`,
            boxShadow: "0 0 28px rgba(56, 189, 248, 0.22)",
            willChange: "transform",
          }}
        />

        <div
          ref={crispWisp2Ref}
          className="absolute bottom-[22%] right-[10%] h-[150px] w-[58vw] max-w-[740px] opacity-75 dark:opacity-60"
          style={{
            borderRadius: "9999px",
            background: `linear-gradient(82deg, transparent 0%, rgba(103, 232, 249, 0.36) 28%, rgba(59, 130, 246, 0.40) 56%, rgba(199, 210, 254, 0.35) 82%, transparent 100%)`,
            boxShadow: "0 0 24px rgba(96, 165, 250, 0.18)",
            willChange: "transform",
          }}
        />
      </div>

      {/* Layer 3: Subtle Atmospheric Caustic Rings & Soft Bokeh Motes (Unblurred Crisp Detail) */}
      <div
        ref={dustLayerRef}
        className="absolute inset-0 opacity-70 dark:opacity-45"
        style={{ willChange: "transform" }}
      >
        {/* Subtle crisp aurora arc rings */}
        <div
          className="absolute top-[8%] left-[26%] h-[420px] w-[680px] rounded-full border border-sky-400/20 dark:border-sky-300/15"
          style={{
            transform: "rotate(-12deg)",
            boxShadow: "inset 0 0 40px rgba(56, 189, 248, 0.08)",
          }}
        />
        <div
          className="absolute bottom-[12%] right-[18%] h-[360px] w-[580px] rounded-full border border-indigo-400/20 dark:border-indigo-300/15"
          style={{
            transform: "rotate(14deg)",
            boxShadow: "inset 0 0 36px rgba(129, 140, 248, 0.08)",
          }}
        />

        {/* Soft luminous sky particles */}
        <span
          className="absolute top-[22%] left-[14%] h-2.5 w-2.5 rounded-full bg-sky-300/60"
          style={{ boxShadow: "0 0 12px rgba(56, 189, 248, 0.65)" }}
        />
        <span
          className="absolute top-[34%] right-[22%] h-2 w-2 rounded-full bg-cyan-200/70"
          style={{ boxShadow: "0 0 10px rgba(103, 232, 249, 0.7)" }}
        />
        <span
          className="absolute top-[58%] left-[32%] h-3 w-3 rounded-full bg-blue-300/50"
          style={{ boxShadow: "0 0 14px rgba(96, 165, 250, 0.6)" }}
        />
        <span
          className="absolute bottom-[28%] right-[34%] h-2 w-2 rounded-full bg-indigo-300/55"
          style={{ boxShadow: "0 0 12px rgba(129, 140, 248, 0.6)" }}
        />
        <span
          className="absolute top-[16%] right-[42%] h-1.5 w-1.5 rounded-full bg-sky-200/80"
          style={{ boxShadow: "0 0 8px rgba(186, 230, 253, 0.8)" }}
        />
      </div>
    </div>
  );
}
