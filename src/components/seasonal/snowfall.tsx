"use client";

import { useEffect, useRef } from "react";

/** Dispatch this on `window` to throw a flurry of extra snow. */
export const SNOW_BURST_EVENT = "newyear:burst";

type Flake = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  phase: number;
  /** Thrown flakes fall once and are removed; the rest recycle to the top. */
  thrown: boolean;
};

// The site background is near-white, so the snow is icy blue to stay visible.
const COLORS = { dot: "rgba(94, 170, 224, 0.55)", crystal: "rgba(0, 114, 187, 0.6)" };

function createFlake(width: number, height: number): Flake {
  const size = Math.random() < 0.18 ? 5 + Math.random() * 5 : 1.2 + Math.random() * 2.3;
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: 0,
    vy: 22 + size * 7,
    size,
    angle: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.8,
    phase: Math.random() * Math.PI * 2,
    thrown: false,
  };
}

function drawFlake(ctx: CanvasRenderingContext2D, flake: Flake) {
  if (flake.size < 5) {
    ctx.fillStyle = COLORS.dot;
    ctx.beginPath();
    ctx.arc(flake.x, flake.y, flake.size, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Six-armed crystal
  ctx.strokeStyle = COLORS.crystal;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let arm = 0; arm < 6; arm++) {
    const a = flake.angle + (arm * Math.PI) / 3;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    ctx.moveTo(flake.x, flake.y);
    ctx.lineTo(flake.x + cos * flake.size, flake.y + sin * flake.size);
    const bx = flake.x + cos * flake.size * 0.6;
    const by = flake.y + sin * flake.size * 0.6;
    for (const side of [-0.7, 0.7]) {
      ctx.moveTo(bx, by);
      ctx.lineTo(
        bx + Math.cos(a + side) * flake.size * 0.35,
        by + Math.sin(a + side) * flake.size * 0.35,
      );
    }
  }
  ctx.stroke();
}

export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let frame = 0;
    let last = performance.now();

    const resize = () => {
      // Capped pixel ratio and flake count keep this light on phones.
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(Math.round(width / 11), 130);
      flakes = Array.from({ length: count }, () => createFlake(width, height));
    };

    const burst = () => {
      for (let i = 0; i < 90; i++) {
        flakes.push({
          ...createFlake(width, height),
          x: 48,
          y: height - 48,
          vx: 60 + Math.random() * 420,
          vy: -(180 + Math.random() * 520),
          thrown: true,
        });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, width, height);

      flakes = flakes.filter((f) => !f.thrown || f.y < height + 20);
      for (const flake of flakes) {
        if (flake.thrown) {
          // Arc up and out, then settle into a gentle fall.
          flake.vx *= 1 - 1.2 * dt;
          flake.vy = Math.min(flake.vy + 420 * dt, 90);
        }
        flake.x += (flake.vx + Math.sin(now / 1400 + flake.phase) * 14) * dt;
        flake.y += flake.vy * dt;
        flake.angle += flake.spin * dt;

        if (!flake.thrown) {
          if (flake.y > height + 10) {
            flake.y = -10;
            flake.x = Math.random() * width;
          }
          if (flake.x > width + 10) flake.x = -10;
          if (flake.x < -10) flake.x = width + 10;
        }
        drawFlake(ctx, flake);
      }
      frame = requestAnimationFrame(tick);
    };

    resize();
    frame = requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    window.addEventListener(SNOW_BURST_EVENT, burst);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener(SNOW_BURST_EVENT, burst);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 h-full w-full pointer-events-none z-[60]"
    />
  );
}
