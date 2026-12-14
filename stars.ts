export interface Star {
  x: number;
  y: number;
  r: number;
  ph: number;
  sp: number;
}

export function makeStars(
  n: number,
  w: number,
  maxY: number,
  rnd: () => number = Math.random,
): Star[] {
  const stars: Star[] = [];
  for (let i = 0; i < n; i++) {
    stars.push({
      x: rnd() * w,
      y: rnd() * maxY,
      r: 0.6 + rnd() * 1.5,
      ph: rnd() * 6.28,
      sp: 0.6 + rnd() * 2.2,
    });
  }
  return stars;
}

/** One fillStyle, N tiny rects – extremely cheap. */
export function drawStars(
  ctx: CanvasRenderingContext2D,
  stars: Star[],
  t: number,
  fade = 1,
) {
  ctx.fillStyle = "#fff";
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    ctx.globalAlpha = (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph))) * fade;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}
