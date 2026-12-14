import { GOLDEN_ANGLE, TAU } from "./math";

/**
 * Sprites are drawn ONCE into off-screen canvases, then stamped with
 * drawImage every frame. That is what keeps the animations buttery smooth.
 */

export interface Sprite {
  cv: HTMLCanvasElement;
  /** origin (where the petal attaches) inside the sprite */
  ox: number;
  oy: number;
  /** natural length of the petal inside the sprite */
  len: number;
}

function makeCanvas(w: number, h: number) {
  const cv = document.createElement("canvas");
  cv.width = Math.ceil(w);
  cv.height = Math.ceil(h);
  const g = cv.getContext("2d")!;
  return { cv, g };
}

/** A rounded petal / leaf pointing along +x, base at the origin. */
export function petalSprite(c0: string, c1: string, c2: string, L = 220): Sprite {
  const H = L * 0.8;
  const pad = 6;
  const { cv, g } = makeCanvas(L + pad * 2, H + pad * 2);
  const ox = pad;
  const oy = cv.height / 2;
  g.translate(ox, oy);

  const grad = g.createLinearGradient(0, 0, L, 0);
  grad.addColorStop(0, c0);
  grad.addColorStop(0.55, c1);
  grad.addColorStop(1, c2);

  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(L * 0.15, -H * 0.7, L * 0.78, -H * 0.62, L * 0.96, -H * 0.14);
  g.quadraticCurveTo(L * 1.04, 0, L * 0.96, H * 0.14);
  g.bezierCurveTo(L * 0.78, H * 0.62, L * 0.15, H * 0.7, 0, 0);
  g.closePath();
  g.fillStyle = grad;
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = "rgba(255,255,255,0.35)";
  g.stroke();

  // soft vein
  g.beginPath();
  g.moveTo(L * 0.06, 0);
  g.quadraticCurveTo(L * 0.5, 0, L * 0.84, 0);
  g.lineWidth = 1.6;
  g.strokeStyle = "rgba(255,255,255,0.25)";
  g.stroke();

  return { cv, ox, oy, len: L };
}

/** Soft radial glow. `rgb` = "255,120,180" */
export function glowSprite(rgb: string, size = 96): HTMLCanvasElement {
  const { cv, g } = makeCanvas(size, size);
  const r = size / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.14, `rgba(${rgb},0.95)`);
  grad.addColorStop(0.42, `rgba(${rgb},0.28)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return cv;
}

/** Plain soft blob (no white core) – used for ambient light. */
export function blobSprite(rgb: string, size = 128): HTMLCanvasElement {
  const { cv, g } = makeCanvas(size, size);
  const r = size / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, `rgba(${rgb},0.9)`);
  grad.addColorStop(0.5, `rgba(${rgb},0.25)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return cv;
}

/** Golden flower centre made of phyllotaxis seeds. */
export function centerSprite(size = 128): HTMLCanvasElement {
  const { cv, g } = makeCanvas(size, size);
  const c = size / 2;
  const disc = g.createRadialGradient(c, c, 0, c, c, c * 0.95);
  disc.addColorStop(0, "#fff0a8");
  disc.addColorStop(0.55, "#ffc533");
  disc.addColorStop(1, "#c2680c");
  g.fillStyle = disc;
  g.beginPath();
  g.arc(c, c, c * 0.95, 0, TAU);
  g.fill();

  const n = 70;
  const k = (c * 0.86) / Math.sqrt(n);
  for (let i = 1; i < n; i++) {
    const a = i * GOLDEN_ANGLE;
    const r = k * Math.sqrt(i);
    const x = c + Math.cos(a) * r;
    const y = c + Math.sin(a) * r;
    g.fillStyle = "rgba(120,53,15,0.55)";
    g.beginPath();
    g.arc(x, y, size * 0.022, 0, TAU);
    g.fill();
    g.fillStyle = "rgba(255,244,190,0.7)";
    g.beginPath();
    g.arc(x - size * 0.006, y - size * 0.006, size * 0.01, 0, TAU);
    g.fill();
  }
  return cv;
}

/** A little glossy heart. */
export function heartSprite(c0: string, c1: string, size = 64): HTMLCanvasElement {
  const { cv, g } = makeCanvas(size, size);
  const u = size / 38;
  g.beginPath();
  for (let a = 0; a <= TAU + 0.05; a += 0.06) {
    const x = 16 * Math.pow(Math.sin(a), 3);
    const y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
    const px = size / 2 + x * u;
    const py = size / 2 + (y + 2.5) * u;
    if (a === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
  const grad = g.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, c0);
  grad.addColorStop(1, c1);
  g.fillStyle = grad;
  g.fill();
  g.fillStyle = "rgba(255,255,255,0.35)";
  g.beginPath();
  g.ellipse(size * 0.34, size * 0.34, size * 0.1, size * 0.06, -0.7, 0, TAU);
  g.fill();
  return cv;
}
