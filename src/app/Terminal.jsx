"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { terminal } from "./data";

// Characters are counted across all lines; a pause between lines costs a few extra ticks.
const PAUSE = 10;
const LINES = terminal.reduce((all, line) => {
  const prev = all[all.length - 1];
  return [...all, { ...line, start: prev ? prev.start + prev.text.length + PAUSE : PAUSE }];
}, []);
const END = LINES[LINES.length - 1].start + LINES[LINES.length - 1].text.length;

// Types itself out once, then stays put so it can be read.
export default function Terminal() {
  const reduce = useReducedMotion();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (reduce) return setTick(END);
    const t = setInterval(() => setTick((n) => (n >= END ? n : n + 1)), 38);
    return () => clearInterval(t);
  }, [reduce]);

  let current = 0;
  LINES.forEach((l, i) => {
    if (tick >= l.start) current = i;
  });

  return (
    <div className="h-full px-4 md:px-8 lg:px-10 flex flex-col justify-center text-[13px] leading-7 lg:text-[16px] lg:leading-10" style={{ fontFamily: "var(--font-geist-mono), monospace" }}>
      <p className="sr-only">{terminal.map((l) => l.text).join(". ")}</p>
      <div aria-hidden="true">
        {LINES.map((l, i) => (
          <div key={l.text} className={`h-7 lg:h-10 whitespace-nowrap ${l.signal ? "text-[var(--signal)]" : l.ask ? "text-[var(--bone)]" : "text-[var(--ash)]"}`}>
            {l.ask && i <= current && <span className="text-[var(--signal)]">&gt; </span>}
            {l.text.slice(0, Math.max(0, tick - l.start))}
            {i === current && <span className="caret" />}
          </div>
        ))}
      </div>
    </div>
  );
}
