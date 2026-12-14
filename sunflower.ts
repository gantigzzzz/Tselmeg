import type { SceneFactory } from "./types";
import { GOLDEN_ANGLE, TAU, clamp, mulberry32 } from "../lib/math";
import { blobSprite } from "../lib/sprites";
import { drawStars, makeStars } from "../lib/stars";

const BANDS = 26;

export const createSunflower: SceneFactory = (ctx, w, h) => {
  const rnd = mulberry32(5);
  const s = Math.min(w, h);
  const cx = w / 2;
  const cy = h / 2;
  const N = w * h > 420000 ? 1500 : 1100;
  const maxR = s * 0.4;
  const spread = maxR / Math.sqrt(N);
  const sizeK = Math.max(0.65, s / 620);

  // precomputed per-dot constants
  const rad = new Float32Array(N);
  const dot = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    rad[i] = spread * Math.sqrt(i);
    dot[i] = (1.3 + 3.3 * Math.pow(i / N, 0.9)) * sizeK;
  }

  // gold → orange → pink → violet bands (one fill() per band)
  const colors: string[] = [];
  for (let b = 0; b < BANDS; b++) {
    const f = b / (BANDS - 1);
    const hue = (50 - f * 85 + 360) % 360;
    colors.push(`hsl(${hue.toFixed(0)} 96% ${(58 + f * 10).toFixed(0)}%)`);
  }

  const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.75);
  bg.addColorStop(0, "#2b0f3f");
  bg.addColorStop(1, "#0a0514");
  const glow = blobSprite("255,170,90", 128);
  const halo = blobSprite("255,90,160", 128);

  const stars = makeStars(60, w, h, rnd);
  const ring = Array.from({ length: 56 }, (_, i) => ({
    a: (i / 56) * TAU,
    ph: rnd() * TAU,
    r: 0.8 + rnd() * 1.6,
  }));

  return {
    frame(t) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      drawStars(ctx, stars, t, 0.7);

      // breathing glow
      const pulse = 0.85 + 0.15 * Math.sin(t * 1.6);
      ctx.globalAlpha = 0.55 * pulse;
      const hs = maxR * 3.3;
      ctx.drawImage(halo, cx - hs / 2, cy - hs / 2, hs, hs);
      ctx.globalAlpha = 0.7 * pulse;
      const gs = maxR * 1.2;
      ctx.drawImage(glow, cx - gs / 2, cy - gs / 2, gs, gs);
      ctx.globalAlpha = 1;

      // dots appear from the centre outwards
      const shown = Math.min(N, Math.floor(Math.pow(clamp(t / 3.8), 1.15) * N));
      const spin = t * 0.1;
      // tiny angle drift → the spiral arms slowly morph (very hypnotic)
      const step = GOLDEN_ANGLE + 0.00055 * Math.sin(t * 0.32);

      const perBand = N / BANDS;
      for (let b = 0; b < BANDS; b++) {
        const from = Math.floor(b * perBand);
        const to = Math.min(shown, Math.floor((b + 1) * perBand));
        if (to <= from) break;
        ctx.beginPath();
        for (let i = from; i < to; i++) {
          const a = i * step + spin;
          const wob = 1 + 0.16 * Math.sin(t * 2.2 - i * 0.012);
          const r = dot[i] * wob;
          const x = cx + Math.cos(a) * rad[i];
          const y = cy + Math.sin(a) * rad[i];
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, TAU);
        }
        ctx.fillStyle = colors[b];
        ctx.fill();
      }

      // sparkle ring
      const ra = clamp((t - 2.5) / 1.5);
      if (ra > 0) {
        ctx.fillStyle = "#ffe9f4";
        const rr = maxR * 1.2;
        for (const p of ring) {
          const a = p.a - t * 0.18;
          ctx.globalAlpha = ra * (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 2.4 + p.ph)));
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, p.r * sizeK, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    },
  };
};
