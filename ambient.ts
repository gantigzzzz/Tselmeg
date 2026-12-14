import type { SceneFactory } from "./types";
import { TAU, mulberry32 } from "../lib/math";
import { blobSprite, heartSprite, petalSprite } from "../lib/sprites";
import { drawStars, makeStars } from "../lib/stars";

function background(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#07031a");
  sky.addColorStop(0.55, "#1b0b39");
  sky.addColorStop(1, "#3d1050");
  const pink = blobSprite("255,90,170", 128);
  const violet = blobSprite("130,90,255", 128);
  const m = Math.max(w, h);
  return () => {
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.35;
    ctx.drawImage(pink, -m * 0.1, h - m * 0.45, m * 0.9, m * 0.9);
    ctx.globalAlpha = 0.3;
    ctx.drawImage(violet, w - m * 0.7, -m * 0.3, m * 0.9, m * 0.9);
    ctx.globalAlpha = 1;
  };
}

/** Intro backdrop: twinkling stars + an occasional shooting star. */
export const createStarfield: SceneFactory = (ctx, w, h) => {
  const rnd = mulberry32(3);
  const paint = background(ctx, w, h);
  const stars = makeStars(Math.round(Math.min(200, (w * h) / 5000)), w, h, rnd);
  let shoot: { x: number; y: number; vx: number; vy: number; life: number } | null = null;
  let next = 1.2;

  return {
    frame(t, dt) {
      paint();
      drawStars(ctx, stars, t);

      if (!shoot && t > next) {
        const a = 0.45 + Math.random() * 0.35;
        const v = Math.max(w, h) * 0.9;
        shoot = {
          x: w * (0.1 + Math.random() * 0.6),
          y: h * Math.random() * 0.35,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 1,
        };
      }
      if (shoot) {
        shoot.x += shoot.vx * dt;
        shoot.y += shoot.vy * dt;
        shoot.life -= dt * 0.9;
        if (shoot.life <= 0) {
          shoot = null;
          next = t + 2.5 + Math.random() * 3;
        } else {
          ctx.fillStyle = "#fff";
          for (let k = 0; k < 10; k++) {
            ctx.globalAlpha = (1 - k / 10) * Math.min(1, shoot.life * 2);
            const r = 2.2 * (1 - k / 12);
            ctx.beginPath();
            ctx.arc(shoot.x - shoot.vx * k * 0.011, shoot.y - shoot.vy * k * 0.011, r, 0, TAU);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      }
    },
  };
};

/** Letter backdrop: night sky, falling petals and floating hearts. */
export const createPetalRain: SceneFactory = (ctx, w, h) => {
  const rnd = mulberry32(9);
  const paint = background(ctx, w, h);
  const stars = makeStars(Math.round(Math.min(120, (w * h) / 6000)), w, h, rnd);
  const petals = [
    petalSprite("#d6176b", "#ff6fae", "#ffd3e8", 120),
    petalSprite("#b08cff", "#d9c6ff", "#ffffff", 120),
    petalSprite("#ee86b8", "#ffcfe5", "#ffffff", 120),
  ];
  const hearts = [heartSprite("#ff7aa2", "#ff2e63", 48), heartSprite("#ffc7da", "#ff6fae", 48)];
  const s = Math.min(w, h);

  const fall = Array.from({ length: 26 }, () => ({
    x: rnd() * w,
    y: rnd() * h,
    vy: (18 + rnd() * 32) * (s / 520 + 0.4),
    sway: 14 + rnd() * 30,
    ph: rnd() * TAU,
    rot: rnd() * TAU,
    rv: (rnd() - 0.5) * 1.6,
    len: 14 + rnd() * 18,
    spr: Math.floor(rnd() * petals.length),
  }));
  const floaters = Array.from({ length: 14 }, () => ({
    x: rnd() * w,
    y: rnd() * h,
    vy: 14 + rnd() * 26,
    size: 12 + rnd() * 20,
    ph: rnd() * TAU,
    spr: Math.floor(rnd() * hearts.length),
  }));

  return {
    frame(t, dt) {
      paint();
      drawStars(ctx, stars, t, 0.8);

      for (const p of fall) {
        p.y += p.vy * dt;
        p.rot += p.rv * dt;
        if (p.y > h + 24) {
          p.y = -24;
          p.x = rnd() * w;
        }
        const x = p.x + Math.sin(t * 0.8 + p.ph) * p.sway;
        const sp = petals[p.spr];
        const sc = p.len / sp.len;
        ctx.save();
        ctx.translate(x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(sc, sc * (0.35 + 0.65 * Math.abs(Math.cos(t * 1.2 + p.ph))));
        ctx.drawImage(sp.cv, -sp.ox, -sp.oy);
        ctx.restore();
      }

      for (const f of floaters) {
        f.y -= f.vy * dt;
        if (f.y < -40) {
          f.y = h + 40;
          f.x = rnd() * w;
        }
        const x = f.x + Math.sin(t * 0.7 + f.ph) * 16;
        const edge = Math.min(1, Math.max(0, Math.min(f.y, h - f.y) / 80));
        ctx.globalAlpha = 0.65 * edge;
        ctx.drawImage(hearts[f.spr], x - f.size / 2, f.y - f.size / 2, f.size, f.size);
      }
      ctx.globalAlpha = 1;
    },
  };
};
