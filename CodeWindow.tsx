import { useEffect, useRef, useState } from "react";
import { highlight } from "../lib/highlight";
import { cn } from "../utils/cn";

interface Props {
  file: string;
  code: string;
  onDone: () => void;
  className?: string;
}

/** A fake editor that "types" the code, then triggers the visual to run. */
export default function CodeWindow({ file, code, onDone, className }: Props) {
  const preRef = useRef<HTMLPreElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const pre = preRef.current!;
    const scroller = scrollRef.current!;
    const cps = Math.max(110, code.length / 3.1); // ≈ 3 seconds of typing
    let shown = -1;
    let acc = 0;
    let last = performance.now();
    let raf = 0;
    let timer = 0;
    let finished = false;

    const tick = (now: number) => {
      acc += ((now - last) / 1000) * cps;
      last = now;
      const n = skipRef.current ? code.length : Math.min(code.length, Math.floor(acc));
      if (n !== shown) {
        shown = n;
        pre.innerHTML = highlight(code.slice(0, n), n < code.length);
        scroller.scrollTop = scroller.scrollHeight;
      }
      if (n < code.length) {
        raf = requestAnimationFrame(tick);
      } else if (!finished) {
        finished = true;
        pre.innerHTML = highlight(code, false);
        timer = window.setTimeout(() => {
          setRunning(true);
          doneRef.current();
        }, 420);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [code]);

  return (
    <div
      onClick={() => (skipRef.current = true)}
      className={cn(
        "flex min-h-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#100a1f] shadow-[0_0_60px_-24px_rgba(139,92,246,0.6)]",
        className,
      )}
    >
      <div className="flex shrink-0 items-center gap-3 border-b border-white/10 bg-white/[0.03] px-3.5 py-2.5">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
        </div>
        <span className="font-mono text-xs text-white/55">{file}</span>
        <span className="ml-auto font-mono text-[10px] uppercase tracking-widest text-white/25">
          js
        </span>
      </div>

      <div ref={scrollRef} className="thin-scroll min-h-0 flex-1 overflow-auto px-3.5 py-3">
        <pre
          ref={preRef}
          className="code-pre font-mono text-[11.5px] leading-[1.65] text-white/85 sm:text-[12.5px] lg:text-[13px]"
        />
      </div>

      <div className="flex shrink-0 items-center gap-2 border-t border-white/10 bg-white/[0.03] px-3.5 py-2 font-mono text-[11px]">
        {running ? (
          <>
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <span className="text-emerald-300">running {file}</span>
          </>
        ) : (
          <>
            <span className="h-2 w-2 rounded-full bg-amber-300" />
            <span className="text-amber-200/90">typing… (tap to skip)</span>
          </>
        )}
      </div>
    </div>
  );
}
