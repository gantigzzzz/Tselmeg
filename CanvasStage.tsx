import { memo, useEffect, useRef } from "react";
import type { SceneFactory, SceneInstance } from "../scenes/types";

interface Props {
  factory: SceneFactory;
  className?: string;
}

/**
 * Hosts one canvas animation:
 *  - a single requestAnimationFrame loop (auto-paused by the browser in hidden tabs)
 *  - DPR capped so big/retina screens never push too many pixels
 *  - opaque canvas (alpha:false) which is faster to composite
 *  - re-creates the scene only when the container really changes size
 */
function CanvasStage({ factory, className }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let inst: SceneInstance | null = null;
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let cw = 0;
    let ch = 0;
    let resizeTimer = 0;

    const setup = () => {
      const w = Math.floor(wrap.clientWidth);
      const h = Math.floor(wrap.clientHeight);
      if (w < 2 || h < 2) return;
      if (inst && w === cw && h === ch) return;
      cw = w;
      ch = h;

      let dpr = Math.min(window.devicePixelRatio || 1, 2);
      while (dpr > 1 && w * h * dpr * dpr > 2_400_000) dpr = Math.max(1, dpr - 0.25);

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      t = 0;
      inst = factory(ctx, w, h, dpr);
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      t += dt;
      inst?.frame(t, dt);
    };

    setup();
    last = performance.now();
    raf = requestAnimationFrame(loop);

    const ro = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(setup, 140);
    });
    ro.observe(wrap);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      ro.disconnect();
      inst = null;
    };
  }, [factory]);

  return (
    <div ref={wrapRef} className={className ?? "absolute inset-0"}>
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}

export default memo(CanvasStage);
