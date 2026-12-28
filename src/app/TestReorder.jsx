"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

// An illustration of PipeSense's idea with made-up tests, not real pipeline data.
const TESTS = [
  { name: "login", rank: 3 },
  { name: "profile page", rank: 4 },
  { name: "search", rank: 5 },
  { name: "cart total", rank: 0, related: true },
  { name: "notifications", rank: 6 },
  { name: "checkout", rank: 1, related: true, fails: true },
  { name: "refunds", rank: 2, related: true },
];
const ROW = 44;
const PHASES = [
  { ms: 2600, text: "A commit changes the cart code. By default, the tests would run in this order." },
  { ms: 2800, text: "PipeSense looks at the change and finds the tests it is most likely to break." },
  { ms: 2600, text: "Those tests move to the front of the queue." },
  { ms: 1300, text: "The pipeline starts. Cart total passes." },
  { ms: 5200, text: "Checkout fails, so the pipeline stops after 2 tests. In the old order it would have taken 6." },
];

export default function TestReorder() {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState(0);
  const [playing, setPlaying] = useState(!reduce);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setPhase((p) => (p + 1) % PHASES.length), PHASES[phase].ms);
    return () => clearTimeout(t);
  }, [playing, phase]);

  const sorted = phase >= 2;
  return (
    <section className="mt-9" aria-label="How PipeSense works">
      <h4 className="title text-[1.5rem] pb-1 mb-5">How it works</h4>
      <ol className="relative" style={{ height: TESTS.length * ROW }}>
        {TESTS.map((t, i) => {
          const slot = sorted ? t.rank : i;
          const passed = phase >= 3 && t.rank === 0;
          const failed = phase >= 4 && t.fails;
          const skipped = phase >= 4 && t.rank > 1;
          const hot = phase >= 1 && t.related;
          return (
            <motion.li
              key={t.name}
              initial={false}
              animate={{ y: slot * ROW, opacity: skipped ? 0.4 : 1 }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 170, damping: 22, delay: sorted ? slot * 0.05 : 0 }}
              className="absolute inset-x-0 top-0 h-9 rounded-xl border flex items-center justify-between px-4 text-sm"
              style={{
                zIndex: hot ? 2 : 1,
                background: hot ? "#1f1c14" : "var(--ink)",
                borderColor: hot ? "var(--signal)" : "var(--panel-edge)",
              }}
            >
              <span>{t.name}</span>
              <span className={failed ? "text-[var(--signal)] font-medium" : "text-[var(--ash)]"}>
                {failed ? "Failed" : passed ? "Passed" : skipped ? "Not run" : phase === 1 && t.related ? "Affected" : ""}
              </span>
            </motion.li>
          );
        })}
      </ol>
      <div className="mt-4 flex items-start gap-4">
        <button
          type="button"
          onClick={() => (reduce ? setPhase((p) => (p + 1) % PHASES.length) : setPlaying((p) => !p))}
          className="shrink-0 rounded-full border border-[var(--panel-edge)] px-4 py-2 text-sm hover:border-[var(--bone)] transition-colors"
        >
          {reduce ? "Next step" : playing ? "Pause" : "Play"}
        </button>
        <p className="min-h-[4.8em] pt-1.5">{PHASES[phase].text}</p>
      </div>
      <p className="mt-3 text-[13px] text-[var(--ash)]">An illustration with example tests, not real pipeline data.</p>
    </section>
  );
}
