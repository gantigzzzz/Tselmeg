import { useCallback, useState } from "react";
import CanvasStage from "./CanvasStage";
import CodeWindow from "./CodeWindow";
import LetterCard from "./LetterCard";
import type { SceneDef } from "../scenes";
import { cn } from "../utils/cn";

interface Props {
  scene: SceneDef;
  index: number;
  total: number;
  showCode: boolean;
}

export default function SceneView({ scene, index, total, showCode }: Props) {
  const [running, setRunning] = useState(false);
  const onDone = useCallback(() => setRunning(true), []);

  return (
    <section className="animate-fade-up flex h-full flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:gap-4 lg:px-6 lg:py-4">
      <CodeWindow
        file={scene.file}
        code={scene.code}
        onDone={onDone}
        className={cn(
          "order-2 shrink-0 lg:order-1 lg:h-auto lg:w-[min(36%,460px)]",
          scene.kind === "letter" ? "h-[24%]" : "h-[34%]",
          !showCode && "hidden",
        )}
      />

      <div className="relative order-1 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0a0612] shadow-[0_0_70px_-25px_rgba(255,111,174,0.45)] lg:order-2">
        <div className="relative min-h-0 flex-1">
          {running ? (
            <>
              <CanvasStage factory={scene.factory} />
              {scene.kind === "letter" && <LetterCard />}
            </>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(ellipse_at_center,#1d0e36_0%,#0a0612_70%)]">
              <div className="flex gap-1.5">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="h-2 w-2 animate-bounce rounded-full bg-pink-400/80"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
              <p className="font-mono text-xs text-white/40">// waiting for the code…</p>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-[#0d0719] px-4 py-2.5">
          <p className="font-script text-lg leading-tight text-pink-100 sm:text-2xl">
            {scene.caption}
          </p>
          <span className="hidden shrink-0 font-mono text-[11px] text-white/30 sm:block">
            {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
        </div>
      </div>
    </section>
  );
}
