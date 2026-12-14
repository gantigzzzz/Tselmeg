import type { SceneFactory } from "./types";
import { clamp } from "../lib/math";
import { NAME } from "../config";

const GLYPHS = "01{}[]()<>/;:=+-*&|#$%@!?~^abcdefghijklmnopqrstuvwxyz";
const TRAILS = ["#ff5fa2", "#ff7ab8", "#b58bff", "#ff5fa2", "#8f7bff"];
const BG = "10,6,18";
const STEP = 1 / 30;

const pick = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];

export const createMatrix: SceneFactory = (ctx, w, h) => {
  // ---------- rain columns ----------
  const fs = w < 520 ? 13 : 16;
  const cols = Math.floor(w / fs);
  const x0 = (w - cols * fs) / 2;
  const drops = Array.from({ length: cols }, () => ({
    row: -Math.random() * (h / fs),
    acc: Math.random(),
    speed: 7 + Math.random() * 17,
    prev: "",
    color: TRAILS[(Math.random() * TRAILS.length) | 0],
  }));

  // ---------- name mask (finer grid so the word stays readable) ----------
  const cell = clamp(Math.round(w / 62), 6, 11);
  const gc = Math.floor(w / cell);
  const gr = Math.floor(h / cell);
  const gx0 = (w - gc * cell) / 2;
  const gy0 = (h - gr * cell) / 2;
  const mask = document.createElement("canvas");
  mask.width = Math.round(w);
  mask.height = Math.round(h);
  const mg = mask.getContext("2d", { willReadFrequently: true })!;
  const font = (px: number) => `800 ${px}px "Inter", "Arial Black", sans-serif`;
  const word = NAME.toUpperCase();
  mg.font = font(100);
  const base = mg.measureText(word).width || 400;
  const px = Math.min((100 * w * 0.84) / base, h * 0.3);
  mg.font = font(px);
  mg.textAlign = "center";
  mg.textBaseline = "middle";
  mg.fillStyle = "#fff";
  mg.fillText(word, w / 2, h / 2);
  const data = mg.getImageData(0, 0, mask.width, mask.height).data;
  const alphaAt = (x: number, y: number) => {
    const xi = Math.min(mask.width - 1, Math.max(0, Math.round(x)));
    const yi = Math.min(mask.height - 1, Math.max(0, Math.round(y)));
    return data[(yi * mask.width + xi) * 4 + 3] > 120 ? 1 : 0;
  };
  const cells: number[] = [];
  const inName = new Uint8Array(gc * gr);
  for (let j = 0; j < gr; j++) {
    for (let i = 0; i < gc; i++) {
      const x = gx0 + i * cell;
      const y = gy0 + j * cell;
      const hits =
        alphaAt(x + cell * 0.25, y + cell * 0.25) +
        alphaAt(x + cell * 0.75, y + cell * 0.25) +
        alphaAt(x + cell * 0.25, y + cell * 0.75) +
        alphaAt(x + cell * 0.75, y + cell * 0.75);
      if (hits >= 2) {
        cells.push(x, y);
        inName[j * gc + i] = 1;
      }
    }
  }
  const nCells = cells.length / 2;
  /** true if a point lies on a letter – rain skips these so the word stays solid */
  const blocked = (x: number, y: number) => {
    const i = Math.floor((x - gx0) / cell);
    const j = Math.floor((y - gy0) / cell);
    return i >= 0 && j >= 0 && i < gc && j < gr && inName[j * gc + i] === 1;
  };

  ctx.fillStyle = `rgb(${BG})`;
  ctx.fillRect(0, 0, w, h);
  let acc = 0;
  let clock = 0;

  const stepOnce = () => {
    clock += STEP;
    ctx.fillStyle = `rgba(${BG},0.13)`;
    ctx.fillRect(0, 0, w, h);

    const ramp = clamp((clock - 1.2) / 4);

    // rain
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = `600 ${fs}px "JetBrains Mono", ui-monospace, monospace`;
    for (let i = 0; i < cols; i++) {
      const d = drops[i];
      d.acc += d.speed * STEP;
      while (d.acc >= 1) {
        d.acc -= 1;
        const x = x0 + i * fs;
        const hide = ramp > 0 && blocked(x + fs / 2, d.row * fs + fs / 2);
        if (d.prev && d.row > 0 && !(ramp > 0 && blocked(x + fs / 2, (d.row - 1) * fs + fs / 2))) {
          ctx.fillStyle = d.color;
          ctx.fillText(d.prev, x, (d.row - 1) * fs);
        }
        if (d.row >= 0) {
          d.prev = pick();
          if (!hide) {
            ctx.fillStyle = "#fff0f8";
            ctx.fillText(d.prev, x, d.row * fs);
          }
        }
        d.row += 1;
        if (d.row * fs > h && Math.random() > 0.96) {
          d.row = -Math.random() * 14;
          d.prev = "";
          d.speed = 7 + Math.random() * 17;
        }
      }
    }

    // the name materialises out of the code – glowing pink blocks with white glyphs
    if (ramp > 0 && nCells > 0) {
      const n = Math.ceil(nCells * 0.3 * ramp);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `700 ${(cell * 1.45).toFixed(1)}px "JetBrains Mono", ui-monospace, monospace`;
      for (let k = 0; k < n; k++) {
        const j = ((Math.random() * nCells) | 0) * 2;
        const x = cells[j];
        const y = cells[j + 1];
        ctx.fillStyle = `rgb(${BG})`;
        ctx.fillRect(x, y, cell, cell);
        ctx.fillStyle = "rgba(255,70,150,0.32)";
        ctx.fillRect(x, y, cell, cell);
        ctx.fillStyle = Math.random() < 0.7 ? "#ffffff" : "#ffc2e2";
        ctx.fillText(pick(), x + cell / 2, y + cell / 2 + 0.5);
      }
    }
  };

  return {
    frame(_t, dt) {
      acc += dt;
      let guard = 0;
      while (acc >= STEP && guard++ < 3) {
        acc -= STEP;
        stepOnce();
      }
      if (guard >= 3) acc = 0;
    },
  };
};
