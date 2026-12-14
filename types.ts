export interface SceneInstance {
  /** t = seconds since the scene started, dt = seconds since last frame (clamped) */
  frame(t: number, dt: number): void;
}

export type SceneFactory = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dpr: number,
) => SceneInstance;
