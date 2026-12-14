import type { SceneFactory } from "./types";
import { TAU, clamp, easeOutBack, mulberry32 } from "../lib/math";
import { glowSprite } from "../lib/sprites";
import { drawStars, makeStars } from "../lib/stars";

const GLYPHS = "01{}[]()<>/;=+*&|#$%";
const LIGHT_COLORS = ["255,77,109", "255,209,102", "94,225,255", "255,143,208", "255,255,255"];

export const createTree: SceneFactory = (ctx, w, h, dpr) => {
  const rnd = mulberry32(2024);
  const cx = w / 2;

  // ---------- geometry ----------
  const treeH = Math.min(h * 0.72, w * 1.3);
  const fs = Math.max(8.5, Math.min(20, treeH / 29));
  const lineH = fs * 1.02;
  const rows = Math.floor(treeH / lineH);
  const charW = fs * 0.64;
  const trunkRows = 3;
  const total = (rows + trunkRows) * lineH;
  const topY = Math.max(fs * 3.6, (h - total) / 2 - h * 0.01);
  const groundY = topY + total + fs * 0.5;
  const maxHalf = Math.min(treeH * 0.44, w * 0.44);
  const tiers = 4;

  const hwFrac = (f: number) => {
    const tf = Math.min(tiers - 1e-6, f * tiers);
    const k = Math.floor(tf);
    const l = tf - k;
    const wBot = (k + 1) / tiers;
    const wTop = k === 0 ? 0 : (k / tiers) * 0.66;
    return wTop + (wBot - wTop) * l;
  };
  // snowy mound height at x
  const mound = (x: number) => {
    const d = (x - cx) / (w / 2);
    return groundY + 0.2 * fs - 0.9 * fs * (1 - d * d);
  };

  // ---------- static layers (painted once) ----------
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const g = c.getContext("2d")!;
    g.scale(dpr, dpr);
    return { c, g };
  };
  const { c: bgLayer, g: bg } = mk();
  const { c: treeLayer, g: tg } = mk();

  // sky
  const sky = bg.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#040816");
  sky.addColorStop(0.6, "#0b1d38");
  sky.addColorStop(1, "#1a3a56");
  bg.fillStyle = sky;
  bg.fillRect(0, 0, w, h);
  // moon
  const mx = w * 0.82;
  const my = Math.max(fs * 3, h * 0.15);
  const mr = Math.min(w, h) * 0.045;
  const moonGlow = bg.createRadialGradient(mx, my, 0, mx, my, mr * 5);
  moonGlow.addColorStop(0, "rgba(255,244,214,0.35)");
  moonGlow.addColorStop(1, "rgba(255,244,214,0)");
  bg.fillStyle = moonGlow;
  bg.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
  bg.fillStyle = "#fff6dc";
  bg.beginPath();
  bg.arc(mx, my, mr, 0, TAU);
  bg.fill();
  // far hills
  bg.fillStyle = "#16304d";
  bg.beginPath();
  bg.moveTo(0, h);
  bg.lineTo(0, groundY - h * 0.1);
  bg.quadraticCurveTo(w * 0.22, groundY - h * 0.2, w * 0.48, groundY - h * 0.08);
  bg.quadraticCurveTo(w * 0.78, groundY + h * 0.02, w, groundY - h * 0.12);
  bg.lineTo(w, h);
  bg.closePath();
  bg.fill();
  // snow ground
  const snow = bg.createLinearGradient(0, groundY - fs * 2, 0, h);
  snow.addColorStop(0, "#f2f8ff");
  snow.addColorStop(1, "#9db9dc");
  bg.fillStyle = snow;
  bg.beginPath();
  bg.moveTo(0, h);
  bg.lineTo(0, groundY + 0.2 * fs);
  bg.quadraticCurveTo(cx, groundY - 1.6 * fs, w, groundY + 0.2 * fs);
  bg.lineTo(w, h);
  bg.closePath();
  bg.fill();

  // ---------- the tree itself, made of code glyphs ----------
  interface Glyph {
    x: number;
    y: number;
    row: number;
  }
  const glyphs: Glyph[] = [];
  tg.font = `700 ${fs}px "JetBrains Mono", ui-monospace, monospace`;
  tg.textAlign = "center";
  tg.textBaseline = "middle";
  for (let r = 0; r < rows; r++) {
    const f = r / (rows - 1);
    const hw = maxHalf * hwFrac(f);
    const n = Math.round(hw / charW);
    const y = topY + r * lineH + lineH / 2;
    for (let j = -n; j <= n; j++) {
      const x = cx + j * charW;
      const light = 0.3 + rnd() * 0.7;
      const hue = 135 + rnd() * 25;
      tg.fillStyle = `hsl(${hue.toFixed(0)} ${(55 + light * 25).toFixed(0)}% ${(20 + light * 42).toFixed(0)}%)`;
      tg.fillText(GLYPHS[Math.floor(rnd() * GLYPHS.length)], x, y);
      glyphs.push({ x, y, row: r });
    }
  }
  // trunk
  tg.fillStyle = "#8b5a2b";
  for (let r = 0; r < trunkRows; r++) {
    const y = topY + (rows + r) * lineH + lineH / 2;
    for (let j = -1; j <= 1; j++) tg.fillText(r % 2 ? "|" : "#", cx + j * charW, y);
  }
  // dotted golden garlands
  tg.save();
  tg.setLineDash([1.5, 5]);
  tg.lineCap = "round";
  tg.lineWidth = Math.max(1.6, fs * 0.16);
  tg.strokeStyle = "rgba(255,214,120,0.7)";
  for (let k = 0; k < tiers; k++) {
    const f = (k + 0.62) / tiers;
    const y = topY + f * rows * lineH;
    const hw = maxHalf * hwFrac(f) * 0.94;
    if (hw < charW * 2) continue;
    tg.beginPath();
    tg.moveTo(cx - hw, y);
    tg.quadraticCurveTo(cx, y + fs * 2.4, cx + hw, y);
    tg.stroke();
  }
  tg.restore();
  // presents
  const gift = (x: number, size: number, c: string, rib: string) => {
    const y = mound(x) + size * 0.25;
    tg.fillStyle = c;
    tg.fillRect(x - size / 2, y - size, size, size);
    tg.fillStyle = "rgba(255,255,255,0.12)";
    tg.fillRect(x - size / 2, y - size, size * 0.28, size);
    tg.fillStyle = rib;
    tg.fillRect(x - size * 0.08, y - size, size * 0.16, size);
    tg.fillRect(x - size / 2, y - size * 0.58, size, size * 0.16);
    tg.beginPath();
    tg.ellipse(x - size * 0.16, y - size - size * 0.1, size * 0.17, size * 0.1, -0.4, 0, TAU);
    tg.ellipse(x + size * 0.16, y - size - size * 0.1, size * 0.17, size * 0.1, 0.4, 0, TAU);
    tg.fill();
  };
  gift(cx - maxHalf * 0.62, fs * 3.2, "#c81e4a", "#ffd166");
  gift(cx + maxHalf * 0.55, fs * 2.5, "#2563eb", "#ffe3f1");
  gift(cx + maxHalf * 0.82, fs * 1.8, "#9333ea", "#ffd166");

  // ---------- dynamic bits ----------
  const glows = LIGHT_COLORS.map((c) => glowSprite(c, 64));
  const candidates = glyphs.filter((g) => g.row > 2 && g.row < rows - 1);
  const lightCount = Math.min(candidates.length, Math.round(rows * 1.7));
  const lights: { x: number; y: number; c: number; ph: number; sp: number }[] = [];
  for (let i = 0; i < lightCount; i++) {
    const g = candidates.splice(Math.floor(rnd() * candidates.length), 1)[0];
    lights.push({ x: g.x, y: g.y, c: i % LIGHT_COLORS.length, ph: rnd() * TAU, sp: 1.6 + rnd() * 2.6 });
  }
  const starGlow = glowSprite("255,209,102", 128);
  const stars = makeStars(80, w, h * 0.55, rnd);
  const flakes = Array.from({ length: 95 }, () => ({
    x: rnd() * w,
    y: rnd() * h,
    r: 0.8 + rnd() * 1.8,
    vy: 18 + rnd() * 38,
    ph: rnd() * TAU,
  }));

  const starY = topY - fs * 1.2;
  const starR = fs * 1.7;
  const cw = treeLayer.width;

  return {
    frame(t, dt) {
      ctx.drawImage(bgLayer, 0, 0, w, h);
      drawStars(ctx, stars, t, 0.9);

      // the tree "types itself" from top to bottom
      const p = 1 - Math.pow(1 - clamp(t / 4.2), 2.2);
      const y0 = starY - fs * 2;
      const y1 = groundY + fs * 3;
      const revealY = y0 + (y1 - y0) * p;
      const rh = clamp(revealY, 0, h);
      if (rh > 0) ctx.drawImage(treeLayer, 0, 0, cw, rh * dpr, 0, 0, w, rh);
      if (p < 0.999) {
        ctx.fillStyle = "rgba(150,255,200,0.85)";
        ctx.fillRect(cx - maxHalf * 1.15, revealY, maxHalf * 2.3, 1.5);
        ctx.fillStyle = "rgba(150,255,200,0.12)";
        ctx.fillRect(cx - maxHalf * 1.15, revealY - 12, maxHalf * 2.3, 12);
      }

      // twinkling lights
      for (let i = 0; i < lights.length; i++) {
        const L = lights[i];
        if (L.y > revealY - 4) continue;
        const appear = clamp((revealY - L.y) / (fs * 6));
        const tw = 0.5 + 0.5 * Math.sin(t * L.sp + L.ph);
        const size = fs * (2.2 + 1.3 * tw);
        ctx.globalAlpha = appear * (0.3 + 0.7 * tw);
        ctx.drawImage(glows[L.c], L.x - size / 2, L.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;

      // star on top
      const sa = clamp((t - 3.4) / 1.1);
      if (sa > 0) {
        const sc = easeOutBack(sa);
        const pulse = 0.8 + 0.2 * Math.sin(t * 2.4);
        const gs = fs * 11 * sc;
        ctx.globalAlpha = 0.75 * pulse * sa;
        ctx.drawImage(starGlow, cx - gs / 2, starY - gs / 2, gs, gs);
        ctx.globalAlpha = 1;
        ctx.save();
        ctx.translate(cx, starY);
        ctx.rotate(Math.sin(t * 0.9) * 0.1);
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const r = (i % 2 === 0 ? starR : starR * 0.45) * sc;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = "#ffd166";
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = "#fff3b0";
        ctx.stroke();
        ctx.restore();
      }

      // snow (one path, one fill)
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.vy * dt;
        if (f.y > h + 4) {
          f.y = -4;
          f.x = rnd() * w;
        }
        const x = f.x + Math.sin(t * 0.8 + f.ph) * 12;
        ctx.moveTo(x + f.r, f.y);
        ctx.arc(x, f.y, f.r, 0, TAU);
      }
      ctx.fill();
    },
  };
};
