import CanvasStage from "./CanvasStage";
import { createStarfield } from "../scenes/ambient";
import { NAME } from "../config";
import { cn } from "../utils/cn";

const BOOT: { text: string; ok?: boolean }[] = [
  { text: `$ npx create-gift --for "${NAME}"` },
  { text: "planting flowers", ok: true },
  { text: "stringing up the lights", ok: true },
  { text: "counting heartbeats", ok: true },
  { text: "wrapping everything in code", ok: true },
];

const STEP = 0.55;

interface Props {
  onOpen: () => void;
  leaving: boolean;
}

export default function Intro({ onOpen, leaving }: Props) {
  const titleAt = BOOT.length * STEP + 0.3;

  return (
    <div
      className={cn("absolute inset-0 overflow-hidden bg-[#07031a]", leaving && "animate-fade-out")}
    >
      <CanvasStage factory={createStarfield} />

      <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 px-5 text-center">
        <div className="w-full max-w-sm rounded-xl border border-white/10 bg-[#0e0820]/85 p-4 text-left font-mono text-[12px] leading-6 shadow-2xl sm:text-[13px]">
          {BOOT.map((l, i) => (
            <div
              key={i}
              className="animate-fade-up"
              style={{ animationDelay: `${0.3 + i * STEP}s` }}
            >
              {l.ok ? (
                <>
                  <span className="text-emerald-400">✔</span>{" "}
                  <span className="text-white/70">{l.text}</span>
                  <span className="text-white/25"> ........ </span>
                  <span className="text-emerald-300">done</span>
                </>
              ) : (
                <span className="text-pink-300">{l.text}</span>
              )}
            </div>
          ))}
        </div>

        <div className="animate-fade-up" style={{ animationDelay: `${titleAt}s` }}>
          <div className="animate-heartbeat mb-1 text-4xl">💝</div>
          <h1 className="text-glow font-script text-5xl font-bold leading-tight sm:text-7xl">
            <span className="bg-gradient-to-r from-pink-300 via-fuchsia-200 to-amber-200 bg-clip-text text-transparent">
              Hey {NAME}!
            </span>
          </h1>
          <p className="mx-auto mt-2 max-w-xs text-sm text-white/65 sm:max-w-md sm:text-base">
            I made something for you. No paper, no ribbon — just code.
          </p>
        </div>

        <div className="animate-fade-up" style={{ animationDelay: `${titleAt + 0.7}s` }}>
          <button
            onClick={onOpen}
            className="animate-pulse-glow rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-violet-500 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-pink-500/30 active:scale-95 sm:text-lg"
          >
            Open your gift 🎁
          </button>
        </div>
      </div>
    </div>
  );
}
