import type { SceneFactory } from "./types";
import { TAU, clamp, easeOutBack, easeOutCubic, mulberry32 } from "../lib/math";
import { centerSprite, glowSprite, petalSprite } from "../lib/sprites";
import { drawStars, makeStars } from "../lib/stars";

const PALETTES = [
  { base: "#d6176b", mid: "#ff6fae", tip: "#ffd3e8" }, // pink
  { base: "#b8123f", mid: "#ff5577", tip: "#ffc4d0" }, // rose
  { base: "#6d28d9", mid: "#b08cff", tip: "#ecdfff" }, // lavender
  { base: "#e4501f", mid: "#ff9a68", tip: "#ffe4cf" }, // peach
  { base: "#ee86b8", mid: "#ffcfe5", tip: "#ffffff" }, // blush
];

// dx = horizontal offset (× s), top = head height above the bottom (× h), r = size
const SPEC = [
  { dx: 0.0, top: 0.66, r: 1.0, pal: 0 },
  { dx: -0.24, top: 0.56, r: 0.9, pal: 2 },
  { dx: 0.24, top: 0.58, r: 0.92, pal: 3 },
  { dx: -0.44, top: 0.4, r: 0.78, pal: 1 },
  { dx: 0.44, top: 0.42, r: 0.8, pal: 4 },
  { dx: -0.14, top: 0.36, r: 0.6, pal: 4 },
  { dx: 0.15, top: 0.4, r: 0.64, pal: 1 },
];

const LAYERS = [
  { n: 9, len: 1.0, wid: 1.0, spr: 0 },
  { n: 7, len: 0.74, wid: 0.95, spr: 1 },
  { n: 5, len: 0.5, wid: 0.9, spr: 1 },
];

export const createFlowers: SceneFactory = (ctx, w, h) => {
  const rnd = mulberry32(11);
  const s = Math.min(w * 0.82, h * 1.05);
  const baseX = w / 2;
  const baseY = h * 1.04;

  const outer = PALETTES.map((p) => petalSprite(p.base, p.mid, p.tip));
  const inner = PALETTES.map((p) => petalSprite("#7a0b3c", p.base, p.mid));
  const leaf = petalSprite("#0f5132", "#1f9d5a", "#8be8a8", 180);
  const center = centerSprite(128);
  const headGlow = glowSprite("255,120,180", 128);
  const pollenGlow = glowSprite("255,225,160", 32);

  const flowers = SPEC.map((sp, i) => {
    const hx = baseX + sp.dx * s;
    const hy = h * (1 - sp.top);
    return {
      hx,
      hy,
      R: 0.17 * s * sp.r,
      cx: baseX + sp.dx * s * 0.16,
      cy: baseY - (baseY - hy) * 0.56,
      delay: 0.2 + i * 0.3,
      phase: rnd() * TAU,
      tilt: (rnd() - 0.5) * 0.6,
      rot: rnd() * TAU,
      pal: sp.pal,
      side: i % 2 === 0 ? 1 : -1,
    };
  });
  // draw the ones lower on screen last so they sit in front
  const order = [...flowers].sort((a, b) => a.hy - b.hy);

  const stars = makeStars(Math.round((w * h) / 9000), w, h * 0.7, rnd);

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#110826");
  sky.addColorStop(0.55, "#2a1247");
  sky.addColorStop(1, "#5a1f5b");
  const aura = ctx.createRadialGradient(w / 2, h * 0.5, 0, w / 2, h * 0.5, s * 0.8);
  aura.addColorStop(0, "rgba(255,111,174,0.28)");
  aura.addColorStop(1, "rgba(255,111,174,0)");

  // floating pollen
  const pollen = Array.from({ length: 38 }, () => ({
    x: rnd() * w,
    y: rnd() * h,
    vy: 8 + rnd() * 18,
    r: 5 + rnd() * 9,
    ph: rnd() * TAU,
  }));

  // falling petals
  const fall = Array.from({ length: 16 }, () => ({
    x: rnd() * w,
    y: -rnd() * h,
    vy: (14 + rnd() * 22) * (s / 520),
    sway: 14 + rnd() * 26,
    ph: rnd() * TAU,
    rot: rnd() * TAU,
    rv: (rnd() - 0.5) * 2,
    len: s * (0.03 + rnd() * 0.03),
    pal: Math.floor(rnd() * PALETTES.length),
  }));

  const stemWidth = Math.max(2.2, s * 0.011);

  return {
    frame(t, dt) {
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);
      drawStars(ctx, stars, t);

      // pollen
      for (const p of pollen) {
        p.y -= p.vy * dt;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = rnd() * w;
        }
        const x = p.x + Math.sin(t * 0.6 + p.ph) * 14;
        ctx.globalAlpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.7 + p.ph));
        ctx.drawImage(pollenGlow, x - p.r / 2, p.y - p.r / 2, p.r, p.r);
      }
      ctx.globalAlpha = 1;

      // ---- stems + leaves ----
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const f of flowers) {
        const g = easeOutCubic(clamp((t - f.delay) / 1.7));
        if (g <= 0) continue;
        const sway = Math.sin(t * 0.8 + f.phase) * s * 0.01 * g;
        const hx = f.hx + sway;
        const c1x = f.cx + sway * 0.5;

        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        const seg = 22;
        for (let k = 1; k <= seg; k++) {
          const u = (g * k) / seg;
          const iu = 1 - u;
          ctx.lineTo(
            iu * iu * baseX + 2 * iu * u * c1x + u * u * hx,
            iu * iu * baseY + 2 * iu * u * f.cy + u * u * f.hy,
          );
        }
        ctx.lineWidth = stemWidth * (0.7 + 0.3 * (f.R / (0.17 * s)));
        ctx.strokeStyle = "#2a9d62";
        ctx.stroke();

        // leaves
        for (let li = 0; li < 2; li++) {
          const u = li === 0 ? 0.4 : 0.62;
          const lg = easeOutBack(clamp((g - u) / 0.35));
          if (lg <= 0) continue;
          const iu = 1 - u;
          const px = iu * iu * baseX + 2 * iu * u * c1x + u * u * hx;
          const py = iu * iu * baseY + 2 * iu * u * f.cy + u * u * f.hy;
          const dx = 2 * iu * (c1x - baseX) + 2 * u * (hx - c1x);
          const dy = 2 * iu * (f.cy - baseY) + 2 * u * (f.hy - f.cy);
          const ang = Math.atan2(dy, dx) + (li === 0 ? f.side : -f.side) * 0.95;
          const sc = ((f.R * 0.95) / leaf.len) * lg;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang);
          ctx.scale(sc, sc * 0.85);
          ctx.drawImage(leaf.cv, -leaf.ox, -leaf.oy);
          ctx.restore();
        }
      }

      // ---- heads ----
      for (const f of order) {
        const g = clamp((t - f.delay) / 1.7);
        if (g < 0.93) continue;
        const bt = clamp((t - f.delay - 1.45) / 1.9);
        const bloom = 0.1 + 0.9 * easeOutBack(bt);
        const sway = Math.sin(t * 0.8 + f.phase) * s * 0.01;
        const x = f.hx + sway;
        const y = f.hy;

        // halo
        ctx.globalAlpha = 0.55 * bt;
        const gs = f.R * 3.4 * bloom;
        ctx.drawImage(headGlow, x - gs / 2, y - gs / 2, gs, gs);
        ctx.globalAlpha = 1;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(f.tilt + Math.sin(t * 0.5 + f.phase) * 0.04);
        ctx.scale(1, 0.86);
        const spin = f.rot + t * 0.04;
        for (let li = 0; li < LAYERS.length; li++) {
          const L = LAYERS[li];
          const sp = L.spr === 0 ? outer[f.pal] : inner[f.pal];
          const sx = (f.R * L.len * bloom) / sp.len;
          const sy = sx * L.wid * (0.8 + 0.2 * bt);
          const off = spin + li * (Math.PI / L.n) + li * 0.35;
          for (let k = 0; k < L.n; k++) {
            ctx.save();
            ctx.rotate(off + (k * TAU) / L.n);
            ctx.scale(sx, sy);
            ctx.drawImage(sp.cv, -sp.ox, -sp.oy);
            ctx.restore();
          }
        }
        const cs = f.R * 0.62 * (0.55 + 0.45 * bt) * bloom;
        ctx.rotate(t * 0.15);
        ctx.drawImage(center, -cs / 2, -cs / 2, cs, cs);
        ctx.restore();
      }

      // ---- falling petals (fade in after the bloom) ----
      const fa = clamp((t - 3.6) / 1.6);
      if (fa > 0) {
        ctx.globalAlpha = fa * 0.9;
        for (const p of fall) {
          p.y += p.vy * dt;
          p.rot += p.rv * dt;
          if (p.y > h + 20) {
            p.y = -20;
            p.x = rnd() * w;
          }
          const x = p.x + Math.sin(t * 0.9 + p.ph) * p.sway;
          const sp = outer[p.pal];
          const sc = p.len / sp.len;
          ctx.save();
          ctx.translate(x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(sc, sc * (0.35 + 0.65 * Math.abs(Math.cos(t * 1.3 + p.ph))));
          ctx.drawImage(sp.cv, -sp.ox, -sp.oy);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
    },
  };
};
