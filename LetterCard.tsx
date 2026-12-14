import { FROM, LETTER, NAME } from "../config";

/** The final letter – lines fade in one after another (CSS only, zero JS cost). */
export default function LetterCard() {
  const base = 0.9;
  const gap = 1.25;
  return (
    <div className="thin-scroll absolute inset-0 flex overflow-y-auto p-3 sm:p-6">
      <div className="m-auto w-full max-w-2xl rounded-2xl border border-white/15 bg-[#150a29]/90 px-5 py-5 text-center shadow-[0_20px_80px_-20px_rgba(255,111,174,0.45)] sm:px-9 sm:py-6">
        <div
          className="animate-fade-up bg-gradient-to-r from-pink-300 via-fuchsia-300 to-amber-200 bg-clip-text font-script text-3xl font-bold text-transparent sm:text-5xl"
          style={{ animationDelay: "0.15s" }}
        >
          Dear {NAME},
        </div>

        {LETTER.map((line, i) => (
          <p
            key={i}
            className="animate-fade-up mt-2.5 font-hand text-[19px] font-medium leading-snug text-pink-50/95 sm:mt-3 sm:text-[24px]"
            style={{ animationDelay: `${base + i * gap}s` }}
          >
            {line}
          </p>
        ))}

        <div
          className="animate-fade-up mt-4 flex items-center justify-center gap-2 font-script text-2xl text-pink-200 sm:mt-5 sm:text-3xl"
          style={{ animationDelay: `${base + LETTER.length * gap + 0.2}s` }}
        >
          <span>With love, {FROM}</span>
          <span className="animate-heartbeat inline-block text-pink-400">♥</span>
        </div>
      </div>
    </div>
  );
}
