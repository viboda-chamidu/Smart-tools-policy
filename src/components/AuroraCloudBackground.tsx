import { useEffect, useRef } from "react";
import { useTheme } from "../context/ThemeContext";

interface AmbientOrb {
  x: number;
  y: number;
  baseXRatio: number;
  baseYRatio: number;
  baseX: number;
  baseY: number;
  baseRadius: number;
  hueIndex: number;
  fadePhase: number;
  fadeSpeed: number;
  minAlpha: number;
  maxAlpha: number;
  driftAngle: number;
  driftSpeed: number;
  driftRadiusX: number;
  driftRadiusY: number;
}

interface InkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hueIndex: number;
  alpha: number;
  maxAlpha: number;
  decay: number;
  growth: number;
  fadeIn: boolean;
}

interface RippleRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  hue: number;
  alpha: number;
}

const PALETTE_HUES = [186, 295, 38, 245, 155, 335, 270, 210];
const MAX_PARTICLES = 45;
const CANVAS_SCALE = 0.5;
const SPRITE_SIZE = 128;
const FRAME_INTERVAL_MS = 30;

function createGlowSprite(hue: number, isDark: boolean): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = SPRITE_SIZE;
  c.height = SPRITE_SIZE;
  const gctx = c.getContext("2d");
  if (!gctx) return c;
  const half = SPRITE_SIZE / 2;
  const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
  if (isDark) {
    grad.addColorStop(0, `hsla(${hue}, 95%, 62%, 1)`);
    grad.addColorStop(0.35, `hsla(${(hue + 20) % 360}, 90%, 55%, 0.65)`);
    grad.addColorStop(0.7, `hsla(${(hue + 40) % 360}, 85%, 48%, 0.25)`);
    grad.addColorStop(1, `hsla(${hue}, 80%, 30%, 0)`);
  } else {
    grad.addColorStop(0, `hsla(${hue}, 85%, 70%, 0.85)`);
    grad.addColorStop(0.4, `hsla(${(hue + 20) % 360}, 80%, 75%, 0.45)`);
    grad.addColorStop(0.75, `hsla(${(hue + 40) % 360}, 75%, 82%, 0.15)`);
    grad.addColorStop(1, `hsla(${hue}, 70%, 90%, 0)`);
  }
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  return c;
}

/**
 * Interactive multi-hue cosmic aurora & fluid particle canvas background.
 * Uses pre-baked radial glow sprites on a half-resolution backing canvas with
 * frame pacing so scrolling & glassmorphism stay fast with minimal CPU/GPU load.
 */
export function AuroraCloudBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useTheme();
  const themeRef = useRef(theme);
  const redrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    themeRef.current = theme;
    redrawRef.current?.();
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const lightSprites = PALETTE_HUES.map((h) => createGlowSprite(h, false));
    const darkSprites = PALETTE_HUES.map((h) => createGlowSprite(h, true));

    let rafId = 0;
    let width = (canvas.width = Math.max(
      320,
      Math.floor(window.innerWidth * CANVAS_SCALE)
    ));
    let height = (canvas.height = Math.max(
      200,
      Math.floor(window.innerHeight * CANVAS_SCALE)
    ));

    const orbs: AmbientOrb[] = [
      {
        baseXRatio: 0.2,
        baseYRatio: 0.2,
        x: width * 0.2,
        y: height * 0.2,
        baseX: width * 0.2,
        baseY: height * 0.2,
        baseRadius: 480 * CANVAS_SCALE,
        hueIndex: 0,
        fadePhase: 0,
        fadeSpeed: 0.02,
        minAlpha: 0.16,
        maxAlpha: 0.55,
        driftAngle: 0,
        driftSpeed: 0.011,
        driftRadiusX: width * 0.12,
        driftRadiusY: height * 0.1,
      },
      {
        baseXRatio: 0.8,
        baseYRatio: 0.25,
        x: width * 0.8,
        y: height * 0.25,
        baseX: width * 0.8,
        baseY: height * 0.25,
        baseRadius: 520 * CANVAS_SCALE,
        hueIndex: 1,
        fadePhase: 1.5,
        fadeSpeed: 0.016,
        minAlpha: 0.14,
        maxAlpha: 0.52,
        driftAngle: 2.1,
        driftSpeed: -0.012,
        driftRadiusX: width * 0.14,
        driftRadiusY: height * 0.12,
      },
      {
        baseXRatio: 0.5,
        baseYRatio: 0.8,
        x: width * 0.5,
        y: height * 0.8,
        baseX: width * 0.5,
        baseY: height * 0.8,
        baseRadius: 540 * CANVAS_SCALE,
        hueIndex: 3,
        fadePhase: 3.2,
        fadeSpeed: 0.018,
        minAlpha: 0.18,
        maxAlpha: 0.58,
        driftAngle: 4.0,
        driftSpeed: 0.01,
        driftRadiusX: width * 0.16,
        driftRadiusY: height * 0.14,
      },
      {
        baseXRatio: 0.15,
        baseYRatio: 0.75,
        x: width * 0.15,
        y: height * 0.75,
        baseX: width * 0.15,
        baseY: height * 0.75,
        baseRadius: 460 * CANVAS_SCALE,
        hueIndex: 2,
        fadePhase: 4.8,
        fadeSpeed: 0.022,
        minAlpha: 0.12,
        maxAlpha: 0.48,
        driftAngle: 1.2,
        driftSpeed: -0.014,
        driftRadiusX: width * 0.1,
        driftRadiusY: height * 0.15,
      },
      {
        baseXRatio: 0.85,
        baseYRatio: 0.75,
        x: width * 0.85,
        y: height * 0.75,
        baseX: width * 0.85,
        baseY: height * 0.75,
        baseRadius: 470 * CANVAS_SCALE,
        hueIndex: 4,
        fadePhase: 2.7,
        fadeSpeed: 0.017,
        minAlpha: 0.14,
        maxAlpha: 0.5,
        driftAngle: 3.4,
        driftSpeed: 0.013,
        driftRadiusX: width * 0.13,
        driftRadiusY: height * 0.11,
      },
      {
        baseXRatio: 0.5,
        baseYRatio: 0.3,
        x: width * 0.5,
        y: height * 0.3,
        baseX: width * 0.5,
        baseY: height * 0.3,
        baseRadius: 450 * CANVAS_SCALE,
        hueIndex: 5,
        fadePhase: 5.5,
        fadeSpeed: 0.022,
        minAlpha: 0.14,
        maxAlpha: 0.54,
        driftAngle: 5.1,
        driftSpeed: -0.011,
        driftRadiusX: width * 0.15,
        driftRadiusY: height * 0.13,
      },
      {
        baseXRatio: 0.35,
        baseYRatio: 0.55,
        x: width * 0.35,
        y: height * 0.55,
        baseX: width * 0.35,
        baseY: height * 0.55,
        baseRadius: 490 * CANVAS_SCALE,
        hueIndex: 6,
        fadePhase: 0.9,
        fadeSpeed: 0.015,
        minAlpha: 0.16,
        maxAlpha: 0.56,
        driftAngle: 0.5,
        driftSpeed: 0.016,
        driftRadiusX: width * 0.11,
        driftRadiusY: height * 0.16,
      },
      {
        baseXRatio: 0.65,
        baseYRatio: 0.5,
        x: width * 0.65,
        y: height * 0.5,
        baseX: width * 0.65,
        baseY: height * 0.5,
        baseRadius: 510 * CANVAS_SCALE,
        hueIndex: 7,
        fadePhase: 3.9,
        fadeSpeed: 0.02,
        minAlpha: 0.15,
        maxAlpha: 0.52,
        driftAngle: 2.8,
        driftSpeed: -0.012,
        driftRadiusX: width * 0.14,
        driftRadiusY: height * 0.12,
      },
    ];

    const particles: InkParticle[] = [];
    const ripples: RippleRing[] = [];
    const pointer = {
      x: width / 2,
      y: height / 2,
      px: width / 2,
      py: height / 2,
      vx: 0,
      vy: 0,
      lastMoveTime: Date.now(),
      lastScrollTime: 0,
    };
    let paletteIndex = 0;

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = Math.max(
        320,
        Math.floor(window.innerWidth * CANVAS_SCALE)
      );
      height = canvas.height = Math.max(
        200,
        Math.floor(window.innerHeight * CANVAS_SCALE)
      );
      for (const orb of orbs) {
        orb.baseX = width * orb.baseXRatio;
        orb.baseY = height * orb.baseYRatio;
        orb.driftRadiusX = width * 0.13;
        orb.driftRadiusY = height * 0.13;
      }
      if (prefersReducedMotion) {
        renderFrame(false);
      }
    };

    const spawnParticles = (x: number, y: number, speedScale = 1, count = 1) => {
      for (let i = 0; i < count; i++) {
        if (particles.length >= MAX_PARTICLES) {
          particles.shift();
        }
        const angle = Math.random() * Math.PI * 2;
        const speed = (Math.random() * 1.8 + 0.5) * speedScale * CANVAS_SCALE;
        const hueIndex = paletteIndex++ % PALETTE_HUES.length;
        const baseRadius = (Math.random() * 32 + 18) * CANVAS_SCALE;
        particles.push({
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 8,
          vx: Math.cos(angle) * speed + pointer.vx * 0.08,
          vy: Math.sin(angle) * speed + pointer.vy * 0.08 - 0.2,
          radius: baseRadius * 0.45,
          hueIndex,
          alpha: 0.05,
          maxAlpha: Math.random() * 0.35 + 0.4,
          decay: Math.random() * 0.01 + 0.005,
          growth: (Math.random() * 0.5 + 0.3) * CANVAS_SCALE,
          fadeIn: true,
        });
      }
    };

    const spawnRipple = (x: number, y: number) => {
      if (ripples.length >= 6) ripples.shift();
      const hue = PALETTE_HUES[paletteIndex++ % PALETTE_HUES.length];
      ripples.push({
        x,
        y,
        radius: 4,
        maxRadius: (100 + Math.random() * 60) * CANVAS_SCALE,
        hue,
        alpha: 0.6,
      });
    };

    for (let i = 0; i < 16; i++) {
      spawnParticles(Math.random() * width, Math.random() * height, 0.4, 1);
    }

    let lastSpawnTick = 0;
    const handleMouseMove = (e: MouseEvent) => {
      const sx = e.clientX * CANVAS_SCALE;
      const sy = e.clientY * CANVAS_SCALE;
      pointer.vx = sx - pointer.px;
      pointer.vy = sy - pointer.py;
      pointer.px = pointer.x;
      pointer.py = pointer.y;
      pointer.x = sx;
      pointer.y = sy;
      const now = Date.now();
      pointer.lastMoveTime = now;
      if (now - lastSpawnTick > 45 && now - pointer.lastScrollTime > 150) {
        lastSpawnTick = now;
        spawnParticles(pointer.x, pointer.y, 1.0, 1);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      const sx = touch.clientX * CANVAS_SCALE;
      const sy = touch.clientY * CANVAS_SCALE;
      pointer.vx = sx - pointer.px;
      pointer.vy = sy - pointer.py;
      pointer.px = pointer.x;
      pointer.py = pointer.y;
      pointer.x = sx;
      pointer.y = sy;
      pointer.lastMoveTime = Date.now();
      if (Date.now() - lastSpawnTick > 60) {
        lastSpawnTick = Date.now();
        spawnParticles(pointer.x, pointer.y, 0.9, 1);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const sx = e.clientX * CANVAS_SCALE;
      const sy = e.clientY * CANVAS_SCALE;
      spawnRipple(sx, sy);
      spawnParticles(sx, sy, 1.15, 2);
    };

    const handleScroll = () => {
      pointer.lastScrollTime = Date.now();
    };

    const renderFrame = (advance = true) => {
      const isDark = themeRef.current === "dark";
      const sprites = isDark ? darkSprites : lightSprites;

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = isDark ? "#030712" : "#f8fafc";
      ctx.fillRect(0, 0, width, height);

      ctx.globalCompositeOperation = isDark ? "screen" : "multiply";

      for (let i = 0; i < orbs.length; i++) {
        const orb = orbs[i];
        if (advance) {
          orb.driftAngle += orb.driftSpeed;
          orb.fadePhase += orb.fadeSpeed;
        }
        orb.x = orb.baseX + Math.cos(orb.driftAngle) * orb.driftRadiusX;
        orb.y = orb.baseY + Math.sin(orb.driftAngle * 1.3) * orb.driftRadiusY;

        const breath = (Math.sin(orb.fadePhase) + 1) * 0.5;
        const alpha = orb.minAlpha + breath * (orb.maxAlpha - orb.minAlpha);
        const radius = orb.baseRadius * (0.85 + breath * 0.35);

        ctx.globalAlpha = alpha;
        ctx.drawImage(
          sprites[orb.hueIndex],
          orb.x - radius,
          orb.y - radius,
          radius * 2,
          radius * 2
        );
      }

      ctx.globalCompositeOperation = isDark ? "screen" : "source-over";

      for (let i = ripples.length - 1; i >= 0; i--) {
        const ring = ripples[i];
        if (advance) {
          ring.radius += (ring.maxRadius - ring.radius) * 0.1 + 1;
          ring.alpha -= 0.022;
        }
        if (ring.alpha <= 0 || ring.radius >= ring.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = ring.alpha * 0.75;
        ctx.strokeStyle = `hsl(${ring.hue}, 95%, ${isDark ? 65 : 45}%)`;
        ctx.lineWidth = Math.max(0.8, 2 * (1 - ring.radius / ring.maxRadius));
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      const now = Date.now();
      if (
        advance &&
        now - pointer.lastMoveTime > 400 &&
        now - pointer.lastScrollTime > 180 &&
        Math.random() < 0.2
      ) {
        spawnParticles(
          Math.random() * width,
          height * 0.5 + Math.random() * (height * 0.5),
          0.55,
          1
        );
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (advance) {
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.98;
          p.vy *= 0.98;
          p.radius += p.growth;
          if (p.fadeIn) {
            p.alpha += 0.05;
            if (p.alpha >= p.maxAlpha) {
              p.alpha = p.maxAlpha;
              p.fadeIn = false;
            }
          } else {
            p.alpha -= p.decay;
          }
        }
        if (p.alpha <= 0 || p.radius > 95) {
          particles.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = Math.max(0, p.alpha * (isDark ? 0.72 : 0.56));
        ctx.drawImage(
          sprites[p.hueIndex],
          p.x - p.radius,
          p.y - p.radius,
          p.radius * 2,
          p.radius * 2
        );
      }
      ctx.globalAlpha = 1;
    };

    redrawRef.current = () => {
      renderFrame(false);
    };

    window.addEventListener("resize", handleResize);

    if (prefersReducedMotion) {
      renderFrame(false);
    } else {
      window.addEventListener("mousemove", handleMouseMove, { passive: true });
      window.addEventListener("touchmove", handleTouchMove, { passive: true });
      window.addEventListener("pointerdown", handlePointerDown, { passive: true });
      window.addEventListener("scroll", handleScroll, { passive: true });

      let lastFrameTime = 0;
      const loop = (timestamp: number) => {
        rafId = requestAnimationFrame(loop);
        if (document.hidden) return;
        if (timestamp - lastFrameTime < FRAME_INTERVAL_MS) return;
        lastFrameTime = timestamp;
        renderFrame(true);
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      redrawRef.current = null;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 w-full h-full"
      style={{
        backgroundColor: theme === "dark" ? "#030712" : "#f8fafc",
        transform: "translateZ(0)",
        contain: "strict",
      }}
    />
  );
}
