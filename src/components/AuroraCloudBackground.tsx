import { useEffect, useRef } from "react";
import { useTheme } from "../context/ThemeContext";

interface AmbientOrb {
  x: number;
  y: number;
  baseXRatio: number;
  baseYRatio: number;
  baseX: number;
  baseY: number;
  radius: number;
  baseRadius: number;
  hue: number;
  baseHue: number;
  hueSpeed: number;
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
  baseRadius: number;
  hue: number;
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
const MAX_PARTICLES = 200;

/**
 * Interactive multi-hue cosmic aurora & fluid particle canvas background
 * matching cflixai.vercel.app:
 * - 8 drifting, breathing ambient gradient orbs (`screen` in dark, `multiply` in light)
 * - Cursor-reactive luminous nebula ink trail + ambient idle shimmer
 * - Expanding harmonic ripple rings on pointer interaction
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

    let rafId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const orbs: AmbientOrb[] = [
      {
        baseXRatio: 0.2,
        baseYRatio: 0.2,
        x: width * 0.2,
        y: height * 0.2,
        baseX: width * 0.2,
        baseY: height * 0.2,
        radius: 480,
        baseRadius: 480,
        hue: 186,
        baseHue: 186,
        hueSpeed: 0.06,
        fadePhase: 0,
        fadeSpeed: 0.015,
        minAlpha: 0.15,
        maxAlpha: 0.55,
        driftAngle: 0,
        driftSpeed: 0.008,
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
        radius: 520,
        baseRadius: 520,
        hue: 295,
        baseHue: 295,
        hueSpeed: -0.05,
        fadePhase: 1.5,
        fadeSpeed: 0.012,
        minAlpha: 0.12,
        maxAlpha: 0.52,
        driftAngle: 2.1,
        driftSpeed: -0.009,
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
        radius: 540,
        baseRadius: 540,
        hue: 245,
        baseHue: 245,
        hueSpeed: 0.07,
        fadePhase: 3.2,
        fadeSpeed: 0.014,
        minAlpha: 0.18,
        maxAlpha: 0.58,
        driftAngle: 4.0,
        driftSpeed: 0.007,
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
        radius: 460,
        baseRadius: 460,
        hue: 38,
        baseHue: 38,
        hueSpeed: 0.04,
        fadePhase: 4.8,
        fadeSpeed: 0.016,
        minAlpha: 0.1,
        maxAlpha: 0.48,
        driftAngle: 1.2,
        driftSpeed: -0.011,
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
        radius: 470,
        baseRadius: 470,
        hue: 155,
        baseHue: 155,
        hueSpeed: -0.06,
        fadePhase: 2.7,
        fadeSpeed: 0.013,
        minAlpha: 0.12,
        maxAlpha: 0.5,
        driftAngle: 3.4,
        driftSpeed: 0.01,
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
        radius: 450,
        baseRadius: 450,
        hue: 335,
        baseHue: 335,
        hueSpeed: 0.08,
        fadePhase: 5.5,
        fadeSpeed: 0.017,
        minAlpha: 0.14,
        maxAlpha: 0.54,
        driftAngle: 5.1,
        driftSpeed: -0.008,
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
        radius: 490,
        baseRadius: 490,
        hue: 270,
        baseHue: 270,
        hueSpeed: 0.05,
        fadePhase: 0.9,
        fadeSpeed: 0.011,
        minAlpha: 0.16,
        maxAlpha: 0.56,
        driftAngle: 0.5,
        driftSpeed: 0.012,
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
        radius: 510,
        baseRadius: 510,
        hue: 210,
        baseHue: 210,
        hueSpeed: -0.04,
        fadePhase: 3.9,
        fadeSpeed: 0.015,
        minAlpha: 0.15,
        maxAlpha: 0.52,
        driftAngle: 2.8,
        driftSpeed: -0.009,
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
    };
    let paletteIndex = 0;

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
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

    const spawnParticles = (x: number, y: number, speedScale = 1, count = 2) => {
      for (let i = 0; i < count; i++) {
        if (particles.length >= MAX_PARTICLES) {
          particles.shift();
        }
        const angle = Math.random() * Math.PI * 2;
        const speed = (Math.random() * 2.2 + 0.6) * speedScale;
        const hue =
          (PALETTE_HUES[paletteIndex++ % PALETTE_HUES.length] +
            (Math.random() - 0.5) * 25 +
            360) %
          360;
        const baseRadius = Math.random() * 32 + 18;
        particles.push({
          x: x + (Math.random() - 0.5) * 16,
          y: y + (Math.random() - 0.5) * 16,
          vx: Math.cos(angle) * speed + pointer.vx * 0.1,
          vy: Math.sin(angle) * speed + pointer.vy * 0.1 - 0.35,
          radius: baseRadius * 0.4,
          baseRadius,
          hue,
          alpha: 0.05,
          maxAlpha: Math.random() * 0.35 + 0.45,
          decay: Math.random() * 0.007 + 0.0035,
          growth: Math.random() * 0.55 + 0.35,
          fadeIn: true,
        });
      }
    };

    const spawnRipple = (x: number, y: number) => {
      if (ripples.length >= 12) ripples.shift();
      const hue = PALETTE_HUES[paletteIndex++ % PALETTE_HUES.length];
      ripples.push({
        x,
        y,
        radius: 8,
        maxRadius: 110 + Math.random() * 70,
        hue,
        alpha: 0.65,
      });
    };

    for (let i = 0; i < 30; i++) {
      spawnParticles(Math.random() * width, Math.random() * height, 0.4, 1);
    }

    const handleMouseMove = (e: MouseEvent) => {
      pointer.vx = e.clientX - pointer.px;
      pointer.vy = e.clientY - pointer.py;
      pointer.px = pointer.x;
      pointer.py = pointer.y;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.lastMoveTime = Date.now();

      const speed = Math.hypot(pointer.vx, pointer.vy);
      const count = Math.min(Math.floor(speed / 6) + 1, 5);
      spawnParticles(pointer.x, pointer.y, 1.1, count);
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      pointer.vx = touch.clientX - pointer.px;
      pointer.vy = touch.clientY - pointer.py;
      pointer.px = pointer.x;
      pointer.py = pointer.y;
      pointer.x = touch.clientX;
      pointer.y = touch.clientY;
      pointer.lastMoveTime = Date.now();
      spawnParticles(pointer.x, pointer.y, 1.0, 2);
    };

    const handlePointerDown = (e: PointerEvent) => {
      spawnRipple(e.clientX, e.clientY);
      spawnParticles(e.clientX, e.clientY, 1.25, 4);
    };

    const renderFrame = (advance = true) => {
      const isDark = themeRef.current === "dark";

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
        orb.hue = (orb.baseHue + Math.sin(orb.fadePhase * 0.4) * 20 + 360) % 360;

        const grad = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, radius);
        if (isDark) {
          grad.addColorStop(0, `hsla(${orb.hue}, 95%, 62%, ${alpha})`);
          grad.addColorStop(
            0.35,
            `hsla(${(orb.hue + 20) % 360}, 90%, 55%, ${alpha * 0.65})`
          );
          grad.addColorStop(
            0.7,
            `hsla(${(orb.hue + 40) % 360}, 85%, 48%, ${alpha * 0.25})`
          );
          grad.addColorStop(1, `hsla(${orb.hue}, 80%, 30%, 0)`);
        } else {
          grad.addColorStop(0, `hsla(${orb.hue}, 85%, 70%, ${alpha * 0.85})`);
          grad.addColorStop(
            0.4,
            `hsla(${(orb.hue + 20) % 360}, 80%, 75%, ${alpha * 0.45})`
          );
          grad.addColorStop(
            0.75,
            `hsla(${(orb.hue + 40) % 360}, 75%, 82%, ${alpha * 0.15})`
          );
          grad.addColorStop(1, `hsla(${orb.hue}, 70%, 90%, 0)`);
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = isDark ? "screen" : "source-over";

      for (let i = ripples.length - 1; i >= 0; i--) {
        const ring = ripples[i];
        if (advance) {
          ring.radius += (ring.maxRadius - ring.radius) * 0.08 + 2;
          ring.alpha -= 0.016;
        }
        if (ring.alpha <= 0 || ring.radius >= ring.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `hsla(${ring.hue}, 95%, ${isDark ? 65 : 45}%, ${ring.alpha * 0.75})`;
        ctx.lineWidth = Math.max(1, 4 * (1 - ring.radius / ring.maxRadius));
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (advance && Date.now() - pointer.lastMoveTime > 300 && Math.random() < 0.35) {
        spawnParticles(
          Math.random() * width,
          height * 0.5 + Math.random() * (height * 0.5),
          0.6,
          1
        );
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (advance) {
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.985;
          p.vy *= 0.985;
          p.radius += p.growth;
          if (p.fadeIn) {
            p.alpha += 0.04;
            if (p.alpha >= p.maxAlpha) {
              p.alpha = p.maxAlpha;
              p.fadeIn = false;
            }
          } else {
            p.alpha -= p.decay;
          }
        }
        if (p.alpha <= 0 || p.radius > 180) {
          particles.splice(i, 1);
          continue;
        }

        const pGrad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
        const coreAlpha = Math.max(0, p.alpha * (isDark ? 0.75 : 0.6));
        const midAlpha = Math.max(0, p.alpha * (isDark ? 0.3 : 0.22));
        pGrad.addColorStop(
          0,
          `hsla(${p.hue}, 95%, ${isDark ? 65 : 55}%, ${coreAlpha})`
        );
        pGrad.addColorStop(
          0.4,
          `hsla(${(p.hue + 15) % 360}, 90%, ${isDark ? 60 : 50}%, ${midAlpha})`
        );
        pGrad.addColorStop(
          0.8,
          `hsla(${(p.hue + 30) % 360}, 85%, ${isDark ? 55 : 45}%, ${midAlpha * 0.3})`
        );
        pGrad.addColorStop(1, `hsla(${(p.hue + 45) % 360}, 80%, 50%, 0)`);

        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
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

      const loop = () => {
        renderFrame(true);
        rafId = requestAnimationFrame(loop);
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
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 w-full h-full will-change-transform transition-colors duration-500"
      style={{
        backgroundColor: theme === "dark" ? "#030712" : "#f8fafc",
      }}
    />
  );
}
