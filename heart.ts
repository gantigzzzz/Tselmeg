import type { SceneFactory } from "./types";
import { TAU, clamp } from "../lib/math";
import { NAME } from "../config";

const COLORS = ["#ff2e63", "#ff4f7f", "#ff7aa2", "#ff9fbd", "#ffc7da", "#ffffff"];
const SHARE = [0.2, 0.18, 0.2, 0.18, 0.14, 0.1];

/** Rasterise text off-screen and return the pixel positions that are "ink". */
function sampleText(text: string, w: number, h: number, step: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  const font = (px: number) => `700 ${px}px "Dancing Script", "Brush Script MT", cursive`;
  g.font = font(100);
  const base = g.measureText(text).width || 300;
  const px = Math.min((100 * w * 0.8) / base, h * 0.34);
  g.font = font(px);
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.fillStyle = "#fff";
  g.lineWidth = px * 0.035;
  g.strokeStyle = "#fff";
  const m = g.measureText(text);
  const y = h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  g.fillText(text, w / 2, y);
  g.strokeText(text, w / 2, y);

  const data = g.getImageData(0, 0, w, h).data;
  const pts: number[] = [];
  for (let yy = 0; yy < h; yy += step) {
    for (let xx = 0; xx < w; xx += step) {
      if (data[(yy * w + xx) * 4 + 3] > 140) pts.push(xx, yy);
    }
  }
  return pts;
}

export const createHeart: SceneFactory = (ctx, w, h) => {
  const N = w * h > 420000 ? 2800 : 2300;
  const cx = w / 2;
  const unit = (Math.min(w, h) * 0.74) / 32;
  const cy = h / 2 - 2.5 * unit;
  const sz = clamp(Math.min(w, h) / 250, 1.6, 3);

  // --- heart targets (normalised units) ---
  const heartX = (t: number) => 16 * Math.pow(Math.sin(t), 3);
  const heartY = (t: number) =>
    -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));

  // outline polygon → lets us scatter fill particles evenly *inside* the heart
  const POLY = 220;
  const poly: number[] = [];
  for (let i = 0; i < POLY; i++) {
    const t = (i / POLY) * TAU;
    poly.push(heartX(t), heartY(t));
  }
  const inside = (x: number, y: number) => {
    let c = false;
    for (let i = 0, j = POLY - 1; i < POLY; j = i++) {
      const xi = poly[i * 2];
      const yi = poly[i * 2 + 1];
      const xj = poly[j * 2];
      const yj = poly[j * 2 + 1];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };

  const hx = new Float32Array(N);
  const hy = new Float32Array(N);
  const bucketEnd: number[] = [];
  let idx = 0;
  for (let b = 0; b < COLORS.length; b++) {
    const count = b === COLORS.length - 1 ? N - idx : Math.round(N * SHARE[b]);
    for (let n = 0; n < count && idx < N; n++, idx++) {
      if (b < 2) {
        // outline
        const t = Math.random() * TAU;
        const k = 1 + (Math.random() - 0.5) * 0.05;
        hx[idx] = heartX(t) * k;
        hy[idx] = heartY(t) * k;
      } else {
        // fill: rejection sampling, slightly biased towards the rim for a rich edge
        let x = 0;
        let y = 0;
        for (let tries = 0; tries < 40; tries++) {
          x = (Math.random() * 2 - 1) * 16;
          y = -12.5 + Math.random() * 30;
          if (inside(x, y)) break;
        }
        if (b < 4 && Math.random() < 0.5) {
          const pull = 1 + Math.random() * 0.12;
          x *= pull * 0.9;
          y *= pull * 0.9;
        }
        hx[idx] = x;
        hy[idx] = y;
      }
    }
    bucketEnd.push(idx);
  }

  // --- text targets ---
  const pts = sampleText(NAME, Math.round(w), Math.round(h), 2);
  const tx = new Float32Array(N);
  const ty = new Float32Array(N);
  const nPts = pts.length / 2;
  for (let i = 0; i < N; i++) {
    if (nPts === 0) {
      tx[i] = cx + hx[i] * unit;
      ty[i] = cy + hy[i] * unit;
    } else {
      const j = Math.floor(Math.random() * nPts) * 2;
      tx[i] = pts[j] + (Math.random() - 0.5) * 1.5;
      ty[i] = pts[j + 1] + (Math.random() - 0.5) * 1.5;
    }
  }

  // --- live particles, born on a ring around the stage ---
  const px = new Float32Array(N);
  const py = new Float32Array(N);
  const sp = new Float32Array(N);
  const ph = new Float32Array(N);
  const far = Math.max(w, h) * 0.75;
  for (let i = 0; i < N; i++) {
    const a = Math.random() * TAU;
    const r = far * (0.7 + Math.random() * 0.5);
    px[i] = cx + Math.cos(a) * r;
    py[i] = cy + Math.sin(a) * r;
    sp[i] = 1.6 + Math.random() * 3.6;
    ph[i] = Math.random() * TAU;
  }

  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, unit * 22);
  glow.addColorStop(0, "rgba(255,60,120,0.9)");
  glow.addColorStop(1, "rgba(255,60,120,0)");

  ctx.fillStyle = "#0c0514";
  ctx.fillRect(0, 0, w, h);

  return {
    frame(t, dt) {
      const mode = t % 10 < 5.4 ? 0 : 1; // heart ↔ name
      const beat = Math.pow(Math.max(0, Math.sin(t * 5.4)), 8);
      const U = unit * (1 + 0.055 * beat);

      // translucent fade = soft motion trails
      ctx.fillStyle = "rgba(12,5,20,0.3)";
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = (mode === 0 ? 0.05 : 0.025) + 0.05 * beat;
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;

      for (let i = 0; i < N; i++) {
        const jx = Math.sin(t * 2.3 + ph[i]) * 0.9;
        const jy = Math.cos(t * 2.1 + ph[i] * 1.3) * 0.9;
        let x: number;
        let y: number;
        if (mode === 0) {
          x = cx + hx[i] * U + jx;
          y = cy + hy[i] * U + jy;
        } else {
          x = tx[i] + jx * 0.5;
          y = ty[i] + jy * 0.5;
        }
        const k = 1 - Math.exp(-dt * sp[i]);
        px[i] += (x - px[i]) * k;
        py[i] += (y - py[i]) * k;
      }

      let start = 0;
      for (let b = 0; b < COLORS.length; b++) {
        const end = bucketEnd[b];
        const size = b === 5 ? sz * 1.5 : sz;
        ctx.fillStyle = COLORS[b];
        ctx.beginPath();
        for (let i = start; i < end; i++) ctx.rect(px[i], py[i], size, size);
        ctx.fill();
        start = end;
      }
    },
  };
};
