"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";

const STEP_MS = 4200;
const EASE = [0.16, 1, 0.3, 1];

/* ---------- Geometry ---------- */

// Sizes are real pixels, so text stays readable at every width.
function layout(view, width) {
  const small = width < 600;
  const key = small ? "m" : "d";
  const nw = small ? Math.min(112, (width - 32) / 3) : 158;
  const nh = small ? 50 : 60;
  const rowGap = small ? 44 : 50;
  const cols = small ? 2 : 3;
  const shift = small ? 0.6 : 1;
  const top = Math.min(...view.nodes.map((n) => n[key][1]));
  const rows = Math.max(...view.nodes.map((n) => n[key][1])) - top;
  const at = {};
  view.nodes.forEach((n) => {
    const [c, r] = n[key];
    at[n.id] = { x: 1 + (c * (width - nw - 2)) / cols, y: 1 + (r - top) * (nh + rowGap), r };
  });
  const edges = view.edges.map(([a, b, fromShift = 0, toShift = 0]) => {
    const p = at[a];
    const q = at[b];
    const dr = q.r - p.r;
    let d;
    if (Math.abs(dr) >= 1) {
      const down = dr > 0;
      const x1 = p.x + nw / 2 + fromShift * shift;
      const x2 = q.x + nw / 2 + toShift * shift;
      const y1 = down ? p.y + nh : p.y;
      const y2 = down ? q.y : q.y + nh;
      const my = (y1 + y2) / 2;
      d = `M${x1} ${y1}C${x1} ${my} ${x2} ${my} ${x2} ${y2}`;
    } else {
      const right = q.x > p.x;
      const x1 = right ? p.x + nw : p.x;
      const x2 = right ? q.x : q.x + nw;
      const y1 = p.y + nh / 2;
      const y2 = q.y + nh / 2;
      const mx = (x1 + x2) / 2;
      d = `M${x1} ${y1}C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`;
    }
    return { a, b, d };
  });
  return { at, edges, nw, nh, small, height: 2 + rows * (nh + rowGap) + nh };
}

function wrap(label) {
  if (label.length <= 12) return [label];
  const words = label.split(" ");
  const lines = [""];
  words.forEach((w) => {
    const i = lines.length - 1;
    if ((lines[i] + " " + w).trim().length <= 12 || !lines[i]) lines[i] = `${lines[i]} ${w}`.trim();
    else lines.push(w);
  });
  return lines;
}

/* ---------- Pieces ---------- */

// The amber dot is the same signal as in the graph at the top of the page.
function Signal({ d, reverse, onArrive }) {
  const path = useRef(null);
  const dot = useRef(null);
  const done = useRef(onArrive);
  done.current = onArrive;
  useEffect(() => {
    const total = path.current.getTotalLength();
    const place = (t) => {
      const p = path.current.getPointAtLength((reverse ? 1 - t : t) * total);
      dot.current?.setAttribute("transform", `translate(${p.x} ${p.y})`);
    };
    place(0);
    const run = animate(0, 1, { duration: 1.1, delay: 0.15, ease: [0.5, 0, 0.2, 1], onUpdate: place, onComplete: () => done.current() });
    return () => run.stop();
  }, [d, reverse]);
  return (
    <g pointerEvents="none">
      <path ref={path} d={d} fill="none" stroke="none" />
      <g ref={dot}>
        <circle r="10" fill="var(--signal)" opacity="0.22" />
        <circle r="4.5" fill="var(--signal)" />
      </g>
    </g>
  );
}

function Node({ n, pos, nw, nh, small, state, delay, reduce, onPick }) {
  const lines = small ? wrap(n.label) : [n.label];
  const lit = state !== "idle";
  const pick = (e) => {
    if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onPick(n.id);
  };
  return (
    <motion.g
      role="button"
      tabIndex={0}
      aria-label={`${n.label}. ${n.sub}`}
      onClick={pick}
      onKeyDown={pick}
      className="arch-node cursor-pointer"
      initial={reduce ? false : { opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay, ease: EASE }}
    >
      <rect
        x={pos.x}
        y={pos.y}
        width={nw}
        height={nh}
        rx={small ? 12 : 14}
        fill={lit ? "#1f1c14" : "var(--ink)"}
        stroke={lit ? "var(--signal)" : n.planned ? "var(--ash)" : "#45433b"}
        strokeWidth={lit ? 1.6 : 1}
        strokeDasharray={n.planned ? "4 4" : undefined}
        style={{ transition: "fill .3s, stroke .3s" }}
      />
      {state === "arrived" && !reduce && (
        <motion.rect
          x={pos.x}
          y={pos.y}
          width={nw}
          height={nh}
          rx={small ? 12 : 14}
          fill="none"
          stroke="var(--signal)"
          pointerEvents="none"
          initial={{ opacity: 0.8, scale: 1 }}
          animate={{ opacity: 0, scale: 1.14 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      )}
      {n.waits && (
        <g transform={`translate(${pos.x + nw - 15} ${pos.y + 9})`} fill="var(--signal)" aria-hidden="true">
          <rect width="2.5" height="8" rx="1" />
          <rect x="4.5" width="2.5" height="8" rx="1" />
        </g>
      )}
      <text x={pos.x + nw / 2} textAnchor="middle" fill="var(--bone)" fontSize={small ? 12.5 : 14} fontWeight="500">
        {lines.map((line, i) => (
          <tspan
            key={line}
            x={pos.x + nw / 2}
            y={small ? pos.y + nh / 2 + 4.5 + (i - (lines.length - 1) / 2) * 15 : pos.y + 26}
          >
            {line}
          </tspan>
        ))}
      </text>
      {!small && (
        <text x={pos.x + nw / 2} y={pos.y + 44} textAnchor="middle" fill="var(--ash)" fontSize="12">
          {n.sub}
        </text>
      )}
    </motion.g>
  );
}

function RoundButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="shrink-0 h-10 w-10 rounded-full border border-[var(--panel-edge)] grid place-items-center hover:border-[var(--bone)] transition-colors"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

/* ---------- Diagram ---------- */

function Diagram({ view }) {
  const reduce = useReducedMotion();
  const box = useRef(null);
  const marker = useId();
  const [width, setWidth] = useState(0);
  const [step, setStep] = useState(0);
  const [arrived, setArrived] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [picked, setPicked] = useState(null);
  const [intro, setIntro] = useState(true);
  const touched = useRef(false);

  useLayoutEffect(() => {
    const el = box.current;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Draw the diagram first, then start the walkthrough.
  useEffect(() => {
    if (reduce) {
      setIntro(false);
      return;
    }
    const t = setTimeout(() => {
      setIntro(false);
      if (!touched.current) setPlaying(true);
    }, 1300);
    return () => clearTimeout(t);
  }, [reduce]);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      setArrived(false);
      setStep((s) => (s + 1) % view.steps.length);
    }, STEP_MS);
    return () => clearTimeout(t);
  }, [playing, step, view.steps.length]);

  const g = useMemo(() => (width ? layout(view, width) : null), [view, width]);
  const current = view.steps[step];
  const [from, to] = current.edge;
  const showStep = !intro && !picked;

  const go = (n) => {
    touched.current = true;
    setIntro(false);
    setPlaying(false);
    setPicked(null);
    setArrived(false);
    setStep((n + view.steps.length) % view.steps.length);
  };
  const pick = (id) => {
    touched.current = true;
    setIntro(false);
    setPlaying(false);
    setPicked((p) => (p === id ? null : id));
  };
  const toggle = () => {
    touched.current = true;
    setIntro(false);
    setPicked(null);
    setPlaying((p) => !p);
  };

  const pickedNode = view.nodes.find((n) => n.id === picked);
  const activeIndex = g ? g.edges.findIndex((e) => (e.a === from && e.b === to) || (e.a === to && e.b === from)) : -1;
  const active = g?.edges[activeIndex];

  return (
    <div>
      <div ref={box} style={{ minHeight: 200 }}>
        {g && (
          <svg width={width} height={g.height} role="group" aria-label={`${view.name} diagram`} className="block overflow-visible select-none">
            <defs>
              <marker id={marker} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M1 1l6 3-6 3" fill="none" stroke="var(--ash)" strokeWidth="1.3" />
              </marker>
            </defs>
            {g.edges.map((e, i) => {
              const planned = view.nodes.some((n) => n.planned && (n.id === e.a || n.id === e.b));
              return (
                <motion.path
                  key={`${e.a}-${e.b}`}
                  d={e.d}
                  fill="none"
                  stroke="#5a574d"
                  strokeWidth="1.2"
                  strokeDasharray={planned ? "4 4" : undefined}
                  markerEnd={view.arrows ? `url(#${marker})` : undefined}
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: reduce ? 0 : 0.45 + i * 0.07 }}
                />
              );
            })}
            {showStep && active && (
              <motion.path
                key={`line-${step}-${width}`}
                d={active.d}
                fill="none"
                stroke="var(--signal)"
                strokeWidth="1.8"
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4 }}
              />
            )}
            {view.nodes.map((n, i) => (
              <Node
                key={n.id}
                n={n}
                pos={g.at[n.id]}
                nw={g.nw}
                nh={g.nh}
                small={g.small}
                reduce={reduce}
                delay={reduce ? 0 : i * 0.07}
                onPick={pick}
                state={
                  picked === n.id ? "lit" : !showStep ? "idle" : n.id === from ? "lit" : n.id === to && (arrived || reduce) ? "arrived" : "idle"
                }
              />
            ))}
            {showStep && active && !reduce && (
              <Signal key={`signal-${step}-${width}`} d={active.d} reverse={active.a !== from} onArrive={() => setArrived(true)} />
            )}
          </svg>
        )}
      </div>

      <div className="mt-6 flex items-center gap-2">
        <RoundButton label={playing ? "Pause walkthrough" : "Play walkthrough"} onClick={toggle}>
          {playing ? <path d="M5.5 3.5v9M10.5 3.5v9" /> : <path d="M5 3l8 5-8 5z" fill="currentColor" />}
        </RoundButton>
        <RoundButton label="Previous step" onClick={() => go(step - 1)}>
          <path d="M10 3L5 8l5 5" />
        </RoundButton>
        <RoundButton label="Next step" onClick={() => go(step + 1)}>
          <path d="M6 3l5 5-5 5" />
        </RoundButton>
        <span className="ml-2 text-[13px] text-[var(--ash)] tabular-nums">
          Step {step + 1} of {view.steps.length}
        </span>
      </div>
      <div className="mt-3 min-h-[4.8em] md:min-h-[3.2em]" aria-live={playing ? "off" : "polite"}>
        <motion.p
          key={picked || step}
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
        >
          {pickedNode ? (
            <>
              <strong className="font-medium">{pickedNode.label}</strong>{" "}
              <span className="text-[var(--ash)]">({pickedNode.sub})</span>
              <br />
              {pickedNode.about}
            </>
          ) : (
            current.text
          )}
        </motion.p>
      </div>
      <p className="mt-2 text-[13px] text-[var(--ash)]">
        Tap a box to see what it does.
        {view.nodes.some((n) => n.planned) && " Dashed boxes aren't built yet."}
        {view.nodes.some((n) => n.waits) && " A pause mark means it waits for a person."}
      </p>
    </div>
  );
}

export default function ArchDiagram({ project, views }) {
  const reduce = useReducedMotion();
  const [tab, setTab] = useState(0);
  return (
    <section className="mt-9" aria-label={`How ${project} is built`}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h4 className="title text-[1.5rem] pb-1">How it&apos;s built</h4>
        {views.length > 1 && (
          <div className="inline-flex rounded-full border border-[var(--panel-edge)] p-1">
            {views.map((v, i) => (
              <button
                key={v.name}
                type="button"
                aria-pressed={tab === i}
                onClick={() => setTab(i)}
                className="relative rounded-full px-3.5 py-1.5 text-sm"
              >
                {tab === i && (
                  <motion.span
                    layoutId={`arch-${project}`}
                    className="absolute inset-0 rounded-full bg-[var(--bone)]"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 34 }}
                  />
                )}
                <span className={`relative ${tab === i ? "text-black font-medium" : "text-[var(--ash)]"}`}>{v.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <Diagram key={views[tab].name} view={views[tab]} />
    </section>
  );
}
