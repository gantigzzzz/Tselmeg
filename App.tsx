import { useCallback, useEffect, useRef, useState } from "react";
import Intro from "./components/Intro";
import SceneView from "./components/SceneView";
import { SCENES } from "./scenes";
import { NAME } from "./config";
import { startMusic, stopMusic } from "./lib/audio";
import { cn } from "./utils/cn";

type Phase = "loading" | "intro" | "leaving" | "app";

export default function App() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [index, setIndex] = useState(0);
  const [showCode, setShowCode] = useState(true);
  const [music, setMusic] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);

  // make sure the fonts used on <canvas> are ready before anything draws
  useEffect(() => {
    let alive = true;
    const finish = () => alive && setPhase("intro");
    const fonts = document.fonts;
    if (!fonts || !fonts.load) {
      finish();
      return;
    }
    Promise.race([
      Promise.all([
        fonts.load('700 40px "Dancing Script"'),
        fonts.load('700 16px "JetBrains Mono"'),
        fonts.load('800 40px "Inter"'),
        fonts.load('500 20px "Caveat"'),
      ]),
      new Promise((r) => window.setTimeout(r, 2200)),
    ])
      .catch(() => undefined)
      .then(finish);
    return () => {
      alive = false;
    };
  }, []);

  const go = useCallback((i: number) => {
    setIndex(Math.max(0, Math.min(SCENES.length - 1, i)));
  }, []);

  const last = index === SCENES.length - 1;
  const next = useCallback(() => {
    setIndex((i) => (i >= SCENES.length - 1 ? 0 : i + 1));
  }, []);

  useEffect(() => {
    if (phase !== "app") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, index, go, next]);

  const open = () => {
    startMusic();
    setMusic(true);
    setPhase("leaving");
    window.setTimeout(() => setPhase("app"), 520);
  };

  const toggleMusic = () => {
    if (music) stopMusic();
    else startMusic();
    setMusic(!music);
  };

  const scene = SCENES[index];

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-[#0a0612] text-white">
      {phase === "loading" && (
        <div className="flex flex-1 items-center justify-center text-3xl">
          <span className="animate-heartbeat">💝</span>
        </div>
      )}

      {(phase === "intro" || phase === "leaving") && (
        <Intro onOpen={open} leaving={phase === "leaving"} />
      )}

      {phase === "app" && (
        <>
          <header className="animate-fade-in flex h-12 shrink-0 items-center justify-between px-4 sm:px-6">
            <div className="font-mono text-xs text-white/60 sm:text-sm">
              <span className="text-pink-400">const</span> gift ={" "}
              <span className="text-emerald-300">"{NAME}"</span>
              <span className="text-white/40">;</span>{" "}
              <span className="animate-heartbeat inline-block text-pink-400">♥</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                aria-label="Show or hide code"
                onClick={() => setShowCode((v) => !v)}
                className={cn(
                  "h-9 rounded-full border px-3.5 font-mono text-xs transition-colors",
                  showCode
                    ? "border-pink-400/50 bg-pink-500/15 text-pink-200"
                    : "border-white/15 text-white/60 hover:text-white",
                )}
              >
                {"</>"}
              </button>
              <button
                aria-label={music ? "Mute music" : "Play music"}
                onClick={toggleMusic}
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full border transition-colors",
                  music
                    ? "border-pink-400/50 bg-pink-500/15 text-pink-200"
                    : "border-white/15 text-white/60 hover:text-white",
                )}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M11 5 6 9H3v6h3l5 4V5z" />
                  {music ? (
                    <>
                      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
                    </>
                  ) : (
                    <>
                      <path d="m16 9 5 6" />
                      <path d="m21 9-5 6" />
                    </>
                  )}
                </svg>
              </button>
            </div>
          </header>

          <main
            className="min-h-0 flex-1"
            onTouchStart={(e) => {
              const p = e.touches[0];
              touch.current = { x: p.clientX, y: p.clientY };
            }}
            onTouchEnd={(e) => {
              const s = touch.current;
              touch.current = null;
              if (!s) return;
              const p = e.changedTouches[0];
              const dx = p.clientX - s.x;
              const dy = p.clientY - s.y;
              if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) {
                if (dx < 0) go(index + 1);
                else go(index - 1);
              }
            }}
          >
            <SceneView
              key={scene.id}
              scene={scene}
              index={index}
              total={SCENES.length}
              showCode={showCode}
            />
          </main>

          <nav className="animate-fade-in flex h-16 shrink-0 items-center justify-between gap-3 px-4 pb-[max(0.4rem,env(safe-area-inset-bottom))] sm:px-6">
            <button
              onClick={() => go(index - 1)}
              disabled={index === 0}
              className="flex h-10 items-center gap-1.5 rounded-full border border-white/15 px-4 text-sm text-white/80 transition-opacity hover:bg-white/5 disabled:pointer-events-none disabled:opacity-25"
            >
              <span aria-hidden>←</span>
              <span className="hidden sm:inline">Back</span>
            </button>

            <div className="flex items-center">
              {SCENES.map((s, i) => (
                <button
                  key={s.id}
                  aria-label={s.title}
                  onClick={() => go(i)}
                  className="flex h-8 items-center px-1"
                >
                  <span
                    className={cn(
                      "block h-2 rounded-full transition-all duration-300",
                      i === index
                        ? "w-7 bg-gradient-to-r from-pink-400 to-violet-400"
                        : "w-2 bg-white/25",
                    )}
                  />
                </button>
              ))}
            </div>

            <button
              onClick={next}
              className="flex h-10 items-center gap-1.5 rounded-full bg-gradient-to-r from-pink-500 to-violet-500 px-5 text-sm font-semibold shadow-lg shadow-pink-500/25 transition-transform active:scale-95"
            >
              <span>{last ? "Replay" : "Next"}</span>
              <span aria-hidden className={last ? "" : "animate-nudge"}>
                {last ? "↺" : "→"}
              </span>
            </button>
          </nav>
        </>
      )}
    </div>
  );
}
