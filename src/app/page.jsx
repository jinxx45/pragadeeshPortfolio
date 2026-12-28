"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { profile, resume, experience, projects, skills, facts } from "./data";
import { architecture } from "./architecture";
import ArchDiagram from "./ArchDiagram";
import TestReorder from "./TestReorder";
import { ProjectThumb } from "./Art";
import Terminal from "./Terminal";
import ResumeView, { DownloadIcon } from "./Resume";

const AgentGraph = dynamic(() => import("./AgentGraph"), { ssr: false });

/* ---------- Panel contents ---------- */

// Panels render twice: clipped inside a card, and in full inside the expanded view.
const PanelMode = createContext({ full: false, onExpand: null });

function ExpandIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5L9 7M2.5 13.5L7 9" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function PanelShell({ kicker, title, sub, children, footer, more = "Read more" }) {
  const { full, onExpand } = useContext(PanelMode);
  return (
    <div className={`flex flex-col ${full ? "" : "h-full"} p-6 md:p-7`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[13px] text-[var(--ash)]">{kicker}</p>
          <h3 className={`title mt-1 pb-1 ${full ? "text-[2.4rem] md:text-[3rem]" : "text-[1.9rem] md:text-[2.3rem]"}`}>{title}</h3>
        </div>
        {!full && onExpand && (
          <button
            type="button"
            onClick={onExpand}
            aria-label={`Expand ${title}`}
            className="shrink-0 h-9 w-9 rounded-full border border-[var(--panel-edge)] grid place-items-center text-[var(--ash)] hover:text-[var(--bone)] hover:border-[var(--bone)] transition-colors"
          >
            <ExpandIcon />
          </button>
        )}
      </div>
      {sub && <p className="text-[var(--ash)] mt-1">{sub}</p>}
      <div className={`mt-5 text-[14.5px] leading-relaxed ${full ? "md:text-[15.5px]" : "relative flex-1 min-h-0 overflow-hidden"}`}>
        {children}
        {!full && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[var(--panel)] to-transparent" aria-hidden="true" />
        )}
      </div>
      {!full && onExpand && (
        <button type="button" onClick={onExpand} className="mt-3 self-start text-sm link text-[var(--ash)]">
          {more}
        </button>
      )}
      {footer && <div className="pt-5">{footer}</div>}
    </div>
  );
}

function SkillPanel({ s }) {
  return (
    <PanelShell kicker={`${s.items.length} tools`} title={s.group}>
      <p className="text-[var(--ash)] mb-5">{s.note}</p>
      <ul className="flex flex-wrap gap-2">
        {s.items.map((item) => (
          <li key={item} className="rounded-full border border-[var(--panel-edge)] px-3 py-1.5 text-[13.5px]">
            {item}
          </li>
        ))}
      </ul>
    </PanelShell>
  );
}

function Points({ items }) {
  return (
    <ul className="space-y-3">
      {items.map((p) => (
        <li key={p} className="pl-4 relative">
          <span className="absolute left-0 top-[0.72em] h-px w-2 bg-[var(--ash)]" aria-hidden="true" />
          {p}
        </li>
      ))}
    </ul>
  );
}

function JobPanel({ job }) {
  return (
    <PanelShell kicker={`${job.period}, ${job.place}`} title={job.company} sub={job.role}>
      <Points items={job.points} />
    </PanelShell>
  );
}

function ProjectPanel({ p }) {
  const { full } = useContext(PanelMode);
  const views = architecture[p.name];
  return (
    <PanelShell
      kicker={p.stack}
      more="See how it works"
      title={p.name}
      footer={p.href && (
        <div className="flex flex-wrap gap-2">
          <a
            href={p.href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex rounded-full bg-[var(--bone)] text-black px-4 py-2 text-sm font-medium hover:bg-[var(--signal)] transition-colors"
          >
            {p.status === "Live" ? "Open the app" : "View the code"}
          </a>
          {p.code && (
            <a
              href={p.code}
              target="_blank"
              rel="noreferrer"
              className="inline-flex rounded-full border border-[var(--panel-edge)] px-4 py-2 text-sm hover:border-[var(--bone)] transition-colors"
            >
              View the code
            </a>
          )}
        </div>
      )}
    >
      <p className="flex items-center gap-2 text-sm text-[var(--ash)] mb-4">
        <span
          className={`h-2 w-2 rounded-full ${p.status !== "In progress" ? "bg-[var(--signal)]" : "border border-[var(--ash)]"}`}
          aria-hidden="true"
        />
        {p.award ? `${p.status}, ${p.award}` : p.status}
      </p>
      <p className="max-w-2xl">{p.text}</p>
      {p.points && (
        <div className="mt-4 max-w-2xl">
          <Points items={p.points} />
        </div>
      )}
      {p.next && <p className="mt-3 max-w-2xl text-[var(--ash)]">{p.next}</p>}
      {/* Only in the full view: the cards are too small and swipe sideways. */}
      {full && views && <ArchDiagram project={p.name} views={views} />}
      {full && p.name === "PipeSense" && <TestReorder />}
    </PanelShell>
  );
}

const categories = [
  { name: "Skills", panels: skills.map((s) => ({ key: s.group, node: <SkillPanel s={s} /> })) },
  { name: "Experience", panels: experience.map((j) => ({ key: j.company, node: <JobPanel job={j} /> })) },
  { name: "Projects", panels: projects.map((p) => ({ key: p.name, wide: Boolean(architecture[p.name]), node: <ProjectPanel p={p} /> })) },
];

/* ---------- Swipeable deck ---------- */

function useCardSize() {
  const [size, setSize] = useState({ w: 400, h: 460, gap: 250 });
  useEffect(() => {
    const fit = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const w = Math.min(420, vw * 0.84);
      const h = Math.min(480, Math.max(380, vh * 0.5));
      setSize({ w, h, gap: vw < 768 ? w * 0.9 : w * 0.62 });
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return size;
}

/* Full view of one panel: whole screen on phones, a large sheet on desktop */
function ExpandedPanel({ panel, onClose }) {
  const reduce = useReducedMotion();
  const closeRef = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-50 md:grid md:place-items-center md:p-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0 : 0.2 }}
    >
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={panel.key}
        className={`relative h-full w-full md:h-auto md:max-h-[86vh] ${panel.wide ? "md:max-w-4xl" : "md:max-w-2xl"} overflow-y-auto overscroll-contain bg-[var(--panel)] md:rounded-[26px] md:border md:border-[var(--panel-edge)] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]`}
        initial={reduce ? false : { y: 40, scale: 0.97, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        exit={reduce ? undefined : { y: 30, scale: 0.98, opacity: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 32 }}
      >
        <div className="sticky top-0 z-10 flex justify-end p-4 -mb-[4.5rem] pointer-events-none">
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="pointer-events-auto h-10 w-10 rounded-full bg-[var(--ink)]/70 border border-[var(--panel-edge)] grid place-items-center hover:border-[var(--bone)] transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" /></svg>
          </button>
        </div>
        <PanelMode.Provider value={{ full: true, onExpand: null }}>{panel.node}</PanelMode.Provider>
      </motion.div>
    </motion.div>
  );
}

function Deck({ category }) {
  const [index, setIndex] = useState(0);
  const [openKey, setOpenKey] = useState(null);
  const closeExpanded = useCallback(() => setOpenKey(null), []);
  const reduce = useReducedMotion();
  const { w, h, gap } = useCardSize();
  const panels = category.panels;
  const last = panels.length - 1;
  const go = useCallback((i) => setIndex(Math.max(0, Math.min(last, i))), [last]);

  useEffect(() => {
    const onKey = (e) => {
      if (openKey) return;
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, go, openKey]);

  const onDragEnd = (_, info) => {
    const swipe = info.offset.x + info.velocity.x * 0.2;
    if (swipe < -50) go(index + Math.max(1, Math.round(-swipe / gap)));
    else if (swipe > 50) go(index - Math.max(1, Math.round(swipe / gap)));
  };

  return (
    <div aria-roledescription="carousel" aria-label={category.name}>
      {/* touch-action: none keeps a horizontal swipe from scrolling the page */}
      <div className="relative select-none" style={{ height: h + 30, perspective: 1400 }}>
        <motion.div
          className="absolute inset-0 cursor-grab active:cursor-grabbing"
          style={{ touchAction: "none" }}
          drag="x"
          dragDirectionLock
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.18}
          onDragEnd={onDragEnd}
        >
          {panels.map((panel, i) => {
            const d = i - index;
            const abs = Math.abs(d);
            const hidden = abs > 3;
            return (
              <motion.article
                key={panel.key}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${panels.length}: ${panel.key}`}
                aria-hidden={d !== 0}
                inert={d !== 0 ? "" : undefined}
                onClick={() => d !== 0 && go(i)}
                className="absolute top-3 left-1/2 rounded-[22px] bg-[var(--panel)] border border-[var(--panel-edge)] overflow-hidden shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]"
                style={{ width: w, height: h, marginLeft: -w / 2, zIndex: 100 - abs, pointerEvents: hidden ? "none" : "auto" }}
                initial={reduce ? false : { opacity: 0, x: d * gap + 60 }}
                animate={{
                  x: d * gap,
                  rotateY: reduce ? 0 : Math.max(-1, Math.min(1, d)) * -32,
                  scale: d === 0 ? 1 : 0.84 - Math.min(abs - 1, 2) * 0.04,
                  opacity: hidden ? 0 : d === 0 ? 1 : 0.32 - (abs - 1) * 0.08,
                }}
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 32 }}
              >
                {abs <= 2 && (
                  <PanelMode.Provider value={{ full: false, onExpand: d === 0 ? () => setOpenKey(panel.key) : null }}>
                    {panel.node}
                  </PanelMode.Provider>
                )}
              </motion.article>
            );
          })}
        </motion.div>
      </div>

      <div className="mt-3 flex items-center justify-center gap-5">
        <button
          type="button"
          onClick={() => go(index - 1)}
          disabled={index === 0}
          aria-label="Previous"
          className="h-10 w-10 rounded-full border border-[var(--panel-edge)] grid place-items-center disabled:opacity-30 hover:border-[var(--bone)] transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" /></svg>
        </button>
        <div className="flex gap-1.5" aria-hidden="true">
          {panels.map((p, i) => (
            <span
              key={p.key}
              className={`h-1.5 rounded-full transition-all ${i === index ? "w-6 bg-[var(--bone)]" : "w-1.5 bg-[var(--panel-edge)]"}`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => go(index + 1)}
          disabled={index === last}
          aria-label="Next"
          className="h-10 w-10 rounded-full border border-[var(--panel-edge)] grid place-items-center disabled:opacity-30 hover:border-[var(--bone)] transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.5" /></svg>
        </button>
      </div>
      <p aria-live="polite" className="sr-only">
        {panels[index].key}, {index + 1} of {panels.length}
      </p>
      <AnimatePresence>
        {openKey && (
          <ExpandedPanel panel={panels.find((p) => p.key === openKey)} onClose={closeExpanded} />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Page ---------- */

function CopyEmail() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="flex-1 md:flex-none h-11 px-5 rounded-full border border-[var(--panel-edge)] text-sm whitespace-nowrap hover:border-[var(--bone)] transition-colors"
    >
      {copied ? "Copied" : "Copy email"}
    </button>
  );
}

// Phones skip the 3D graph entirely, so its code is never downloaded there.
function useWideScreen() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return wide;
}

function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0 text-[var(--ash)]" aria-hidden="true">
      <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/* Phones: everything in one scroll. Each row opens the same full view as the desktop cards. */
function MobileSection({ title, rows, onOpen }) {
  return (
    <section className="rule" aria-label={title}>
      <h2 className="title text-[1.6rem] px-4 pt-9 pb-4">{title}</h2>
      <ul>
        {rows.map((r) => (
          <li key={r.key} className="border-t border-[var(--panel-edge)]">
            <button
              type="button"
              onClick={() => onOpen(r.key)}
              className="w-full flex items-center gap-4 px-4 py-4 text-left active:bg-[var(--panel)] transition-colors"
            >
              {r.art}
              <span className="flex-1 min-w-0">
                <span className="block text-[16px] font-medium">{r.key}</span>
                <span className="block text-[14px] leading-snug text-[var(--ash)] mt-0.5">{r.text}</span>
                {r.note && <span className="block text-[13px] text-[var(--ash)] mt-1">{r.note}</span>}
              </span>
              <Chevron />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const mobileSections = [
  { title: "Projects", rows: projects.map((p) => ({ key: p.name, text: p.short, art: <ProjectThumb name={p.name} /> })) },
  { title: "Experience", rows: experience.map((j) => ({ key: j.company, text: j.role, note: j.period })) },
  { title: "Skills", rows: skills.map((k) => ({ key: k.group, text: `${k.items.slice(0, 4).join(", ")} and ${k.items.length - 4} more` })) },
];

const allPanels = categories.flatMap((c) => c.panels);

function IconLink({ href, label, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="h-11 w-11 grid place-items-center border-l border-[var(--panel-edge)] text-[var(--ash)] hover:text-[var(--bone)] transition-colors"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{children}</svg>
    </a>
  );
}

const resumePanel = { key: "Resume", wide: true, node: <ResumeView /> };

export default function Home() {
  const reduce = useReducedMotion();
  const [tab, setTab] = useState(0);
  const wide = useWideScreen();
  const [showResume, setShowResume] = useState(false);
  const closeResume = useCallback(() => setShowResume(false), []);

  const [openKey, setOpenKey] = useState(null);
  const closePanel = useCallback(() => setOpenKey(null), []);

  return (
    <div className="px-3 md:px-6 overflow-x-hidden">
    <main className="frame mx-auto w-full max-w-5xl">
      <div className="flex items-stretch justify-between">
        <span className="px-4 md:px-8 self-center text-[15px] font-medium">Pragadeesh</span>
        <div className="flex">
          <IconLink href={profile.github} label="GitHub">
            <path d="M12 1.5a10.5 10.5 0 0 0-3.3 20.5c.5.1.7-.2.7-.5v-1.900c-2.900.6-3.500-1.300-3.500-1.300-.5-1.200-1.200-1.500-1.200-1.500-.9-.7.1-.7.1-.7 1 .1 1.600 1.100 1.600 1.100.9 1.600 2.500 1.100 3.100.9.1-.7.4-1.100.7-1.400-2.300-.3-4.800-1.200-4.800-5.200 0-1.100.4-2.100 1.100-2.800-.1-.3-.5-1.300.1-2.800 0 0 .9-.3 2.900 1.100a10 10 0 0 1 5.200 0c2-1.400 2.900-1.100 2.900-1.100.6 1.500.2 2.500.1 2.800.7.7 1.100 1.700 1.100 2.800 0 4-2.500 4.900-4.800 5.200.4.3.7 1 .7 1.900v2.900c0 .3.2.6.7.5A10.500 10.500 0 0 0 12 1.500z" />
          </IconLink>
          <IconLink href={profile.linkedin} label="LinkedIn">
            <path d="M4 9h4v12H4zM6 3a2.300 2.300 0 1 1 0 4.600A2.300 2.300 0 0 1 6 3zM10 9h3.800v1.700c.6-1 1.900-2 3.800-2 3.600 0 4.400 2.300 4.400 5.400V21h-4v-6.100c0-1.500 0-3.100-1.900-3.100s-2.100 1.500-2.100 3V21h-4z" />
          </IconLink>
        </div>
      </div>

      <motion.header
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="rule md:grid md:grid-cols-[1.25fr_1fr]"
      >
        <div className="relative h-52 md:h-auto md:min-h-[26rem] md:order-2 md:border-l border-[var(--panel-edge)] overflow-hidden">
          <div className="art-grid hidden md:block absolute inset-0" aria-hidden="true" />
          <div className="md:hidden absolute inset-0">
            <Terminal />
          </div>
          <div className="hidden md:block absolute inset-0">{wide && <AgentGraph compact />}</div>
        </div>
        <div className="border-t md:border-t-0 border-[var(--panel-edge)] px-4 py-7 md:px-8 md:py-16 md:self-center">
          <h1 className="title text-[min(2.35rem,9.4vw)] md:text-[3.3rem]">{profile.name}</h1>
          <p className="mt-2 text-[17px] md:text-[19px]">{profile.headline}</p>
          <p className="mt-4 text-[var(--ash)] max-w-[34rem]">{profile.intro}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <div className="flex w-full md:w-auto rounded-full bg-[var(--bone)] text-black text-sm font-medium overflow-hidden">
              <button type="button" onClick={() => setShowResume(true)} className="flex-1 pl-5 pr-4 h-11 hover:bg-[var(--signal)] transition-colors whitespace-nowrap">
                View resume
              </button>
              <a
                href={resume.pdf}
                download
                aria-label="Download resume as PDF"
                className="shrink-0 border-l border-black/20 pl-3.5 pr-4 grid place-items-center hover:bg-[var(--signal)] transition-colors"
              >
                <DownloadIcon />
              </a>
            </div>
            <CopyEmail />
            <a
              href={`tel:${profile.phone}`}
              aria-label={`Call ${profile.phoneLabel}`}
              className="flex-1 md:flex-none h-11 px-5 grid place-items-center rounded-full border border-[var(--panel-edge)] text-sm hover:border-[var(--bone)] transition-colors"
            >
              Call
            </a>
          </div>
        </div>
      </motion.header>

      <dl className="rule grid grid-cols-2 md:grid-cols-4 text-[14px]">
        {facts.map(([k, v], i) => (
          <div
            key={k}
            className={`px-4 md:px-8 py-4 md:py-5 border-[var(--panel-edge)] ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t md:border-t-0" : ""} ${i === 2 ? "md:border-l" : ""}`}
          >
            <dt className="text-[13px] text-[var(--ash)]">{k}</dt>
            <dd className="mt-1 leading-snug">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="md:hidden">
        {mobileSections.map((m) => (
          <MobileSection key={m.title} {...m} onOpen={setOpenKey} />
        ))}
      </div>

      <section className="rule hidden md:block" aria-label="Skills, experience and projects">
        <div className="pt-12 pb-14 overflow-hidden">
        <div role="tablist" aria-label="Categories" className="flex justify-center">
          <div className="inline-flex rounded-full border border-[var(--panel-edge)] p-1">
            {categories.map((c, i) => (
              <button
                key={c.name}
                role="tab"
                type="button"
                aria-selected={tab === i}
                onClick={() => setTab(i)}
                className="relative px-4 md:px-5 py-2 text-sm rounded-full"
              >
                {tab === i && (
                  <motion.span
                    layoutId="tab-pill"
                    className="absolute inset-0 rounded-full bg-[var(--bone)]"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 34 }}
                  />
                )}
                <span className={`relative ${tab === i ? "text-black font-medium" : "text-[var(--ash)]"}`}>{c.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div role="tabpanel" aria-label={categories[tab].name} className="mt-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={categories[tab].name}
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduce ? undefined : { opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Deck category={categories[tab]} />
            </motion.div>
          </AnimatePresence>
        </div>
        </div>
      </section>

      <AnimatePresence>
        {openKey && <ExpandedPanel key="panel" panel={allPanels.find((p) => p.key === openKey)} onClose={closePanel} />}
        {showResume && <ExpandedPanel key="resume" panel={resumePanel} onClose={closeResume} />}
      </AnimatePresence>
      <footer className="rule px-4 md:px-8 py-6 text-[14px] text-[var(--ash)]">
        <a className="link" href={`mailto:${profile.email}`}>{profile.email}</a>
      </footer>
    </main>
    </div>
  );
}
